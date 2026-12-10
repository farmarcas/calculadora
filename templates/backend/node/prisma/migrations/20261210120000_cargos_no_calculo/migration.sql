-- Spec 069: Administrativo, Apoio e Outros passam a entrar no cálculo da escala.
-- Só reclassifica dados antigos; nenhuma tabela ou coluna muda e nada é apagado.
-- Quem estava em "Outros (fora do cálculo)" foi gravado sem função (nulo): passa a "Outros".
UPDATE "funcionarios"
SET "funcao_escala" = 'Outros'
WHERE "funcao_escala" IS NULL
   OR "funcao_escala" NOT IN ('Farmacêutico', 'Atendimento', 'Caixa', 'Administrativo', 'Apoio', 'Outros');

-- O texto do cargo que o cadastro gravava para "fora do cálculo" vira só "Outros".
UPDATE "funcionarios"
SET "cargo" = 'Outros'
WHERE "cargo" = 'Outros Cargos (Fora do Cálculo)';
