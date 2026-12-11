import type { DiaAberto } from '../regras/capacidade.js';
import { requisitos, type Minimos } from '../regras/requisitos.js';
import { intervaloDesconta } from '../regras/intervalo.js';
import { ehDoze36, semanaB } from '../regras/doze36.js';

export type TurnoPessoa = {
  funcao: string;
  dias: number[];
  entrada: number;
  saida: number;
  iniIntervalo: number | null;
  fimIntervalo: number | null;
  // Spec 066: "12x36" = a cobertura vale a pior das duas semanas do ciclo.
  regime?: string | null;
};

// `exigido` só vem quando a exigência muda ao longo do dia (turnos).
export type CelulaHora = {
  hora: number;
  pessoas: number | null;
  ok: boolean | null;
  exigido?: number;
};
export type CoberturaFuncao = { funcao: string; minimo: number; porHora: CelulaHora[] };

// A pessoa cobre a hora h se está no posto durante a parte aberta da hora (loja que abre às 7h30: a hora 7 vai de 7h30 a 8h) e não está em intervalo.
const cobre = (t: TurnoPessoa, dia: number, h: number, d?: DiaAberto) =>
  t.dias.includes(dia) &&
  t.entrada <= Math.max(h, d?.abre ?? h) &&
  t.saida >= Math.min(h + 1, d?.fecha ?? h + 1) &&
  // Spec 045: intervalo de até 2 horas não tira a pessoa da cobertura.
  !(
    intervaloDesconta(t.iniIntervalo, t.fimIntervalo) &&
    t.iniIntervalo! < h + 1 &&
    t.fimIntervalo! > h
  );

// Semana B do ciclo (spec 066): quem é Padrão trabalha igual; quem é 12x36 trabalha nos dias que a semana A não usa.
const cobreNaSemanaB = (t: TurnoPessoa, dia: number, h: number, dAberto?: DiaAberto) =>
  ehDoze36(t.regime)
    ? cobre(
        {
          ...t,
          dias: semanaB(t.dias.map((d) => ({ dia: d, entrada: t.entrada, saida: t.saida }))).map(
            (x) => x.dia,
          ),
        },
        dia,
        h,
        dAberto,
      )
    : cobre(t, dia, h, dAberto);

// Pessoas presentes no pior dia de cada hora, já descontado o intervalo.
export const cobertura = (dias: DiaAberto[], turnos: TurnoPessoa[], minimos: Minimos) => {
  const req = requisitos(minimos);
  if (dias.length === 0) return { horas: [] as number[], funcoes: [] as CoberturaFuncao[] };
  const ini = Math.floor(Math.min(...dias.map((d) => d.abre)));
  const fim = Math.ceil(Math.max(...dias.map((d) => d.fecha)));
  const horas = Array.from({ length: fim - ini }, (_, i) => ini + i);
  const funcoes = [...new Set([...req.funcoes, ...turnos.map((t) => t.funcao)])];

  return {
    horas,
    funcoes: funcoes.map((funcao): CoberturaFuncao => {
      const minimo = req.pico(funcao);
      const doFuncao = turnos.filter((t) => t.funcao === funcao);
      return {
        funcao,
        minimo,
        porHora: horas.map((hora) => {
          const abertos = dias.filter((d) => d.abre < hora + 1 - 1e-9 && d.fecha > hora + 1e-9);
          if (abertos.length === 0) return { hora, pessoas: null, ok: null };
          const pessoas = Math.min(
            ...abertos.map((d) =>
              Math.min(
                doFuncao.filter((t) => cobre(t, d.dia, hora, d)).length,
                doFuncao.filter((t) => cobreNaSemanaB(t, d.dia, hora, d)).length,
              ),
            ),
          );
          if (req.uniforme) return { hora, pessoas, ok: pessoas >= minimo };
          const exigido = Math.max(...abertos.map((d) => req.emHora(funcao, d.dia, hora)));
          return { hora, pessoas, ok: pessoas >= exigido, exigido };
        }),
      };
    }),
  };
};
