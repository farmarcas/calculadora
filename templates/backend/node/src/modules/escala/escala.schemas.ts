import { z } from 'zod';
import { descartarFuncoesFora, FUNCOES_NO_CALCULO } from '../cadastros/funcoes.js';
import { premissasQuery } from './premissas.js';

const vazio = z.object({}).strict();
const id = z.object({ id: z.string().uuid() }).strict();
const req = <B extends z.ZodType, P extends z.ZodType>(body: B, params: P) =>
  z.object({ body, params, query: vazio.default({}) });

export const porLojaReq = req(vazio.default({}), id);
// O Diagnóstico aceita premissas opcionais, só para simular (nada é gravado).
export const diagnosticoReq = z.object({
  body: vazio.default({}),
  params: id,
  query: premissasQuery.default({}),
});
const hora = z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d|24:00)$/, 'Horário inválido (use HH:MM)');
const turnoSchema = z
  .object({
    nome: z.string().trim().min(1).max(30),
    inicio: hora,
    fim: hora,
    minimos: z.preprocess(
      descartarFuncoesFora,
      z.partialRecord(z.enum(FUNCOES_NO_CALCULO), z.number().int().min(0).max(10)),
    ),
  })
  .strict();

export const configuracaoBody = z
  .object({
    convencao8h24: z.boolean().optional(),
    minimos: z
      .preprocess(
        descartarFuncoesFora,
        z.partialRecord(z.enum(FUNCOES_NO_CALCULO), z.number().int().min(0).max(10)),
      )
      .optional(),
    // Lista de turnos (a validação contra o horário da loja é no serviço) ou nulo para voltar ao mínimo único.
    turnos: z.array(turnoSchema).max(6).nullable().optional(),
    // Turnos de sábado e domingo (independentes dos dias úteis); nulo volta a valer a lista dos dias úteis.
    turnosFimDeSemana: z.array(turnoSchema).max(6).nullable().optional(),
    // Qual mínimo vale: o dos turnos ou o único do dia (o outro fica guardado).
    modoMinimo: z.enum(['turnos', 'unico']).optional(),
  })
  .strict()
  .refine((b) => Object.keys(b).length > 0, { message: 'Informe ao menos um campo' })
  .refine((b) => (b.minimos?.['Farmacêutico'] ?? 1) >= 1, {
    message: 'Farmacêutico: mínimo de 1 em todo o horário (Lei 13.021/2014)',
  });
export const configuracaoReq = req(configuracaoBody, id);
