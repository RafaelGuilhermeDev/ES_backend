# ContaAki • início rápido no Ubuntu

Para usar no navegador, instale uma vez o Docker com Compose v2. Consulte https://docs.docker.com/engine/install/ubuntu/ se necessário. O Docker precisa estar ativo e acessível ao seu usuário.

1. Extraia o ZIP e abra um terminal dentro da pasta ContaAki, onde está iniciar.sh.
2. Execute o mesmo comando na primeira vez e nas próximas.

   ```bash
   bash iniciar.sh
   ```

3. Aguarde o Expo iniciar e abra http://localhost:8081 no computador. Clique em **Cadastre-se**, crie uma conta de teste e entre. Na tela inicial, registre entradas e saídas e confira o extrato.

A primeira execução exige internet e pode levar alguns minutos. O script prepara o MySQL, instala as dependências, aplica as migrações e inicia Django e Expo. As portas 8000 e 8081 precisam estar livres. A porta do MySQL fica interna ao Docker.

**Para parar**, pressione Ctrl+C no terminal. Os dados ficam no volume do Docker. Guarde o arquivo oculto .env.compose.local na pasta do projeto. Ele contém as credenciais do banco e precisa ser mantido para reiniciar. Não o compartilhe. Evite remover o volume.

Este ambiente local cria um banco separado. Ele não importa dados da instalação manual. Não execute o SQL antigo, que contém DROP DATABASE. Para celular, execução sem Docker, testes e detalhes da API, veja [o guia manual](GUIA_MANUAL.md).

Para atualizar o código após uma edição, interrompa o processo e execute o comando novamente.
