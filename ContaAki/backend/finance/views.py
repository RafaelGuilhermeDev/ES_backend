"""Controladores REST: validam entradas, isolam usuários e delegam regras ao domínio."""
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.db import transaction, IntegrityError
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework import serializers
from .models import Usuario, Categoria, Movimentacao, Planejamento, MetaGasto, Caixinha
from . import services as s
from . import serializers as v


class AuthThrottle(ScopedRateThrottle):
    def allow_request(self, request, view):
        view.throttle_scope = 'auth'
        return super().allow_request(request, view)


def validar(classe, dados):
    serializer = classe(data=dados)
    serializer.is_valid(raise_exception=True)
    return serializer.validated_data


def bloquear_usuario(usuario):
    Usuario.objects.select_for_update().get(pk=usuario.pk)


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([AuthThrottle])
def registrar(request):
    dados = validar(v.Registro, request.data)
    try:
        with transaction.atomic():
            user = Usuario.objects.create_user(username=dados['email'], email=dados['email'], password=dados['senha'], first_name=dados['nome'], telefone=dados.get('telefone', ''), nascimento=dados.get('nascimento'))
            for tipo, nomes in [('entrada', ['Salário','Bolsa','Outros']), ('saida', ['Alimentação','Transporte','Moradia','Outros'])]:
                for nome in nomes:
                    s.categoria_por_nome(user, nome, tipo)
    except IntegrityError as exc:
        raise ValidationError('E-mail já cadastrado.') from exc
    return Response({'detail': 'Conta criada.'}, status=201)


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([AuthThrottle])
def login(request):
    dados = validar(v.Login, request.data)
    user = authenticate(username=dados['email'].lower(), password=dados['senha'])
    if not user:
        return Response({'detail': 'E-mail ou senha inválidos.'}, status=401)
    token, _ = Token.objects.get_or_create(user=user)
    return Response({'token': token.key, 'perfil': v.Perfil(user).data})


@api_view(['POST'])
def logout(request):
    request.auth.delete()
    return Response(status=204)


@api_view(['GET', 'PATCH', 'DELETE'])
def perfil(request):
    if request.method == 'DELETE':
        confirmar(request)
        if not request.user.check_password(request.data.get('senha', '')):
            raise ValidationError('Senha incorreta.')
        request.user.delete()
        return Response(status=204)
    serializer = v.Perfil(request.user, data=request.data, partial=True)
    if request.method == 'PATCH':
        serializer.is_valid(raise_exception=True)
        serializer.save()
    return Response(v.Perfil(request.user).data)


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([AuthThrottle])
def recuperar(request):
    email = serializers.EmailField().run_validation(request.data.get('email'))
    user = Usuario.objects.filter(email__iexact=email).first()
    if user:
        token = default_token_generator.make_token(user)
        send_mail('ContaAki - Recuperação de senha', f'Use este código na redefinição de senha: {token}', None, [user.email])
    return Response({'detail': 'Se o e-mail estiver cadastrado, enviaremos um código.'})


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([AuthThrottle])
@transaction.atomic
def redefinir(request):
    email = serializers.EmailField().run_validation(request.data.get('email'))
    user = Usuario.objects.select_for_update().filter(email__iexact=email).first()
    token = serializers.CharField().run_validation(request.data.get('codigo'))
    senha = serializers.CharField(trim_whitespace=False).run_validation(request.data.get('senha'))
    if not user or not default_token_generator.check_token(user, token):
        raise ValidationError('Código inválido ou expirado.')
    try:
        validate_password(senha, user)
    except DjangoValidationError as exc:
        raise ValidationError(exc.messages) from exc
    user.set_password(senha)
    user.save(update_fields=['password'])
    Token.objects.filter(user=user).delete()
    return Response({'detail': 'Senha redefinida.'})


def confirmar(request):
    if request.data.get('confirmar') is not True:
        raise ValidationError('Confirmação explícita obrigatória.')


def cat_json(c):
    return {'id': str(c.pk), 'nome': c.nome, 'tipo': c.tipo, 'pai': str(c.pai_id) if c.pai_id else None}


def mov_json(m):
    return {'id': str(m.pk), 'categoria_id': str(m.categoria_id), 'categoria': m.categoria.nome, 'tipo': m.tipo, 'descricao': m.descricao, 'valor': str(m.valor), 'data': m.data.isoformat(), 'forma': m.forma, 'banco': m.banco}


