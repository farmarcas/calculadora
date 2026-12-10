-- Spec 066: Escala Inteligente. Tabelas novas; nada existente muda.
CREATE TABLE "escalas" (
    "id" UUID NOT NULL,
    "ge_id" UUID NOT NULL,
    "loja_id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "mes" TEXT NOT NULL,
    "inicio" DATE NOT NULL,
    "fim" DATE NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'rascunho',
    "regras" JSONB,
    "criado_por" TEXT NOT NULL,
    "atualizado_por" TEXT NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "escalas_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "escalas_status_check" CHECK ("status" IN ('rascunho', 'agendada', 'ativa', 'encerrada'))
);

CREATE TABLE "escala_pessoas" (
    "id" UUID NOT NULL,
    "escala_id" UUID NOT NULL,
    "funcionario_id" UUID NOT NULL,
    "ordem" INTEGER NOT NULL,
    "cargo" TEXT NOT NULL,
    "regime" TEXT NOT NULL DEFAULT '5x2_40h',
    "folga_fixa_dow" INTEGER,
    "ultimo_domingo_folga" DATE,
    "equilibrar_domingos" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "escala_pessoas_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "escala_pessoas_folga_check" CHECK ("folga_fixa_dow" IS NULL OR "folga_fixa_dow" BETWEEN 0 AND 6)
);

CREATE TABLE "escala_ausencias" (
    "id" UUID NOT NULL,
    "escala_pessoa_id" UUID NOT NULL,
    "tipo" TEXT NOT NULL,
    "inicio" DATE NOT NULL,
    "fim" DATE NOT NULL,
    "motivo" TEXT,
    "conta_na_cobertura" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "escala_ausencias_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "escala_codigos_turno" (
    "id" UUID NOT NULL,
    "escala_id" UUID NOT NULL,
    "tipo" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "entrada" INTEGER NOT NULL,
    "saida_almoco" INTEGER NOT NULL,
    "volta" INTEGER NOT NULL,
    "saida" INTEGER NOT NULL,
    "estendido" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "escala_codigos_turno_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "escala_celulas" (
    "id" UUID NOT NULL,
    "escala_pessoa_id" UUID NOT NULL,
    "dia" INTEGER NOT NULL,
    "codigo" TEXT NOT NULL,
    "origem" TEXT NOT NULL DEFAULT 'gerada',
    "horarios" JSONB,
    CONSTRAINT "escala_celulas_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "escala_ajustes" (
    "id" UUID NOT NULL,
    "escala_id" UUID NOT NULL,
    "escala_pessoa_id" UUID NOT NULL,
    "escopo" TEXT NOT NULL,
    "mudancas" JSONB NOT NULL,
    "feito_por" TEXT NOT NULL,
    "feito_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "desfeito" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "escala_ajustes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "parametros_escala" (
    "id" UUID NOT NULL,
    "chave" TEXT NOT NULL,
    "valor" JSONB NOT NULL,
    "vigencia_inicio" DATE NOT NULL,
    "situacao" TEXT NOT NULL DEFAULT 'validar',
    "criado_por" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "parametros_escala_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "escalas_loja_id_status_idx" ON "escalas"("loja_id", "status");
CREATE INDEX "escalas_ge_id_idx" ON "escalas"("ge_id");
CREATE UNIQUE INDEX "escala_pessoas_escala_id_funcionario_id_key" ON "escala_pessoas"("escala_id", "funcionario_id");
CREATE INDEX "escala_pessoas_escala_id_idx" ON "escala_pessoas"("escala_id");
CREATE INDEX "escala_ausencias_escala_pessoa_id_idx" ON "escala_ausencias"("escala_pessoa_id");
CREATE UNIQUE INDEX "escala_codigos_turno_escala_id_codigo_key" ON "escala_codigos_turno"("escala_id", "codigo");
CREATE UNIQUE INDEX "escala_celulas_escala_pessoa_id_dia_key" ON "escala_celulas"("escala_pessoa_id", "dia");
CREATE INDEX "escala_ajustes_escala_id_feito_em_idx" ON "escala_ajustes"("escala_id", "feito_em");
CREATE INDEX "parametros_escala_chave_vigencia_inicio_idx" ON "parametros_escala"("chave", "vigencia_inicio");

ALTER TABLE "escalas" ADD CONSTRAINT "escalas_loja_id_fkey" FOREIGN KEY ("loja_id") REFERENCES "lojas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "escala_pessoas" ADD CONSTRAINT "escala_pessoas_escala_id_fkey" FOREIGN KEY ("escala_id") REFERENCES "escalas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "escala_pessoas" ADD CONSTRAINT "escala_pessoas_funcionario_id_fkey" FOREIGN KEY ("funcionario_id") REFERENCES "funcionarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "escala_ausencias" ADD CONSTRAINT "escala_ausencias_escala_pessoa_id_fkey" FOREIGN KEY ("escala_pessoa_id") REFERENCES "escala_pessoas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "escala_codigos_turno" ADD CONSTRAINT "escala_codigos_turno_escala_id_fkey" FOREIGN KEY ("escala_id") REFERENCES "escalas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "escala_celulas" ADD CONSTRAINT "escala_celulas_escala_pessoa_id_fkey" FOREIGN KEY ("escala_pessoa_id") REFERENCES "escala_pessoas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "escala_ajustes" ADD CONSTRAINT "escala_ajustes_escala_id_fkey" FOREIGN KEY ("escala_id") REFERENCES "escalas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Parâmetros iniciais (valores do protótipo e da pesquisa legal). Todos ficam "validar" até o jurídico confirmar.
INSERT INTO "parametros_escala" ("id", "chave", "valor", "vigencia_inicio", "situacao", "criado_por") VALUES
 (gen_random_uuid(), 'fases', '[{"desde":"2000-01-01","repousosPorSemana":1,"jornadaSemanalMin":2640},{"desde":"2026-12-16","repousosPorSemana":2,"jornadaSemanalMin":2520},{"desde":"2027-12-16","repousosPorSemana":2,"jornadaSemanalMin":2400}]', '2000-01-01', 'validar', 'sistema'),
 (gen_random_uuid(), 'descanso', '{"interjornadaMin":660}', '2000-01-01', 'validar', 'sistema'),
 (gen_random_uuid(), 'intervalo', '{"acima6hMin":60,"ate6hMin":15,"maxMin":120,"minimoConvencaoMin":null,"jornadaDiariaMaxMin":600}', '2000-01-01', 'validar', 'sistema'),
 (gen_random_uuid(), 'domingo', '{"domingosSeguidosMax":3,"domingosDesbalanceadosDiff":2}', '2000-01-01', 'validar', 'sistema'),
 (gen_random_uuid(), 'qualidade', '{"repeticaoDias":10,"coberturaLimitePct":70,"penalidades":{"erro":3,"tetoErro":15,"aviso":1,"tetoAviso":10}}', '2000-01-01', 'validar', 'sistema'),
 (gen_random_uuid(), 'necessidade', '{"Atendente":{"semana":[[0,1],[7,2],[10,3]],"domingo":[[0,1],[8,2]]},"Farmacêutico":{"semana":[[0,0],[8,1]],"domingo":[[0,0],[8,1]]},"Líder":{"semana":[[0,0],[8,1]],"domingo":[[0,0]]}}', '2000-01-01', 'validar', 'sistema'),
 (gen_random_uuid(), 'farmaceutico', '{"nivel":"erro"}', '2000-01-01', 'validar', 'sistema');
