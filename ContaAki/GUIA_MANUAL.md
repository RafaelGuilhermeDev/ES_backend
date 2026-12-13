# ContaAki — Gestão e Educação Financeira Pessoal

Aplicação Expo / React Native com uma API REST em Python (Django e Django REST Framework), utilizando MySQL para persistência. O front mantém as telas, o roteamento, os recursos gráficos e as dependências do repositório original.

## 1. Arquitetura

```text
Expo / React Native (src/app)
        ↓ Context API (src/context)
Cliente HTTP (src/services/api.ts)
        ↓ JSON / HTTP (HTTPS em produção)
Django REST Framework (backend/finance/views.py + serializers.py)
        ↓ regras de negócio (services.py)
Django ORM (models.py + migrations/)
        ↓ consultas e transações
MySQL 8.0+
```

O serviço isola registros por usuário autenticado, utiliza senhas com hash do Django, tokens revogáveis no logout, valores monetários em DECIMAL(12,2) e transações atômicas para os cofrinhos. Os saldos são calculados a partir dos lançamentos persistidos, sem armazenar totais redundantes. Nenhuma operação movimenta dinheiro real.

### Estrutura

- `src/app/`: telas Expo já existentes.
- `src/context/`: estado compartilhado, agora alimentado pela API.
- `src/services/api.ts`: comunicação HTTP, token e conversão de data.
- `backend/config/`: configurações, URLs, ASGI/WSGI.
- `backend/finance/models.py`: entidades e relacionamentos do domínio.
- `backend/finance/serializers.py`: validação dos dados recebidos.
- `backend/finance/services.py`: regras de negócio.
- `backend/finance/views.py` e `urls.py`: controle HTTP.
- `backend/finance/migrations/`: evolução versionada do banco.
- `backend/finance/tests.py`: testes de regras de negócio e integração.
- `contaaki_banco_mysql.sql`: **script de referência original, intacto**. Não execute para instalar este projeto (contém DROP DATABASE). O Django cria o esquema próprio via migrações em um banco novo, `contaaki_django`. Não há migração de dados do esquema SQL antigo.

## 2. Como executar no Ubuntu/Linux

### Pré-requisitos

- Python 3.12 ou superior compatível com Django 5.2.
- Node.js e npm compatíveis com Expo SDK 58, preferencialmente Node.js 24.
- MySQL Server 8.0/8.4 e cliente (ou servidor MySQL acessível).
- Dois terminais na pasta extraída do ZIP.
- Expo Go compatível com SDK 58 para testar em dispositivo, ou navegador para web.

Instale os pré-requisitos do driver nativo do MySQL. Em Ubuntu:

```bash
sudo apt update
sudo apt install mysql-server python3-venv python3-dev build-essential pkg-config default-libmysqlclient-dev
sudo systemctl start mysql
```

### Passo 1 — Criar banco e usuário

Abra o cliente MySQL como administrador (`sudo mysql` em instalações Ubuntu com autenticação por socket, ou `mysql -u root -p` nas demais).

```sql
CREATE DATABASE IF NOT EXISTS contaaki_django
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'contaaki'@'localhost' IDENTIFIED BY 'SUA_SENHA_FORTE';
GRANT ALL PRIVILEGES ON contaaki_django.* TO 'contaaki'@'localhost';
EXIT;
```

Use uma senha própria e substitua o exemplo. Se o usuário já existir, reutilize as credenciais corretas; não apague bancos existentes. Para um servidor remoto, configure o usuário/host autorizado no próprio MySQL.

### Passo 2 — Preparar o Django (terminal 1)

Na raiz extraída:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt

cp .env.example .env.local
# Edite .env.local: MYSQL_PASSWORD e DJANGO_SECRET_KEY.
# Gere uma chave privada aleatória:
python -c 'import secrets; print(secrets.token_urlsafe(50))'
nano .env.local

set -a
source .env.local
set +a
python manage.py migrate
python manage.py check
python manage.py runserver 0.0.0.0:8000
```

Mantenha o processo aberto. A URL da API é `http://localhost:8000/api/` (os endpoints incluem a barra final). O comando `migrate` cria as tabelas sem precisar executar o SQL original.

### Passo 3 — Preparar o Expo (terminal 2)

Volte para a raiz do projeto (onde está `package.json`):

```bash
npm ci
cp .env.example .env
# Para a web, mantenha o URL localhost.
npx expo start --web
```

