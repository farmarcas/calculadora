import { z } from 'zod';
import { horariosEntrada } from '../cadastros/cadastros.schemas.js';
import { FUNCOES_NO_CALCULO } from '../cadastros/funcoes.js';

const vazio = z.object({}).strict();
const id = z.object({ id: z.string().uuid() }).strict();
const req = <B extends z.ZodType, P extends z.ZodType, Q extends z.ZodType = typeof vazio>(
  body: B,
  params: P,
  query?: Q,
) => z.object({ body, params, query: (query ?? vazio.default({})) as unknown as Q });

// Horas em decimal, com minutos inteiros (spec 047): 15,4 é 15h24. Quartos de hora continuam valendo; fração de minuto não.
const hora = z
  .number()
  .min(0)
  .max(24)
  .refine((h) => Math.abs(h * 60 - Math.round(h * 60)) < 1e-6, {
    message: 'Use horários com minutos inteiros',
  });

export const turnoSchema = z
  .object({
    matricula: z.string().min(1).max(30),
    dia: z.number().int().min(0).max(6),
    entrada: hora,
    saida: hora,
    iniIntervalo: hora.nullable(),
    fimIntervalo: hora.nullable(),
    // O horário de antes de o turno ser esticado até o limite da regra (spec 046).
    antes: z.object({ entrada: hora, saida: hora }).strict().optional(),
  })
  .strict();

export const REGRAS = ['atual', 'r42', 'r40'] as const;
export const FUNCOES_ESCALA = FUNCOES_NO_CALCULO;

// Vaga simulada: a matrícula (VAGA-n) só vem de volta para vagas que já existem.
// Turno de uma vaga nova (a matrícula `VAGA-n` é dada pelo servidor ao criar a vaga).
export const turnoDeVagaSchema = z
  .object({
    dia: z.number().int().min(0).max(6),
    entrada: hora,
    saida: hora,
    iniIntervalo: hora.nullable().optional(),
    fimIntervalo: hora.nullable().optional(),
  })
  .strict();

export const vagaSchema = z
  .object({
    matricula: z
      .string()
      .regex(/^VAGA-\d+$/)
      .optional(),
    funcao: z.enum(FUNCOES_ESCALA),
    cargaH: z.number().int().min(4).max(44),
    // Só vale para vaga nova: os turnos de uma vaga que já existe seguem em `turnos` do pedido.
    turnos: z.array(turnoDeVagaSchema).max(7).optional(),
  })
  .strict();

export const porLojaReq = req(vazio.default({}), id);
export const listarReq = req(
  vazio.default({}),
  id,
  z.object({ descartadas: z.enum(['0', '1']).default('0') }).strict(),
);
export const porIdReq = req(vazio.default({}), id);
// "Salvar como cenário N": grava e dá o nome "Cenário N"; sem isso, grava com o nome que já tem.
// Spec 056: com `nome` o cenário leva o nome que a pessoa deu (1 a 60 caracteres, único na loja) e, opcionalmente, uma observação
// (até 1000) que entra no parecer.
export const gravarReq = req(
  z
    .object({
      comoCenario: z.boolean().optional(),
      nome: z
        .string()
        .trim()
        .min(1, 'Dê um nome ao cenário')
        .max(60, 'O nome pode ter até 60 caracteres')
        .optional(),
      observacao: z
        .string()
        .trim()
        .max(1000, 'A observação pode ter até 1000 caracteres')
        .optional(),
    })
    .strict()
    .default({}),
  id,
);
export const criarReq = req(
  z
    .object({
      nome: z.string().trim().min(2).max(80),
      regra: z.enum(REGRAS).default('r42'),
      // 'escala_atual' | 'vazia' | id de outra simulação da loja (clonar)
      origem: z
        .union([z.enum(['escala_atual', 'vazia']), z.string().uuid()])
        .default('escala_atual'),
      // Já nasce com as contratações que o diagnóstico sugere para a regra escolhida.
      comVagasSugeridas: z.boolean().default(false),
      // Horário simulado já na criação (o do cenário clicado, que pode abrir ou fechar dias); sem ele vale o da loja.
      horarios: horariosEntrada
        .refine((h) => h.dias.some((d) => d.aberta), { message: 'Deixe ao menos um dia aberto' })
        .optional(),
    })
    .strict(),
  id,
);
export const editarReq = req(
  z
    .object({
      nome: z.string().trim().min(2).max(80).optional(),
      regra: z.enum(REGRAS).optional(),
      turnos: z.array(turnoSchema).max(500).optional(),
      vagas: z.array(vagaSchema).max(20).optional(),
      desligados: z.array(z.string().min(1).max(30)).max(100).optional(),
      // Horário simulado (só nesta simulação, nunca no Cadastro); null volta ao horário do Cadastro.
      horarios: horariosEntrada
        .refine((h) => h.dias.some((d) => d.aberta), { message: 'Deixe ao menos um dia aberto' })
        .nullable()
        .optional(),
    })
    .strict()
    .refine((b) => Object.keys(b).length > 0, { message: 'Informe ao menos um campo' }),
  id,
);

// Prévia do custo de uma contratação (não grava nada).
export const efeitoContratacaoReq = req(
  z
    .object({
      funcao: z.enum(FUNCOES_ESCALA),
      cargaH: z.number().int().min(4).max(44),
    })
    .strict(),
  id,
);

export const compararReq = req(
  vazio.default({}),
  id,
  z
    .object({
      ids: z
        .string()
        .transform((v) => v.split(',').filter(Boolean))
        .pipe(
          z
            .array(z.string().uuid())
            .min(2, 'Escolha de 2 a 4 simulações')
            .max(4, 'Escolha de 2 a 4 simulações'),
        ),
    })
    .strict(),
);
