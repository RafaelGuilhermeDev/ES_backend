-- =====================================================================
-- ContaAki - Gestão e Educação Financeira Pessoal
-- Banco de dados relacional (MySQL 8.0.16 ou superior)
-- Escopo: MVP (M1 Contas, M2 Movimentações, M3 Categorias, M4 Metas)
-- =====================================================================

DROP DATABASE IF EXISTS contaaki;
CREATE DATABASE contaaki
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
USE contaaki;

-- ---------------------------------------------------------------------
-- M1 - USUÁRIOS (RF01, RF02, RF04, RF05)
-- ---------------------------------------------------------------------
CREATE TABLE usuarios (
  id               CHAR(36)     NOT NULL DEFAULT (UUID()),
  nome_completo    VARCHAR(120) NOT NULL,
  email            VARCHAR(160) NOT NULL,
  senha_hash       VARCHAR(255) NOT NULL,              -- bcrypt/Argon2 (RNF09)
  data_nascimento  DATE         NULL,
  telefone         VARCHAR(20)  NULL,
  tamanho_texto    ENUM('PEQUENO','MEDIO','GRANDE') NOT NULL DEFAULT 'MEDIO', -- RNF12
  criado_em        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT pk_usuarios PRIMARY KEY (id),
  CONSTRAINT uq_usuarios_email UNIQUE (email)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- M1 - TOKENS DE RECUPERAÇÃO DE SENHA (RF03)
-- ---------------------------------------------------------------------
CREATE TABLE tokens_recuperacao_senha (
  id          CHAR(36)  NOT NULL DEFAULT (UUID()),
  usuario_id  CHAR(36)  NOT NULL,
  token_hash  CHAR(64)  NOT NULL,                      -- hash SHA-256 do token enviado por e-mail
  expira_em   DATETIME  NOT NULL,
  usado_em    DATETIME  NULL,
  criado_em   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_tokens PRIMARY KEY (id),
  CONSTRAINT uq_tokens_hash UNIQUE (token_hash),
  CONSTRAINT fk_tokens_usuario FOREIGN KEY (usuario_id)
    REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- M3 - CATEGORIAS E SUBCATEGORIAS (RF11, RF12, RF13)
--   * ENTRADA: categorias simples
--   * SAIDA: categoria principal (categoria_pai_id NULL) ou subcategoria
-- ---------------------------------------------------------------------
CREATE TABLE categorias (
  id                CHAR(36)     NOT NULL DEFAULT (UUID()),
  usuario_id        CHAR(36)     NOT NULL,
  categoria_pai_id  CHAR(36)     NULL,
  nome              VARCHAR(80)  NOT NULL,
  tipo              ENUM('ENTRADA','SAIDA') NOT NULL,
  -- coluna auxiliar para a unicidade tratar o NULL do pai como valor comparável
  pai_chave         CHAR(36) GENERATED ALWAYS AS (IFNULL(categoria_pai_id, '')) VIRTUAL,
  criado_em         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT pk_categorias PRIMARY KEY (id),
  -- chave alternativa usada por FKs compostas (garante dono e tipo corretos)
  CONSTRAINT uq_categorias_id_usuario_tipo UNIQUE (id, usuario_id, tipo),
  CONSTRAINT uq_categorias_id_usuario UNIQUE (id, usuario_id),
  -- não permite nomes repetidos no mesmo nível, para o mesmo usuário e tipo
  CONSTRAINT uq_categorias_nome UNIQUE (usuario_id, tipo, pai_chave, nome),
  CONSTRAINT fk_categorias_usuario FOREIGN KEY (usuario_id)
    REFERENCES usuarios (id) ON DELETE RESTRICT,
  -- subcategoria deve pertencer ao mesmo usuário e ao mesmo tipo da categoria pai
  CONSTRAINT fk_categorias_pai FOREIGN KEY (categoria_pai_id, usuario_id, tipo)
    REFERENCES categorias (id, usuario_id, tipo) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- M2 - MOVIMENTAÇÕES FINANCEIRAS (RF06, RF07, RF08, RF09, RF10)
-- ---------------------------------------------------------------------
CREATE TABLE movimentacoes (
  id                  CHAR(36)      NOT NULL DEFAULT (UUID()),
  usuario_id          CHAR(36)      NOT NULL,
  categoria_id        CHAR(36)      NOT NULL,
  tipo                ENUM('ENTRADA','SAIDA') NOT NULL,
  descricao           VARCHAR(150)  NOT NULL,
  valor               DECIMAL(12,2) NOT NULL,                       -- RNF03
  data_movimentacao   DATE          NOT NULL,
  forma               ENUM('DINHEIRO','CREDITO_EM_CONTA','PIX','TRANSFERENCIA',
                           'DEBITO_EM_CONTA','CARTAO_CREDITO') NOT NULL,
  banco               VARCHAR(80)   NULL,
  criado_em           TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT pk_movimentacoes PRIMARY KEY (id),
  CONSTRAINT ck_mov_valor_positivo CHECK (valor > 0),
  -- entrada: dinheiro/crédito em conta | saída: dinheiro, pix, transferência, débito, cartão
  CONSTRAINT ck_mov_forma_por_tipo CHECK (
    (tipo = 'ENTRADA' AND forma IN ('DINHEIRO','CREDITO_EM_CONTA')) OR
    (tipo = 'SAIDA'   AND forma IN ('DINHEIRO','PIX','TRANSFERENCIA','DEBITO_EM_CONTA','CARTAO_CREDITO'))
  ),
  CONSTRAINT fk_mov_usuario FOREIGN KEY (usuario_id)
    REFERENCES usuarios (id) ON DELETE RESTRICT,
  -- a categoria precisa ser do mesmo usuário (RN01) e do mesmo tipo da movimentação
  -- ON DELETE RESTRICT impede excluir categoria com movimentações (RF13)
  CONSTRAINT fk_mov_categoria FOREIGN KEY (categoria_id, usuario_id, tipo)
    REFERENCES categorias (id, usuario_id, tipo) ON DELETE RESTRICT,
  INDEX idx_mov_extrato (usuario_id, data_movimentacao),
  INDEX idx_mov_categoria (categoria_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- M4 - PLANEJAMENTO MENSAL (RF14, RF18)
-- ---------------------------------------------------------------------
CREATE TABLE planejamentos_mensais (
  id                CHAR(36)      NOT NULL DEFAULT (UUID()),
  usuario_id        CHAR(36)      NOT NULL,
  mes               TINYINT       NOT NULL,
  ano               SMALLINT      NOT NULL,
  renda_estimada    DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  limite_geral_gastos DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  criado_em         TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT pk_planejamentos PRIMARY KEY (id),
  CONSTRAINT uq_planejamentos_id_usuario UNIQUE (id, usuario_id),
  -- um planejamento por mês/ano por usuário; meses antigos ficam preservados
  CONSTRAINT uq_planejamentos_periodo UNIQUE (usuario_id, ano, mes),
  CONSTRAINT ck_plan_mes CHECK (mes BETWEEN 1 AND 12),
  CONSTRAINT ck_plan_ano CHECK (ano BETWEEN 2000 AND 2100),
  CONSTRAINT ck_plan_renda CHECK (renda_estimada >= 0),
  CONSTRAINT ck_plan_limite CHECK (limite_geral_gastos >= 0),
  CONSTRAINT fk_plan_usuario FOREIGN KEY (usuario_id)
    REFERENCES usuarios (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- M4 - METAS DE GASTO POR CATEGORIA/SUBCATEGORIA (RF15, RF16, RF17)
-- ---------------------------------------------------------------------
CREATE TABLE metas_gasto (
  id               CHAR(36)      NOT NULL DEFAULT (UUID()),
  planejamento_id  CHAR(36)      NOT NULL,
  usuario_id       CHAR(36)      NOT NULL,
  categoria_id     CHAR(36)      NOT NULL,
  tipo_categoria   ENUM('SAIDA') NOT NULL DEFAULT 'SAIDA',   -- meta só existe para saídas
  valor_limite     DECIMAL(12,2) NOT NULL,
  criado_em        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT pk_metas PRIMARY KEY (id),
  CONSTRAINT uq_metas_plan_categoria UNIQUE (planejamento_id, categoria_id),
  CONSTRAINT ck_meta_valor CHECK (valor_limite > 0),
  CONSTRAINT fk_meta_planejamento FOREIGN KEY (planejamento_id, usuario_id)
    REFERENCES planejamentos_mensais (id, usuario_id) ON DELETE RESTRICT,
  CONSTRAINT fk_meta_categoria FOREIGN KEY (categoria_id, usuario_id, tipo_categoria)
    REFERENCES categorias (id, usuario_id, tipo) ON DELETE RESTRICT,
  INDEX idx_meta_categoria (categoria_id)
) ENGINE=InnoDB;

-- =====================================================================
-- VIEWS
-- =====================================================================

-- Resumo mensal do extrato (RF08, RN02): saldo = entradas - saídas
CREATE VIEW vw_extrato_resumo AS
SELECT
  m.usuario_id,
  YEAR(m.data_movimentacao)  AS ano,
  MONTH(m.data_movimentacao) AS mes,
  SUM(CASE WHEN m.tipo = 'ENTRADA' THEN m.valor ELSE 0 END) AS total_entradas,
  SUM(CASE WHEN m.tipo = 'SAIDA'   THEN m.valor ELSE 0 END) AS total_saidas,
  SUM(CASE WHEN m.tipo = 'ENTRADA' THEN m.valor ELSE -m.valor END) AS saldo_periodo,
  CASE WHEN SUM(CASE WHEN m.tipo = 'ENTRADA' THEN m.valor ELSE -m.valor END) >= 0
       THEN 'POSITIVO' ELSE 'NEGATIVO' END AS situacao_saldo
FROM movimentacoes m
GROUP BY m.usuario_id, YEAR(m.data_movimentacao), MONTH(m.data_movimentacao);

-- Subtotais por categoria/subcategoria (RF09)
CREATE VIEW vw_extrato_por_categoria AS
SELECT
  m.usuario_id,
  YEAR(m.data_movimentacao)  AS ano,
  MONTH(m.data_movimentacao) AS mes,
  m.tipo,
  c.id   AS categoria_id,
  c.nome AS categoria,
  cp.nome AS categoria_principal,
  SUM(m.valor) AS subtotal
FROM movimentacoes m
JOIN categorias c       ON c.id = m.categoria_id
LEFT JOIN categorias cp ON cp.id = c.categoria_pai_id
GROUP BY m.usuario_id, YEAR(m.data_movimentacao), MONTH(m.data_movimentacao),
         m.tipo, c.id, c.nome, cp.nome;

-- Limite consolidado por categoria principal (RF16)
-- Regra: se houver metas em subcategorias, vale a SOMA delas; senão, vale a meta da própria
-- categoria principal. Assim não há dupla contagem.
CREATE VIEW vw_limites_consolidados AS
SELECT
  p.id         AS planejamento_id,
  p.usuario_id AS usuario_id,
  p.ano, p.mes,
  cp.id        AS categoria_id,
  cp.nome      AS categoria,
  COALESCE(sub.soma_sub, mp.valor_limite) AS limite_consolidado
FROM planejamentos_mensais p
JOIN categorias cp
  ON cp.usuario_id = p.usuario_id AND cp.tipo = 'SAIDA' AND cp.categoria_pai_id IS NULL
LEFT JOIN metas_gasto mp
  ON mp.planejamento_id = p.id AND mp.categoria_id = cp.id
LEFT JOIN (
  SELECT mg.planejamento_id, c.categoria_pai_id, SUM(mg.valor_limite) AS soma_sub
  FROM metas_gasto mg
  JOIN categorias c ON c.id = mg.categoria_id
  WHERE c.categoria_pai_id IS NOT NULL
  GROUP BY mg.planejamento_id, c.categoria_pai_id
) sub ON sub.planejamento_id = p.id AND sub.categoria_pai_id = cp.id
WHERE COALESCE(sub.soma_sub, mp.valor_limite) IS NOT NULL;

-- Acompanhamento planejado x realizado (RF17)
CREATE VIEW vw_acompanhamento_metas AS
SELECT
  l.planejamento_id, l.usuario_id, l.ano, l.mes,
  l.categoria_id, l.categoria,
  l.limite_consolidado                                   AS valor_planejado,
  COALESCE(g.gasto, 0)                                   AS gasto_realizado,
  l.limite_consolidado - COALESCE(g.gasto, 0)            AS saldo_disponivel,  -- negativo = excedente
  ROUND(COALESCE(g.gasto, 0) / l.limite_consolidado * 100, 2) AS percentual_utilizado,
  CASE WHEN COALESCE(g.gasto, 0) <= l.limite_consolidado
       THEN 'DENTRO_DO_LIMITE' ELSE 'ACIMA_DO_LIMITE' END AS situacao   -- rótulo textual (RNF11)
FROM vw_limites_consolidados l
LEFT JOIN (
  SELECT m.usuario_id,
         YEAR(m.data_movimentacao)  AS ano,
         MONTH(m.data_movimentacao) AS mes,
         COALESCE(c.categoria_pai_id, c.id) AS categoria_principal_id,
         SUM(m.valor) AS gasto
  FROM movimentacoes m
  JOIN categorias c ON c.id = m.categoria_id
  WHERE m.tipo = 'SAIDA'
  GROUP BY m.usuario_id, YEAR(m.data_movimentacao), MONTH(m.data_movimentacao),
           COALESCE(c.categoria_pai_id, c.id)
) g ON g.usuario_id = l.usuario_id AND g.ano = l.ano AND g.mes = l.mes
   AND g.categoria_principal_id = l.categoria_id;

-- =====================================================================
-- PROCEDURES
-- =====================================================================
DELIMITER $$

-- Categorias padrão criadas no cadastro (UC01, passo 4)
CREATE PROCEDURE sp_inicializar_categorias_padrao(IN p_usuario_id CHAR(36))
BEGIN
  DECLARE v_comunicacao CHAR(36);
  SET v_comunicacao = UUID();

  INSERT INTO categorias (usuario_id, nome, tipo) VALUES
    (p_usuario_id, 'Salário',          'ENTRADA'),
    (p_usuario_id, 'Bolsa',            'ENTRADA'),
    (p_usuario_id, 'Mesada',           'ENTRADA'),
    (p_usuario_id, 'Aposentadoria',    'ENTRADA'),
    (p_usuario_id, 'Trabalhos extras', 'ENTRADA'),
    (p_usuario_id, 'Alimentação',      'SAIDA'),
    (p_usuario_id, 'Moradia',          'SAIDA'),
    (p_usuario_id, 'Transporte',       'SAIDA'),
    (p_usuario_id, 'Saúde',            'SAIDA'),
    (p_usuario_id, 'Lazer',            'SAIDA');

  INSERT INTO categorias (id, usuario_id, nome, tipo)
    VALUES (v_comunicacao, p_usuario_id, 'Comunicação', 'SAIDA');

  INSERT INTO categorias (usuario_id, categoria_pai_id, nome, tipo) VALUES
    (p_usuario_id, v_comunicacao, 'Internet',      'SAIDA'),
    (p_usuario_id, v_comunicacao, 'Dados móveis',  'SAIDA');
END$$

-- Exclusão permanente de conta (RF05): apaga tudo na ordem correta, em uma transação
CREATE PROCEDURE sp_excluir_conta(IN p_usuario_id CHAR(36))
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;
    DELETE FROM metas_gasto            WHERE usuario_id = p_usuario_id;
    DELETE FROM planejamentos_mensais  WHERE usuario_id = p_usuario_id;
    DELETE FROM movimentacoes          WHERE usuario_id = p_usuario_id;
    DELETE FROM categorias             WHERE usuario_id = p_usuario_id AND categoria_pai_id IS NOT NULL;
    DELETE FROM categorias             WHERE usuario_id = p_usuario_id;
    DELETE FROM tokens_recuperacao_senha WHERE usuario_id = p_usuario_id;
    DELETE FROM usuarios               WHERE id = p_usuario_id;
  COMMIT;
END$$

DELIMITER ;