def meta_json(m):
    progresso = s.progresso_meta(m)
    return {'id': str(m.pk), 'categoria': m.categoria.nome, 'categoria_id': str(m.categoria_id), 'mes': m.planejamento.mes.isoformat(), **{k: str(val) for k,val in progresso.items()}}


def caixa_json(c):
    return {'id': str(c.pk), 'nome': c.nome, 'objetivoValor': str(c.objetivo_valor), 'valorGuardado': str(c.valor_guardado), 'observacoes': c.observacoes, 'transacoes': [{'id': str(t.pk), 'descricao': t.extrato.descricao, 'valor': str(t.extrato.valor), 'tipo': t.tipo, 'data': t.extrato.data.isoformat()} for t in c.transacoes.select_related('extrato').all()]}


def mes_query(request):
    raw = request.query_params.get('mes')
    return serializers.DateField().run_validation(raw).replace(day=1) if raw else timezone.localdate().replace(day=1)


@api_view(['GET'])
def estado(request):
    """Formato agregado para os contextos Expo; metas apenas do mês solicitado."""
    user = request.user
    mes = mes_query(request)
    movimentos = Movimentacao.objects.filter(usuario=user).select_related('categoria')
    periodo = movimentos.filter(data__year=mes.year, data__month=mes.month)
    metas = MetaGasto.objects.filter(planejamento__usuario=user, planejamento__mes=mes).select_related('categoria', 'planejamento')
    return Response({'transacoes': [mov_json(m) for m in movimentos], 'categorias': [cat_json(c) for c in Categoria.objects.filter(usuario=user)], 'alvosGastos': [meta_json(m) for m in metas], 'caixinhas': [caixa_json(c) for c in Caixinha.objects.filter(usuario=user).order_by('-id')], 'resumo': {k: str(x) for k,x in s.saldo_periodo(periodo).items()}, 'saldoAcumulado': str(s.saldo_periodo(movimentos)['saldo'])})


@api_view(['GET','POST'])
@transaction.atomic
def categorias(request):
    user = request.user
    if request.method == 'GET':
        return Response([cat_json(c) for c in Categoria.objects.filter(usuario=user)])
    bloquear_usuario(user)
    d = validar(v.CategoriaEntrada, request.data)
    pai = get_object_or_404(Categoria, usuario=user, pk=d['pai']) if d.get('pai') else None
    if pai and (pai.pai_id or pai.tipo != 'saida' or d['tipo'] != 'saida'):
        raise ValidationError('Subcategorias exigem uma categoria principal de saída.')
    if Categoria.objects.filter(usuario=user, tipo=d['tipo'], pai=pai, nome__iexact=d['nome']).exists():
        raise ValidationError('Categoria já existente.')
    return Response(cat_json(Categoria.objects.create(usuario=user, nome=d['nome'], tipo=d['tipo'], pai=pai)), status=201)


@api_view(['PATCH','DELETE'])
@transaction.atomic
def categoria_detalhe(request, pk):
    bloquear_usuario(request.user)
    c = get_object_or_404(Categoria, usuario=request.user, pk=pk)
    if request.method == 'DELETE':
        s.excluir_categoria(c)
        return Response(status=204)
    nome = serializers.CharField(max_length=80).run_validation(request.data.get('nome'))
    if Categoria.objects.filter(usuario=request.user, tipo=c.tipo, pai=c.pai, nome__iexact=nome).exclude(pk=pk).exists():
        raise ValidationError('Categoria já existente.')
    c.nome = nome
    c.save(update_fields=['nome'])
    return Response(cat_json(c))


def resolver_categoria(user, dados, tipo):
    if dados.get('categoria_id'):
        return get_object_or_404(Categoria, usuario=user, tipo=tipo, pk=dados['categoria_id'])
    return s.categoria_por_nome(user, dados.get('categoria', '') or 'Outros', tipo)


def dados_movimento(user, dados):
    d = validar(v.MovimentoEntrada, dados)
    tipo = d['tipo']
    permitidas = ('DINHEIRO','CREDITO_EM_CONTA') if tipo == 'entrada' else ('DINHEIRO','PIX','TRANSFERENCIA','DEBITO_EM_CONTA','CARTAO_CREDITO')
    if d['forma'] not in permitidas:
        raise ValidationError('Forma incompatível com tipo de movimentação.')
    c = resolver_categoria(user, d, tipo)
    return {'categoria': c, 'tipo': tipo, 'descricao': d['descricao'] or ('Entrada registrada' if tipo == 'entrada' else 'Saída registrada'), 'valor': d['valor'], 'data': d.get('data', timezone.localdate()), 'forma': d['forma'], 'banco': d.get('banco','')}


