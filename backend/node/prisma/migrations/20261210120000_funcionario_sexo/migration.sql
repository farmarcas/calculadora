-- Spec 066: sexo do funcionário (F ou M; nulo = não informado) e a regra de domingo da escala (CLT art. 386). Coluna nova e opcional.
ALTER TABLE "funcionarios" ADD COLUMN "sexo" TEXT;
ALTER TABLE "funcionarios" ADD CONSTRAINT "funcionarios_sexo_check" CHECK ("sexo" IS NULL OR "sexo" IN ('F', 'M'));

-- Parâmetro com vigência (aviso por padrão; "erro" bloqueia a publicação). Valor a confirmar com o jurídico.
INSERT INTO "parametros_escala" ("id", "chave", "valor", "vigencia_inicio", "situacao", "criado_por") VALUES
 (gen_random_uuid(), 'domingoFeminino', '{"nivel":"aviso","domingosSeguidosMax":2}', '2000-01-01', 'validar', 'sistema');