Abra a URL indicada pelo Expo (normalmente http://localhost:8081). Crie uma conta na tela **Cadastre-se** e, em seguida, faça login com seu e-mail e senha. O login fixo anterior foi substituído por autenticação real. Cada sessão nova solicita login; o token fica em memória. As informações financeiras permanecem no MySQL.

### Passo 4 — Testar no Android/iOS

- Emulador Android padrão: use `EXPO_PUBLIC_API_URL=http://10.0.2.2:8000/api` em `.env`.
- Simulador iOS: geralmente `http://localhost:8000/api`.
- Celular físico: Separe o IP LAN do computador com `hostname -I`; use `http://IP-DO-COMPUTADOR:8000/api` e acrescente esse IP a `DJANGO_ALLOWED_HOSTS` no arquivo do back-end. Celular e computador devem estar na mesma rede e as portas necessárias devem estar acessíveis.

Depois de alterar variáveis, reinicie o back-end e o Expo. Na raiz, use `npx expo start --lan` e abra no Expo Go compatível. Em emulador, use `npx expo start --android` ou `--ios` (iOS exige macOS). Não use localhost de um celular físico para apontar ao computador.

Se a interface web for servida por uma origem diferente, inclua a origem exata em `CORS_ALLOWED_ORIGINS` (separada por vírgula, sem barra final). Não use CORS irrestrito.

### Passo 5 — Teste manual sugerido

1. Cadastre uma conta de teste e entre.
2. Registre uma entrada de R$ 100,00 e uma saída de R$ 20,50. Confira saldo mensal de R$ 79,50.
3. Crie um alvo de gastos de R$ 50,00 para a categoria da saída e confira os gastos.
4. Crie um cofrinho e guarde R$ 10,00: confira a saída no extrato e o saldo guardado.
5. Retire R$ 5,00: confira a entrada no extrato. Tente retirar acima do saldo; a operação deve falhar.
6. Saia, entre novamente e confira que os dados persistiram. Crie outra conta e confira que não recebe os dados da primeira.

## 3. Contrato da API

Todos os caminhos abaixo começam com `/api/`. Envie `Content-Type: application/json`. Exceto registro/login/recuperação/redefinição, envie `Authorization: Token SEU_TOKEN`. Identificadores retornados como strings são aceitos nos caminhos numéricos. Valores de dinheiro via JSON são strings decimais, sem símbolos ou separadores de milhar. Datas: YYYY-MM-DD.

| Método | Caminho | Comportamento |
| --- | --- | --- |
| POST | auth/registro/ | nome, email, senha, confirmacao; telefone e nascimento opcionais |
| POST | auth/login/ | email, senha → token, perfil |
| POST | auth/logout/ | Revoga o token |
| GET/PATCH/DELETE | auth/perfil/ | Ler/editar nome, telefone, nascimento e tamanho_texto; excluir com confirmar:true e senha |
| POST | auth/recuperar/ | email → código por e-mail (console em desenvolvimento) |
| POST | auth/redefinir/ | email, codigo, senha → redefine, revoga token anterior |
| GET | estado/ | Visão integrada de movimentações, categorias, metas, cofrinhos e saldos; aceita mes=YYYY-MM-DD |
| GET/POST | categorias/ | lista; cria nome, tipo, pai opcional (ID de categoria principal) |
| PATCH/DELETE | categorias/{id}/ | Renomeia (nome); bloqueia exclusão com referências |
| GET/POST | movimentos/ | lista/filtros mes e tipo; cadastro |
| GET/PUT/DELETE | movimentos/{id}/ | Detalhe, substituição e exclusão com confirmar:true |
| GET/POST | metas/ | lista mensal; cria/atualiza categoria ou categoria_id, limite, mes opcional |
| DELETE | metas/{id}/ | Exclusão de alvo |
| GET/POST/DELETE | planejamento/ | Consulta por mes, cria/atualiza mes, renda_estimada, limite_geral; exclusão com confirmar:true |
| GET/POST | caixinhas/ | lista/cria nome, objetivoValor, observacoes |
| POST | caixinhas/{id}/movimentos/ | tipo entrada/retirada, valor, descricao opcional; atualiza extrato e saldo |

Exemplo de cadastro:
```bash
curl -X POST http://localhost:8000/api/auth/registro/ \
  -H 'Content-Type: application/json' \
  -d '{"nome":"Pessoa Teste","email":"teste@example.com","senha":"Exemplo-Forte-93!","confirmacao":"Exemplo-Forte-93!"}'
```
Faça login com o mesmo e-mail e senha no endpoint `auth/login/` e copie o token retornado para uma variável de ambiente de teste (não versione o token).

```bash
curl -X POST http://localhost:8000/api/movimentos/ \
  -H "Authorization: Token $TOKEN" -H 'Content-Type: application/json' \
  -d '{"tipo":"saida","descricao":"Almoço","valor":"20.50","categoria":"Alimentação","data":"2026-12-11","forma":"PIX","banco":""}'
```

A forma padrão é DINHEIRO quando a tela Expo não disponibiliza o campo. Entrada admite DINHEIRO e CREDITO_EM_CONTA; saída admite DINHEIRO, PIX, TRANSFERENCIA, DEBITO_EM_CONTA e CARTAO_CREDITO. A integração usa nome de categoria por compatibilidade com o front; se fornecido, categoria_id deve pertencer ao usuário e ao tipo correto. Se nenhum nome for fornecido, usa Outros. O cofrinho registra guardar como saída do saldo livre e resgatar como entrada; esses lançamentos não podem ser editados ou excluídos diretamente para não romper a consistência.

## 4. Testes

Com ambiente virtual ativo e dentro de backend:

```bash
python manage.py test --settings=config.test_settings -v 2
```

O arquivo config/test_settings.py utiliza **SQLite em memória exclusivamente para testes locais**, sem precisar criar banco ou usar dados reais. A execução normal utiliza MySQL. Para validar também o driver e as migrações em MySQL, carregue o ambiente normal e conceda ao usuário de teste os privilégios necessários apenas no banco de teste `test_contaaki_django` (ou configure um servidor de teste isolado); execute `python manage.py test -v 2`.

| Teste unitário de função | O que verifica |
| --- | --- |
| valor_positivo | rejeita zero, negativos, valores não finitos e acima do limite |
| saldo_periodo | cálculo exato da diferença entre entradas e saídas |
| categoria_por_nome | reutilização de categoria sem duplicação e separação por tipo |
| excluir_categoria | impede exclusão com movimentações e permite exclusão livre |
| movimentar_caixinha | guarda, retirada, saldo não negativo e registro no extrato |

Testes complementares: fluxo real de cadastro e login, isolamento de contas, operações de extrato, metas, logout; consolidação de meta por subcategoria.

## 5. Escopo e escolhas técnicas

Documento de referência: ContaAki — Documentação Técnica do Projeto Integrador ES AV1; repositório de origem: https://github.com/luluanaverdugo/sistema_de_gestao_financeira_cooperativas_ES, commit 501b694b064397c4bae29ac62d6a2877ee2ee9aa.

- M1 (contas), M2 (movimentações), M3 (categorias) e M4 (planejamento/metas): implementados na API. O cofrinho M5 foi incluído porque já existe no Expo, embora fosse evolução futura no documento.
- As telas existentes de cadastro, login, extrato, criação/remoção de alvos e cofrinho foram integradas; resumo mensal e saldo acumulado vêm do servidor. O aplicativo não ganhou novas telas de perfil, recuperação, edição/exclusão de movimentações, gestão de subcategorias ou seleção de planejamentos históricos: esses recursos estão acessíveis pela API. Os alvos existentes mostram o mês atual; dados de meses anteriores ficam persistidos.
- A consolidação usa limites das subcategorias quando há uma meta pai; gastos do pai e filhos são somados uma vez por meta. Não foi adicionada uma linha virtual de meta pai quando somente os filhos possuem metas.
- O esquema Django usa identificadores numéricos, modelos de autenticação próprios e uma tabela de cofrinhos. O SQL original usa UUIDs e esquema diferente; não são intercambiáveis. Nenhum dado anterior foi convertido ou apagado.
- Token DRF revogado no logout e na redefinição de senha; não persiste no navegador/dispositivo. Não há política de expiração dos tokens além da revogação. O uso de HTTPS, uma chave de produção secreta, SMTP configurado, proteção contra abuso, monitoramento, backups e avaliação de segurança são necessários antes de disponibilizar dados financeiros reais.
- O front preserva o Expo SDK 58 e o package-lock.json originais. O URL público do Expo não deve conter segredos. Documentação: https://docs.expo.dev/guides/environment-variables/ e https://docs.expo.dev/versions/v58.0.0/.
- Entrega local, sem publicação ou envio de commits ao repositório compartilhado. Sites não executa Django/MySQL diretamente neste formato; hospede o servidor Django e MySQL de forma própria se futuramente precisar publicar.

## 6. Validação realizada nesta entrega

- 7 testes automatizados aprovados (5 testes de funções e 2 testes complementares), resultado em `backend/TESTES.txt`.
- `python manage.py check --settings=config.test_settings`: sem problemas.
- `python manage.py makemigrations --check --dry-run --settings=config.test_settings`: nenhuma alteração pendente.
- `npm ci`: dependências instaladas; `npx expo export --platform web`: exportação concluída.
- `npx tsc --noEmit`: ainda aponta os mesmos 11 erros de tipagem do commit original (StatusBar.backgroundColor, declarações CSS e referência em app-tabs.web.tsx). Foi feita comparação com a versão original, sem novos erros. Não alterei essas áreas de compatibilidade preexistentes, para limitar o escopo.
- `npx expo lint`: não concluído, porque o projeto original não possui configuração ESLint e a tentativa automática do Expo de obtê-la sofreu timeout de rede.
- Servidor e driver nativo MySQL não disponíveis no ambiente de desenvolvimento (falha na instalação por ausência de bibliotecas de desenvolvimento). Os testes foram executados com SQLite temporário; as instruções acima permitem validar MySQL real localmente. Não foi realizada validação interativa em dispositivo físico.
