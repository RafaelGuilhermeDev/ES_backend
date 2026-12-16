# ContaAki · Django, MySQL e Expo

Use este projeto para registrar entradas e saídas, acompanhar o extrato por mês, definir limites por categoria e administrar cofrinhos. O Expo continua na porta **8081**. O Django recebe as chamadas HTTP na **8000**. Os dados ficam no MySQL, na **3306**.

## 1. Escolha como usar o MySQL

| Situação | Modo | Onde ficam os dados |
| --- | --- | --- |
| Já uso MySQL Server neste computador e quero consultar pelo Workbench | `fisico` | Servidor instalado, com `root` em `localhost:3306` |
| Quero instalar apenas o Docker e estou com a porta 3306 livre | `docker` | MySQL 8.4 no volume persistente `mysql_dados` |
| Tenho MySQL, Python e Node.js e quero rodar sem contêineres | [Execução nativa](docs/NATIVO.md) | Servidor instalado em `localhost:3306` |

Os modos usam o nome `contaaki_django` em servidores distintos. Trocar de modo não transfere dados entre eles. Execute um por vez. Se já existir um banco com esse nome e dados importantes, faça backup e verifique se pertence ao projeto antes de iniciar. As migrações criam e atualizam as tabelas. **Não execute o SQL antigo do repositório**, pois ele contém `DROP DATABASE`. Este pacote não o executa nem importa automaticamente os dados daquele esquema.

## 2. Inicie no Windows

1. Extraia o ZIP inteiro, por exemplo em `C:\Projetos\ContaAki`. Abra o Docker Desktop com contêineres Linux e espere o mecanismo iniciar.
2. Abra o PowerShell **na pasta que contém `iniciar.bat`**. Confirme a instalação com `docker compose version`. Use Compose v2 atualizado. A primeira execução baixa as imagens e as dependências.
3. Para o modo físico, confira se o MySQL Server 8.0.16 ou superior está ativo e se o login TCP com senha funciona no Workbench. O Workbench é apenas o cliente. No Docker Desktop 4.34 ou mais recente, habilite **Settings → Resources → Network → Enable host networking → Apply and restart**. Se essa opção estiver indisponível, use o [modo nativo](docs/NATIVO.md) com o mesmo MySQL.
4. Execute **um** dos comandos da tabela. No modo físico digite a senha do MySQL quando o terminal solicitar. Os caracteres ficam ocultos.

| Opção | PowerShell |
| --- | --- |
| MySQL instalado no Windows | `.\iniciar.bat fisico` |
| MySQL incluído no Docker | `.\iniciar.bat docker` |

O script abre o navegador quando os serviços estão prontos. Um duplo clique no arquivo inicia o modo `docker`.

## 3. Inicie no Ubuntu

