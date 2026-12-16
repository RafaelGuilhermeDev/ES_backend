# Como reproduzir as verificações

## Cinco testes unitários

O arquivo `backend/finance/test_regras.py` usa a biblioteca padrão `unittest`. Cada método verifica uma função de `finance/regras.py` com entradas válidas e casos de borda. Execute dentro de `backend` com Python 3.12.

```sh
python -m unittest finance.test_regras -v
```

| Função | Exemplo verificado |
| --- | --- |
| `mes_referencia` | Aceita 29/02/2024 e rejeita 29/02/2023 e o mês 13 |
| `saldo` | Calcula 0,30 − 0,10 = 0,20 e conserva o sinal de saldo negativo |
| `limite_consolidado` | Uma meta principal de 900,00 com filhas de 10,01 e 20,00 resulta em limite efetivo de 30,01 |
| `indicador` | Gasto de 32,00 para limite de 30,00 resulta em excesso de 2,00 e uso de 106,67% |
| `saldo_caixinha` | Permite retirar o saldo exato e rejeita saldo insuficiente e estouro do limite decimal |

## Suíte completa

Com as dependências de `backend/requirements.txt` instaladas, na pasta `backend` execute os comandos abaixo com o Python do ambiente virtual. O [guia nativo](NATIVO.md) mostra o caminho do executável de cada plataforma.

```sh
python manage.py check --settings=config.test_settings
python manage.py makemigrations --check --dry-run --settings=config.test_settings
python manage.py test --settings=config.test_settings -v 2
```

A suíte aplica as migrações em SQLite temporário. Inclui os cinco testes acima e mais 21 testes de serviço e integração em `finance/tests.py` e `finance/test_integracao.py`. Entre os cenários estão duplicidade de e-mail, hash da senha, redefinição, expiração de token, isolamento de usuários, formatos inválidos, histórico mensal, alteração e exclusão, proteção de vínculos, saldo do cofrinho e prontidão do servidor.

## Repetir no MySQL 8.4 isolado

O arquivo `compose.teste.yaml` usa um projeto independente, sem portas publicadas e com dados temporários. A configuração gera segredos separados dos usados no aplicativo. Na raiz `ContaAki`, crie `.env.teste` uma vez. Se já tiver Python 3, pode usar `python configurar.py teste`. Para usar somente o Docker, escolha uma das opções abaixo.

**PowerShell**

```powershell
docker run --rm -v "${PWD}:/projeto" -w /projeto python:3.12-slim-bookworm python configurar.py teste
```

**Bash no Ubuntu**

```bash
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD:/projeto" -w /projeto python:3.12-slim-bookworm python configurar.py teste
```

Em seguida, nos dois sistemas, execute os comandos na mesma pasta. Confira o resultado de `testes` antes de desmontar os serviços. A primeira linha pede que o Compose devolva o código de saída dos testes.

```sh
docker compose --env-file .env.teste -f compose.teste.yaml up --build --abort-on-container-exit --exit-code-from testes
docker compose --env-file .env.teste -f compose.teste.yaml down
```

O serviço usa o banco `contaaki_qa` no host interno `mysql-teste` e o Django cria seu banco de teste automaticamente. A configuração do MySQL físico não é usada. Caso ocorra uma falha, guarde o primeiro erro exibido pelo serviço de testes.

## Expo

Após `npm ci`, na pasta `frontend` use Node.js 24.

```sh
node tests/valores.mjs
npx tsc --noEmit
npx expo export --platform web
```

O teste de valores verifica a conversão de `1.200,30` e `14.20` e rejeita textos inválidos, valores negativos e excesso de casas decimais. Uma execução bem-sucedida desse teste termina sem erro de asserção.

## Evidências de 16/12/2026

| Verificação | Resultado observado |
| --- | --- |
| Django 5.2.20 com Python 3.12 e SQLite temporário | 26 testes aprovados, incluindo as cinco funções unitárias |
| Migrações | `0001_initial` e `0002_integridade_categorias_cofrinhos` aplicadas no ambiente de teste. Nenhuma alteração pendente nos modelos |
| Expo Web | Instalação com `npm ci`, TypeScript, verificação de código com ESLint e exportação web concluídos |
| Chromium com Expo em 8081 e Django em 8000 | Cadastro, login, entrada, saída por Pix, edição, meta, planejamento, cofrinho, perfil, saída e novo login. Saldo esperado e observado de R$ 1.040,10 |
| Segunda verificação no navegador | Cadastro e renomeação de subcategoria, troca de mês e exclusão da conta de teste concluídos |
| Docker Compose | Três manifestos conferidos com o esquema do Compose, sem execução de contêineres |

O ambiente de verificação não dispunha de Docker ou servidor MySQL. A execução real no MySQL, os inicializadores em Windows e Ubuntu, o envio por SMTP externo e o aplicativo em aparelho físico permanecem sem validação. SQLite não reproduz bloqueios de linha nem todas as regras de comparação e restrições do MySQL. Use a suíte isolada acima para verificar esses comportamentos no servidor de destino.
