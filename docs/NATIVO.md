# Execução nativa com MySQL instalado

Este caminho usa o mesmo front e as mesmas migrações do Docker. Use Python 3.12, Node.js 24 com npm e MySQL 8.0.16 ou superior. Antes de iniciar, pare a execução anterior nas portas 8000 e 8081. Mantenha o MySQL em `localhost:3306`.

## Windows com PowerShell

No primeiro terminal, comece na pasta `ContaAki`. O assistente pede a senha do MySQL uma única vez e cria `backend/.env`. Se já existir, ele preserva o arquivo.

```powershell
py -3.12 configurar.py fisico
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe preparar_banco.py
.\.venv\Scripts\python.exe manage.py migrate --noinput
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

No segundo terminal, comece novamente na pasta `ContaAki`.

```powershell
cd frontend
npm.cmd ci
npm.cmd run web -- --port 8081
```

Esses comandos chamam o Python do ambiente virtual e o executável `npm.cmd` diretamente. Você pode manter a política de execução do PowerShell.

## Ubuntu com Bash

Se o Python não conseguir criar o ambiente, instale o pacote `python3-venv` correspondente à versão usada. No primeiro terminal, comece na pasta `ContaAki`.

```bash
python3.12 configurar.py fisico
cd backend
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python preparar_banco.py
.venv/bin/python manage.py migrate --noinput
.venv/bin/python manage.py runserver 127.0.0.1:8000
```

No segundo terminal, comece novamente na pasta `ContaAki`.

```bash
cd frontend
npm ci
npm run web -- --port 8081
```

Em ambos os sistemas, abra [o aplicativo](http://localhost:8081). Se o Expo sugerir outra porta, feche a instância anterior e repita o comando. Use Ctrl+C em cada terminal para parar. Nas próximas execuções, repita `migrate` se houver migrações novas, inicie o Django e volte a iniciar o Expo. Reinstale dependências apenas quando forem alteradas.

## Quando o root usa autenticação por socket

No Ubuntu, se `sudo mysql` funcionar e o login TCP com senha falhar, é possível manter o administrador como está e criar uma conta da aplicação. No console administrativo, substitua o texto de senha por uma senha longa e exclusiva. Use um nome de usuário livre.

```sql
CREATE DATABASE IF NOT EXISTS contaaki_django
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'contaaki_app'@'localhost' IDENTIFIED BY 'NovaSenhaForte123!';
GRANT ALL PRIVILEGES ON contaaki_django.* TO 'contaaki_app'@'localhost';
```

No arquivo `backend/.env`, defina `MYSQL_USER=contaaki_app`, `MYSQL_PASSWORD` com a mesma senha e `CRIAR_SCHEMA=0`. Mantenha `MYSQL_HOST=localhost` e `MYSQL_PORT=3306`. Se ainda não gerou o arquivo, execute `configurar.py fisico` com a senha dessa conta e depois ajuste o usuário. Reinicie a API. Essa conta atua apenas no banco do projeto.

## Emulador e celular

A configuração inicial atende o navegador do computador. Para o emulador Android, use `EXPO_PUBLIC_API_URL=http://10.0.2.2:8000/api` em `frontend/.env.local` e inclua `10.0.2.2` na lista `DJANGO_ALLOWED_HOSTS` do `backend/.env`. Inicie o Expo com `npm start -- --port 8081`. Para um celular, use uma rede privada de teste, um cliente Expo compatível com o SDK 58 e o IP local do computador em vez de `localhost`. O Django precisa escutar nesse IP, que também deve entrar em `DJANGO_ALLOWED_HOSTS`. Reinicie o Expo após mudar a URL. Mantenha o MySQL restrito ao computador. A validação desta entrega foi feita no Expo Web.