1. Extraia o ZIP e abra um terminal dentro de `ContaAki`. Instale o [Docker Engine com Compose](https://docs.docker.com/engine/install/ubuntu/) e confira `docker info` e `docker compose version`. A conta que abre o terminal deve conseguir executar ambos.
2. Para usar o MySQL instalado, verifique `systemctl status mysql` e teste `mysql --protocol=TCP -h localhost -P 3306 -u root -p`. Saia do console com `exit`. O Docker Engine em Linux suporta a rede do host. Se usar Docker Desktop, habilite a mesma opção de rede indicada para Windows.
3. Execute **um** dos comandos e aguarde a mensagem de inicialização.

| Opção | Terminal |
| --- | --- |
| MySQL instalado no Ubuntu | `bash iniciar.sh fisico` |
| MySQL incluído no Docker | `bash iniciar.sh docker` |

Se o Ubuntu permitir acesso administrativo apenas por `sudo mysql`, consulte [a conta local de acesso limitado](docs/NATIVO.md#quando-o-root-usa-autenticação-por-socket). Não é preciso alterar a autenticação do administrador.

## 4. Confira a conexão e faça o primeiro registro

1. Acesse [o estado da API](http://127.0.0.1:8000/api/saude/). A resposta esperada é `{"status":"ok"}`. Essa rota faz uma consulta ao banco.
2. Abra [o Expo Web](http://localhost:8081), aguarde a tela inicial, selecione **Cadastre-se** e informe nome, e-mail, senha com ao menos oito caracteres e confirmação. Use dados de teste. Não existe login fixo.
3. Entre com seu e-mail e senha. Em **Entradas**, registre uma bolsa de `1.200,30`, escolha a categoria **Bolsa** e salve. Em **Saídas**, registre `60,20` em **Alimentação**. Use o mesmo mês nos dois lançamentos. O saldo do mês deve ser **R$ 1.140,10**.
4. Em **Alvo**, defina a renda e o limite geral. Crie um alvo de `120,40` para Alimentação. Com essa única saída, a tela deve apresentar **50,00%**. Use as setas para consultar outro mês. Toque no nome do mês para atualizar.
5. Em **Cofrinho**, crie um objetivo e adicione `100,00` no mês atual. O registro aparece como saída do saldo livre. No cenário acima, com todos os lançamentos no mês atual, o saldo fica em **R$ 1.040,10**. O resgate aparece como entrada.
6. Saia e entre novamente. As informações continuam no banco. Recarregar a página exige novo login porque o token fica somente na memória. Uma nova sessão substitui a anterior e expira em 24 horas.

## 5. Acesse o banco no MySQL Workbench

Crie uma conexão **Standard TCP/IP**. Use `localhost` ou `127.0.0.1` como host, `3306` como porta e `root` como usuário. No modo físico use sua senha local. No modo Docker use o valor de `MYSQL_ROOT_PASSWORD` do arquivo `.env` na raiz. Nesse modo a API utiliza o usuário `contaaki` pela rede interna do Docker e o endereço `banco:3306`.

Clique em **Test Connection**, abra a conexão e atualize **Schemas**. Para conferir dados sem consultar senhas ou tokens, execute as consultas abaixo.

```sql
USE contaaki_django;
SHOW TABLES;
SELECT id, first_name, email FROM finance_usuario;
SELECT id, usuario_id, tipo, descricao, valor, data
FROM finance_movimentacao ORDER BY data DESC, id DESC;
SELECT id, planejamento_id, categoria_id, limite FROM finance_metagasto;
SELECT id, nome, objetivo_valor, valor_guardado FROM finance_caixinha;
```

## 6. Inicie, confira e pare os serviços

| Ação | MySQL instalado | MySQL no Docker |
| --- | --- | --- |
| Ver o estado | `docker compose -f compose.fisico.yaml ps -a` | `docker compose ps -a` |
| Consultar a API | `docker compose -f compose.fisico.yaml logs --tail 80 api` | `docker compose logs --tail 80 api` |
| Conferir migrações | `docker compose -f compose.fisico.yaml exec api python manage.py showmigrations finance` | `docker compose exec api python manage.py showmigrations finance` |
| Parar | `docker compose -f compose.fisico.yaml down` | `docker compose down` |

Rode o mesmo script para iniciar novamente ou reconstruir depois de editar o código. O Compose aplica `migrate --noinput` antes de iniciar o Django. Preserve os arquivos `.env` e o volume. A opção `down -v` apaga os dados do volume do Docker.

## 7. Rode os testes

Para executar apenas as cinco funções unitárias no modo físico, use o comando abaixo. No modo Docker, retire `-f compose.fisico.yaml`.

```sh
docker compose -f compose.fisico.yaml exec api python -m unittest finance.test_regras -v
```

Para a suíte completa com banco temporário em memória, execute o comando correspondente ao seu modo.

```sh
docker compose -f compose.fisico.yaml exec api python manage.py test --settings=config.test_settings -v 2
```

A [documentação de testes](docs/TESTES.md) inclui uma execução separada com MySQL 8.4 descartável. Ela não usa o seu banco físico. O SQLite fica restrito à configuração de teste.

## 8. Diagnóstico

| Sintoma | O que conferir |
| --- | --- |
| Porta 3306 ocupada | Use `fisico` se já houver MySQL local. O modo `docker` publica a mesma porta. |
| Porta 8081 ou 8000 ocupada | Encerre a instância anterior do Expo ou da API e repita o script. No Windows consulte `netstat -ano`. No Ubuntu consulte `ss -ltnp`. |
| MySQL 1045 ou 1698 | Confira senha, usuário, acesso TCP e método de autenticação. O modo físico lê `backend/.env`. Execute o script novamente após corrigir esse arquivo. |
| MySQL 2003 | Confira se o serviço está ligado e se a rede do host está habilitada. A [execução nativa](docs/NATIVO.md) independe da rede do Docker. |
| Containers ativos, tela sem dados | Teste a rota de saúde e confira o mês selecionado. Consulte os logs de `api` e `expo`. A primeira compilação web pode levar alguns minutos. |
| Senha do MySQL no Docker não funciona | O MySQL só usa os valores iniciais do `.env` na criação do volume. Recupere os valores usados na primeira execução. Alterar o arquivo sozinho não muda a senha gravada. |
| Código de recuperação não chegou | Por padrão a mensagem aparece nos logs privados da API. Para entrega real configure [SMTP](docs/API.md#recuperação-de-senha). |

## 9. Estrutura e limites

- [Rotas, dados e regras](docs/API.md) detalha os contratos JSON e a divisão em módulos.
- [Execução nativa](docs/NATIVO.md) cobre Windows e Ubuntu com Python 3.12, Node.js 24 e o servidor MySQL instalado.
- [Testes e evidências](docs/TESTES.md) identifica as cinco funções, os casos de integração e as verificações que dependem do seu ambiente.

O projeto é uma entrega local de desenvolvimento. O Expo Web e a API usam HTTP em loopback. Para publicação externa, use HTTPS, um servidor de aplicação de produção e credenciais com permissões limitadas. Os lançamentos são registros manuais. A aplicação não movimenta dinheiro real.

A base do front é o [repositório da equipe](https://github.com/luluanaverdugo/sistema_de_gestao_financeira_cooperativas_ES/tree/501b694b064397c4bae29ac62d6a2877ee2ee9aa). A integração evolui a versão modular anterior, segue os requisitos RF01 a RF18 do documento técnico e usa as capturas do Figma como referência. A licença original está em `LICENSE`. O pacote preserva o SDK, o arquivo de dependências travadas e os recursos visuais originais. Estudos, notícias, notificações e a entrevista inicial dos protótipos ficaram fora desta integração. O cofrinho já fazia parte do Expo e foi conectado à API.

[Referência de rede do Docker](https://docs.docker.com/engine/network/drivers/host/) · [Referência do Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/)
