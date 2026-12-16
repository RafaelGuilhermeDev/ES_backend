# API HTTP do ContaAki

A base local é `http://127.0.0.1:8000/api`. Use a barra final nas rotas. As escritas recebem um objeto JSON com `Content-Type: application/json`. Use valores decimais em texto com ponto e duas casas, datas em `AAAA-MM-DD` e IDs retornados pela API.

## Autenticação

| Método e rota | Corpo ou resultado |
| --- | --- |
| `GET /saude/` | Retorna 200 quando uma consulta ao banco funciona, ou 503 quando o banco está indisponível |
| `POST /auth/registro/` | Recebe `nome`, `email`, `senha` e `confirmacao`. Aceita `telefone` e `nascimento` opcionais. Cria as categorias iniciais |
| `POST /auth/login/` | Recebe `email` e `senha`. Retorna `token` e `perfil` |
| `POST /auth/recuperar/` | Recebe `email` e devolve mensagem genérica |
| `POST /auth/redefinir/` | Recebe `email`, `codigo` e `senha` nova. Invalida o token atual |
| `GET /auth/perfil/` | Retorna os dados da conta atual |
| `PATCH /auth/perfil/` | Aceita `nome`, `telefone`, `nascimento` e `tamanho_texto`. E-mail somente para leitura |
| `DELETE /auth/perfil/` | Exige `senha` e `confirmar` igual a `true`. Exclui também os dados financeiros do usuário |
| `POST /auth/logout/` | Revoga o token, retorna 204 |

As cinco primeiras rotas são públicas. Envie `Authorization: Token SEU_TOKEN` nas demais chamadas. A identidade vem do token. Um identificador de outro usuário não autoriza acesso. O login substitui a sessão anterior. A expiração é de 24 horas. As opções de tamanho de texto são `PEQUENO`, `MEDIO` e `GRANDE`.

## Dados financeiros

| Método e rota | Comportamento |
| --- | --- |
| `GET /estado/?mes=2026-12` | Devolve extrato, subtotais, saldos, categorias, metas, planejamento e cofrinhos. Sem mês, usa o mês atual de São Paulo |
| `GET /categorias/` | Lista categorias de entrada e saída do titular |
| `POST /categorias/` | Recebe `tipo`, `nome` e, para uma subcategoria de saída, ID em `pai` |
| `PATCH /categorias/{id}/` | Altera `nome` e preserva o ID no histórico |
| `DELETE /categorias/{id}/` | Bloqueia a exclusão se houver filhas, metas ou movimentações, retornando detalhes e IDs |
| `GET /movimentos/?mes=2026-12&tipo=saida` | Filtros opcionais. Sem filtros, devolve todo o extrato do titular com totais e subtotais |
| `POST /movimentos/` | Cria uma entrada ou saída. Corpo no exemplo abaixo |
| `GET /movimentos/{id}/` | Devolve um lançamento |
| `PUT /movimentos/{id}/` | Substitui os dados do lançamento. Envie o corpo completo |
| `DELETE /movimentos/{id}/` | Exige `{"confirmar":true}`. Operações vinculadas ao cofrinho ficam protegidas |
| `GET /planejamento/?mes=2026-12` | Consulta o plano do período. Retorna 404 se ainda não existir |
| `POST /planejamento/` | Cria ou atualiza o plano para `mes`, com `renda_estimada` e `limite_geral` |
| `DELETE /planejamento/?mes=2026-12` | Exige `{"confirmar":true}`. Remove o plano e suas metas, preservando o extrato |
| `GET /metas/?mes=2026-12` | Lista limites, gastos, valores disponíveis e percentuais |
| `POST /metas/` | Cria ou atualiza `limite` para `categoria_id` e `mes`. Se necessário, inicializa o plano com renda e limite geral zero |
| `DELETE /metas/{id}/` | Exige `{"confirmar":true}` e preserva os lançamentos |
| `GET /caixinhas/` | Lista os objetivos com saldo atual e histórico próprio |
| `POST /caixinhas/` | Recebe `nome`, `objetivoValor` e `observacoes` opcionais |
| `POST /caixinhas/{id}/movimentos/` | Recebe `tipo` igual a `entrada` para guardar ou `retirada` para resgatar, `valor` e `descricao` opcional |

