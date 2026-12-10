import { normalizarRegime } from '../regras/doze36.js';
import { FUNCOES_NO_CALCULO } from './funcoes.js';
import { z } from 'zod';
import { normalizarCnpj } from '../ge/cnpj.js';
import { UFS, validarCnpj, validarCpf } from './documentos.js';
import { faturamentoSchema } from './faturamento.js';
import { normalizarHorarios, validarHorarios } from './horarios.js';

const vazio = z.object({}).strict();
const id = z.object({ id: z.string().uuid() }).strict();
const hora = z.string().regex(/^\d{2}:\d{2}$/);
const horario = z.object({ abre: hora, fecha: hora }).strict();

// Aceita o formato novo (sete dias) e o antigo (semana, sábado, domingo); sempre devolve o novo, já validado.
const diaNovo = z
  .object({
    aberta: z.boolean(),
    h24: z.boolean().optional(),
    abre: z.string().max(5).optional(),
    fecha: z.string().max(5).optional(),
  })
  .strict();
const horariosNovo = z.object({ versao: z.literal(2), dias: z.array(diaNovo).length(7) }).strict();
const horariosAntigo = z
  .object({ semana: horario.optional(), sabado: horario.optional(), domingo: horario.optional() })
  .strict();
export const horariosEntrada = z.union([horariosNovo, horariosAntigo]).transform((h, ctx) => {
  const n = normalizarHorarios(h);
  if (!n) {
    ctx.issues.push({ code: 'custom', message: 'Informe o horário de ao menos um dia', input: h });
    return z.NEVER;
  }
  for (const erro of validarHorarios(n))
    ctx.issues.push({ code: 'custom', message: erro, input: h });
  return n;
});

export const SEXOS = ['F', 'M'] as const;
export const REGIMES = ['simples', 'presumido', 'real'] as const;

const horaHHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Horário inválido (use HH:MM)');

export const FUNCOES = FUNCOES_NO_CALCULO;

export const lojaSchema = z
  .object({
    codigo: z.string().trim().min(1).max(30),
    nome: z.string().trim().min(2).max(120),
    // Aceita com ou sem pontuação e guarda só os 14 dígitos.
    cnpj: z
      .string()
      .trim()
      .max(18)
      .refine((v) => v === '' || validarCnpj(v), 'CNPJ inválido')
      .transform((v) => (v === '' ? undefined : normalizarCnpj(v)))
      .optional(),
    cidade: z.string().trim().max(80).optional(),
    uf: z
      .string()
      .trim()
      .toUpperCase()
      .refine((v) => (UFS as readonly string[]).includes(v), 'UF inválida')
      .optional(),
    marca: z.string().trim().max(80).optional(),
    regimeTributario: z.enum(REGIMES).nullable().optional(),
    // Só o dono grava e vê (a rota recusa os demais).
    faturamento: faturamentoSchema.nullable().optional(),
    horarios: horariosEntrada.optional(),
  })
  .strict();
export type LojaBody = z.infer<typeof lojaSchema>;

export const funcionarioSchema = z
  .object({
    matricula: z.string().trim().min(1).max(30),
    nome: z.string().trim().min(2).max(120),
    lojaId: z.string().uuid(),
    cpf: z
      .string()
      .trim()
      .max(14)
      .refine((v) => v === '' || validarCpf(v), 'CPF inválido')
      .optional(),
    cargo: z.string().trim().max(80).optional(),
    funcaoEscala: z.enum(FUNCOES_NO_CALCULO).nullable().optional(),
    cargaSemanalH: z.number().int().min(1).max(60).optional(),
    // Carga mensal digitada (220 h = 44 h); a semanal é derivada (mensal ÷ 5) quando não vem.
    cargaMensalH: z.number().int().min(1).max(260).optional(),
    // Horário atual: o mesmo turno nos dias trabalhados. Entrada e saída vêm juntas (a conferência é no serviço).
    entrada: horaHHMM.nullable().optional(),
    saida: horaHHMM.nullable().optional(),
    // Intervalo dentro do turno: início e fim juntos (a conferência é no serviço).
    iniIntervalo: horaHHMM.nullable().optional(),
    fimIntervalo: horaHHMM.nullable().optional(),
    dias: z.array(z.number().int().min(0).max(6)).max(7).optional(),
    // Spec 066: "12 x 36", "12X36" e "12×36" viram "12x36"; os demais textos ficam como vieram (Padrão).
    regime: z
      .string()
      .trim()
      .max(30)
      .transform((r) => normalizarRegime(r) as string)
      .optional(),
    // Horário fixo: a redistribuição da escala não remaneja esta pessoa.
    horarioFixo: z.boolean().optional(),
    // Dado pessoal: só o dono e o operador gravam e veem (F ou M; null limpa).
    sexo: z.enum(SEXOS).nullable().optional(),
  })
  .strict();
export type FuncionarioBody = z.infer<typeof funcionarioSchema>;

const paginacao = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().positive().max(100).default(20),
    busca: z.string().trim().optional(),
    lojaId: z.string().uuid().optional(),
  })
  .strict();

const req = <B extends z.ZodType, P extends z.ZodType, Q extends z.ZodType>(
  body: B,
  params: P,
  query: Q,
) => z.object({ body, params, query });

export const listarReq = req(vazio.default({}), vazio.default({}), paginacao);
// Lojas: além da busca (nome, código ou CNPJ), filtram por UF e pela situação do cadastro.
export const listarLojasReq = req(
  vazio.default({}),
  vazio.default({}),
  paginacao.extend({
    uf: z.string().trim().length(2).toUpperCase().optional(),
    situacao: z.enum(['completo', 'revisar']).optional(),
  }),
);
// Loja nova (só o operador cria) exige CNPJ válido.
export const criarLojaReq = req(
  lojaSchema.extend({
    cnpj: z.string().trim().max(18).refine(validarCnpj, 'CNPJ inválido').transform(normalizarCnpj),
  }),
  vazio.default({}),
  vazio.default({}),
);
export const editarLojaReq = req(lojaSchema.partial(), id, vazio.default({}));
export const criarFuncReq = req(funcionarioSchema, vazio.default({}), vazio.default({}));
export const editarFuncReq = req(funcionarioSchema.partial(), id, vazio.default({}));
export const porIdReq = req(vazio.default({}), id, vazio.default({}));
export const confirmarReq = req(
  z
    .object({
      mapeamento: z
        .object({
          lojas: z
            .object({
              aba: z.string(),
              colunas: z.record(z.string(), z.number().int().min(0).nullable()),
            })
            .nullable(),
          funcionarios: z
            .object({
              aba: z.string(),
              colunas: z.record(z.string(), z.number().int().min(0).nullable()),
            })
            .nullable(),
        })
        .strict(),
    })
    .strict(),
  id,
  vazio.default({}),
);
export const semDados = req(vazio.default({}), vazio.default({}), vazio.default({}));