@api_view(['GET','POST'])
@transaction.atomic
def movimentos(request):
    user = request.user
    if request.method == 'POST':
        bloquear_usuario(user)
        m = Movimentacao.objects.create(usuario=user, **dados_movimento(user, request.data))
        return Response(mov_json(m), status=201)
    qs = Movimentacao.objects.filter(usuario=user).select_related('categoria')
    if request.query_params.get('mes'):
        mes = mes_query(request)
        qs = qs.filter(data__year=mes.year, data__month=mes.month)
    if request.query_params.get('tipo'):
        tipo = serializers.ChoiceField(choices=['entrada','saida']).run_validation(request.query_params['tipo'])
        qs = qs.filter(tipo=tipo)
    return Response({'transacoes': [mov_json(m) for m in qs], 'resumo': {k: str(x) for k,x in s.saldo_periodo(qs).items()}})


@api_view(['GET','PUT','DELETE'])
@transaction.atomic
def movimento_detalhe(request, pk):
    bloquear_usuario(request.user)
    m = get_object_or_404(Movimentacao, usuario=request.user, pk=pk)
    if request.method == 'GET':
        return Response(mov_json(m))
    if hasattr(m,'movimento_caixinha'):
        raise ValidationError('Movimentação vinculada ao cofrinho; gerencie pelo cofrinho.')
    if request.method == 'DELETE':
        confirmar(request)
        m.delete()
        return Response(status=204)
    for k,val in dados_movimento(request.user, request.data).items():
        setattr(m,k,val)
    m.save()
    return Response(mov_json(m))


@api_view(['GET','POST'])
@transaction.atomic
def metas(request):
    user = request.user
    if request.method == 'GET':
        return Response([meta_json(m) for m in MetaGasto.objects.filter(planejamento__usuario=user, planejamento__mes=mes_query(request))])
    bloquear_usuario(user)
    d = validar(v.MetaEntrada, request.data)
    if not d.get('categoria') and not d.get('categoria_id'):
        raise ValidationError('Categoria obrigatória.')
    c = resolver_categoria(user,d,'saida')
    p,_ = Planejamento.objects.get_or_create(usuario=user, mes=d.get('mes', timezone.localdate()).replace(day=1))
    m,_ = MetaGasto.objects.update_or_create(planejamento=p, categoria=c, defaults={'limite':d['limite']})
    return Response(meta_json(m))


@api_view(['DELETE'])
@transaction.atomic
def meta_detalhe(request, pk):
    bloquear_usuario(request.user)
    get_object_or_404(MetaGasto, planejamento__usuario=request.user, pk=pk).delete()
    return Response(status=204)


@api_view(['GET','POST','DELETE'])
@transaction.atomic
def planejamento(request):
    user = request.user
    bloquear_usuario(user)
    if request.method == 'POST':
        d = validar(v.PlanejamentoEntrada, request.data)
        p,_ = Planejamento.objects.update_or_create(usuario=user, mes=d['mes'].replace(day=1), defaults={'renda_estimada':d['renda_estimada'],'limite_geral':d['limite_geral']})
    else:
        p = get_object_or_404(Planejamento, usuario=user, mes=mes_query(request))
        if request.method == 'DELETE':
            confirmar(request)
            p.delete()
            return Response(status=204)
    return Response({'mes': p.mes.isoformat(), 'renda_estimada':str(p.renda_estimada), 'limite_geral':str(p.limite_geral)})


@api_view(['GET','POST'])
@transaction.atomic
def caixinhas(request):
    user = request.user
    if request.method == 'GET':
        return Response([caixa_json(c) for c in Caixinha.objects.filter(usuario=user).order_by('-id')])
    bloquear_usuario(user)
    d = validar(v.CaixinhaEntrada,request.data)
    if Caixinha.objects.filter(usuario=user,nome__iexact=d['nome']).exists():
        raise ValidationError('Já existe um cofrinho com esse nome.')
    c = Caixinha.objects.create(usuario=user,nome=d['nome'],objetivo_valor=d['objetivoValor'],observacoes=d['observacoes'])
    s.categoria_por_nome(user,c.nome,'saida')
    return Response(caixa_json(c),status=201)


@api_view(['POST'])
def caixinha_movimento(request, pk):
    d = validar(v.ResgateEntrada,request.data)
    get_object_or_404(Caixinha,usuario=request.user,pk=pk)
    c = s.movimentar_caixinha(request.user,pk,**d)
    return Response(caixa_json(c),status=201)
