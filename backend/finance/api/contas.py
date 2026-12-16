"""ContaAki: contas. Interfaces da API financeira."""

from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.db import IntegrityError, transaction
from rest_framework import serializers
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from .. import serializers as v
from .. import services as s
from ..models import Categoria, Usuario
from .comum import bloquear_usuario, confirmar, validar


class AuthThrottle(ScopedRateThrottle):
    def allow_request(self, request, view):
        view.throttle_scope = "auth"
        return super().allow_request(request, view)


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([AuthThrottle])
def registrar(request):
    dados = validar(v.Registro, request.data)
    try:
        with transaction.atomic():
            user = Usuario.objects.create_user(
                username=dados["email"],
                email=dados["email"],
                password=dados["senha"],
                first_name=dados["nome"],
                telefone=dados.get("telefone", ""),
                nascimento=dados.get("nascimento"),
            )
            for tipo, nomes in [
                (
                    "entrada",
                    [
                        "Salário",
                        "Bolsa",
                        "Mesada",
                        "Aposentadoria",
                        "Trabalhos extras",
                        "Outros",
                    ],
                ),
                (
                    "saida",
                    [
                        "Alimentação",
                        "Transporte",
                        "Moradia",
                        "Saúde",
                        "Lazer",
                        "Outros",
                    ],
                ),
            ]:
                for nome in nomes:
                    s.categoria_por_nome(user, nome, tipo)
            pai = s.categoria_por_nome(user, "Comunicação", "saida")
            for nome in ("Internet", "Dados móveis"):
                Categoria.objects.create(usuario=user, nome=nome, tipo="saida", pai=pai)
    except IntegrityError as exc:
        raise ValidationError("E-mail já cadastrado.") from exc
    return Response({"detail": "Conta criada."}, status=201)


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([AuthThrottle])
def login(request):
    dados = validar(v.Login, request.data)
    user = authenticate(username=dados["email"].lower(), password=dados["senha"])
    if not user:
        return Response({"detail": "E-mail ou senha inválidos."}, status=401)
    with transaction.atomic():
        bloquear_usuario(user)
        Token.objects.filter(user=user).delete()
        token = Token.objects.create(user=user)
    return Response({"token": token.key, "perfil": v.Perfil(user).data})


@api_view(["POST"])
def logout(request):
    request.auth.delete()
    return Response(status=204)


@api_view(["GET", "PATCH", "DELETE"])
@transaction.atomic
def perfil(request):
    if request.method != "GET":
        bloquear_usuario(request.user)
    if request.method == "DELETE":
        confirmar(request)
        senha = serializers.CharField(trim_whitespace=False).run_validation(
            request.data.get("senha")
        )
        if not request.user.check_password(senha):
            raise ValidationError("Senha incorreta.")
        request.user.delete()
        return Response(status=204)
    if request.method == "PATCH":
        serializer = v.Perfil(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
    return Response(v.Perfil(request.user).data)


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([AuthThrottle])
def recuperar(request):
    email = serializers.EmailField().run_validation(request.data.get("email"))
    user = Usuario.objects.filter(email__iexact=email).first()
    if user:
        token = default_token_generator.make_token(user)
        send_mail(
            "ContaAki - Recuperação de senha",
            f"Use este código na redefinição de senha: {token}",
            None,
            [user.email],
        )
    return Response({"detail": "Se o e-mail estiver cadastrado, enviaremos um código."})


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([AuthThrottle])
@transaction.atomic
def redefinir(request):
    email = serializers.EmailField().run_validation(request.data.get("email"))
    user = Usuario.objects.select_for_update().filter(email__iexact=email).first()
    token = serializers.CharField().run_validation(request.data.get("codigo"))
    senha = serializers.CharField(trim_whitespace=False).run_validation(
        request.data.get("senha")
    )
    if not user or not default_token_generator.check_token(user, token):
        raise ValidationError("Código inválido ou expirado.")
    try:
        validate_password(senha, user)
    except DjangoValidationError as exc:
        raise ValidationError(exc.messages) from exc
    user.set_password(senha)
    user.save(update_fields=["password"])
    Token.objects.filter(user=user).delete()
    return Response({"detail": "Senha redefinida."})
