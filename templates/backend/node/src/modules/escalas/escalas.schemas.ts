import { z } from 'zod';

const vazio = z.object({}).strict();
const id = z.object({ id: z.string().uuid() }).strict();
const req = <B extends z.ZodType, P extends z.ZodType, Q extends z.ZodType = typeof vazio>(
  body: B,
  params: P,
  query?: Q,
) => z.object({ body, params, query: (query ?? vazio.default({})) as unknown as Q });

const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a data como AAAA-MM-DD');
const minutos = z.number().int().min(0).max(1800);
export const REGIMES = ['5x2_40h', '5x2_42h', '6x1', '12x36'] as const;
export const CARGOS = ['Atendente', 'Farmacêutico', 'Líder'] as const;

const ausencia = z
  .object({
    tipo: z.enum(['ferias', 'atestado', 'outro']),
    inicio: data,
    fim: data,
    motivo: z.string().trim().max(200).optional(),
    contaNaCobertura: z.boolean().default(false),
  })
  .strict();

const pessoa = z
  .object({
    funcionarioId: z.string().uuid(),
    cargo: z.enum(CARGOS).optional(),
    regime: z.enum(REGIMES).default('5x2_40h'),
    folgaFixaDow: z.number().int().min(0).max(6).nullable().default(null),
    ultimoDomingoFolga: data.nullable().default(null),
    equilibrarDomingos: z.boolean().default(true),
    ausencias: z.array(ausencia).max(40).default([]),
  })
  .strict();

export const criarReq = req(
  z
    .object({
      lojaId: z.string().uuid(),
      nome: z.string().trim().min(2).max(80),
      mes: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use o mês como AAAA-MM'),
      inicio: data.optional(),
      modo: z.enum(['sugerida', 'em_branco']).default('sugerida'),
      // A ordem da lista é a ordem de entrada: o primeiro a chegar fica no topo.
      pessoas: z.array(pessoa).min(1).max(80),
    })
    .strict(),
  vazio,
);
export const listarReq = req(
  vazio.default({}),
  vazio,
  z
    .object({
      lojaId: z.string().uuid().optional(),
      status: z.enum(['rascunho', 'agendada', 'ativa', 'encerrada']).optional(),
      q: z.string().max(80).optional(),
    })
    .strict(),
);
export const sugestaoFolgasReq = req(
  vazio.default({}),
  vazio,
  z.object({ lojaId: z.string().uuid() }).strict(),
);
export const idReq = req(vazio.default({}), id);

const celulaBody = z
  .object({
    pessoaId: z.string().uuid(),
    dia: z.number().int().min(1).max(31),
    codigo: z.string().min(1).max(8),
    escopo: z.enum(['pontual', 'semanal']).default('pontual'),
  })
  .strict();
export const celulaReq = req(celulaBody, id);
export const analisarReq = req(
  z
    .object({
      celulas: z
        .array(
          z
            .object({
              pessoaId: z.string().uuid(),
              dia: z.number().int().min(1).max(31),
              codigo: z.string().min(1).max(8),
            })
            .strict(),
        )
        .max(400)
        .optional(),
      // Prévia de uma edição de turno: os horários testados no lugar dos salvos, sem gravar nada.
      codigos: z
        .array(
          z
            .object({
              codigo: z.string().min(1).max(8),
              entrada: minutos,
              saidaAlmoco: minutos,
              volta: minutos,
              saida: minutos,
            })
            .strict(),
        )
        .max(20)
        .optional(),
    })
    .strict(),
  id,
);
export const corrigirReq = req(
  z.object({ pessoaId: z.string().uuid(), dia: z.number().int().min(1).max(31) }).strict(),
  id,
);

export const codigoBody = z
  .object({
    tipo: z.enum(['semana', 'sabado', 'domingo']),
    codigo: z
      .string()
      .trim()
      .regex(/^[A-Z]{0,1}\d{1,2}\*?$/, 'Use códigos como 1, S1 ou D1'),
    entrada: minutos,
    saidaAlmoco: minutos,
    volta: minutos,
    saida: minutos,
    estendido: z.boolean().default(false),
  })
  .strict()
  .refine((c) => c.entrada < c.saidaAlmoco && c.saidaAlmoco <= c.volta && c.volta < c.saida, {
    message: 'Os horários precisam estar em ordem: entrada, saída para o almoço, volta e saída',
  });
export const codigoCriarReq = req(codigoBody, id);
export const codigoAlterarReq = req(
  codigoBody,
  z.object({ id: z.string().uuid(), codigo: z.string().min(1).max(8) }).strict(),
);
export const codigoExcluirReq = req(
  vazio.default({}),
  z.object({ id: z.string().uuid(), codigo: z.string().min(1).max(8) }).strict(),
);
export const diaReq = req(vazio.default({}), z.object({ id: z.string().uuid(), data }).strict());
export const horariosReq = req(
  z
    .object({
      entrada: minutos,
      saidaAlmoco: minutos,
      volta: minutos,
      saida: minutos,
    })
    .strict()
    .refine((c) => c.entrada < c.saidaAlmoco && c.saidaAlmoco <= c.volta && c.volta < c.saida, {
      message: 'Os horários precisam estar em ordem',
    }),
  z
    .object({
      id: z.string().uuid(),
      pessoaId: z.string().uuid(),
      dia: z.coerce.number().int().min(1).max(31),
    })
    .strict(),
);