Em parâmetros de consulta, `mes` aceita `AAAA-MM` ou uma data ISO completa. No corpo de uma gravação, envie uma data completa, como `2026-12-01`. O servidor identifica o mês pelo primeiro dia. Nos lançamentos, a data omitida assume o dia atual e a forma omitida assume `DINHEIRO`. Para movimentações e metas, informe `categoria_id` ou `categoria` com nome de categoria principal. A segunda opção pode criar a categoria. Para subcategorias, use o ID.

### Exemplo de saída

Consulte `GET /categorias/` e troque `7` pelo ID de uma categoria de saída da sua conta. Envie a `POST /movimentos/`.

```json
{
  "tipo": "saida",
  "descricao": "Conta de internet",
  "categoria_id": 7,
  "valor": "89.90",
  "data": "2026-12-10",
  "forma": "PIX",
  "banco": "Banco de exemplo"
}
```

Entradas aceitam `DINHEIRO` ou `CREDITO_EM_CONTA`. Saídas aceitam `DINHEIRO`, `PIX`, `TRANSFERENCIA`, `DEBITO_EM_CONTA` ou `CARTAO_CREDITO`. Banco é opcional. Os códigos usuais são 200 para leitura ou atualização, 201 para criação de registro, 204 para exclusão sem corpo, 400 para validação, 401 para sessão inválida, 404 para recurso ausente ou de outro titular e 429 para excesso de tentativas de autenticação.

### Exemplo de planejamento e meta

Envie a `POST /planejamento/`.

```json
{"mes":"2026-12-01","renda_estimada":"2000.00","limite_geral":"1300.00"}
```

Depois envie a `POST /metas/` com o ID válido do mesmo exemplo.

```json
{"mes":"2026-12-01","categoria_id":7,"limite":"100.00"}
```

Com a única saída de R$ 89,90, restam R$ 10,10 na meta. O campo `percentual` vale `"89.90"`. Em `/estado/` use `consolidados` e `limiteDistribuido` para o total dos limites. Quando uma categoria tem metas filhas, o limite efetivo é a soma delas. A meta direta da categoria volta a valer se todas as metas filhas forem removidas. Somar indiscriminadamente as linhas de `alvosGastos` contaria pais e filhas duas vezes.

O saldo mensal considera entradas menos saídas do período. O acumulado inclui movimentos até o último dia do mês selecionado. A renda estimada não gera crédito. O histórico de cada cofrinho é independente do filtro mensal, e sua movimentação também gera um lançamento no extrato da data da operação.

## Recuperação de senha

Em desenvolvimento, o Django imprime o código no terminal da API. O código dura até uma hora e deixa de ser aceito após a redefinição. Para enviar e-mails reais, configure o arquivo `backend/.env` no modo físico ou `.env` na raiz no modo Docker e reinicie o serviço. Use dados do seu provedor.

```dotenv
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.exemplo.invalid
EMAIL_PORT=587
EMAIL_USE_TLS=1
EMAIL_HOST_USER=seu_usuario
EMAIL_HOST_PASSWORD='senha_do_provedor'
DEFAULT_FROM_EMAIL=remetente@exemplo.invalid
```

Não coloque credenciais em `EXPO_PUBLIC_*` nem compartilhe os logs de recuperação.

## Onde alterar o código

| Arquivo ou pasta | Responsabilidade |
| --- | --- |
| `backend/config/settings.py` | Banco, CORS, validação de senha, e-mail e autenticação |
| `backend/finance/models.py` e `migrations/` | Entidades, chaves, índices e evolução do esquema |
| `backend/finance/urls.py` e `api/` | Rotas, operações por recurso, validação de titularidade e respostas |
| `backend/finance/serializers.py` e `parsers.py` | Campos aceitos e validação de JSON |
| `backend/finance/regras.py` | Cinco funções de cálculo e validação testadas sem banco |
| `backend/finance/services.py` | Escritas financeiras, bloqueios e regras de integridade |
| `backend/finance/consultas.py` | Consultas em lote e consolidação do painel |
| `frontend/src/services/` e `domain/financeiro.ts` | HTTP, token, conversão das respostas e contratos de dados |
| `frontend/src/context/FinancasContext.tsx` | Sincronização após login, mudança de mês ou gravação |
| `frontend/src/app/` e `components/` | Telas do Expo, perfil, recuperação, categorias e controles do planejamento |

Quando alterar os modelos, gere a migração no código local com `python manage.py makemigrations finance`, inspecione o arquivo gerado e execute `python manage.py migrate`. Ao usar o Docker, reconstrua a imagem para incorporar a migração ao pacote.
