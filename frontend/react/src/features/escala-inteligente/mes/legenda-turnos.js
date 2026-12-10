// Legenda dos códigos de turno para a folha impressa: sem ela, "1", "S2" ou "D1" não dizem nada a quem lê o papel.
import { hhmm } from "../util.js";

const GRUPOS = [
  ["semana", "Semana"],
  ["sabado", "Sábado"],
  ["domingo", "Domingo"],
];

const numero = (codigo) => Number(/(\d+)/.exec(codigo)?.[1] ?? 0);

// "06:50–12:40 · 13:40–15:10": os dois períodos de trabalho (o espaço entre eles é o intervalo).
export const textoDoTurno = (c) => `${hhmm(c.entrada)}–${hhmm(c.saidaAlmoco)} · ${hhmm(c.volta)}–${hhmm(c.saida)}`;

export const linhasDaLegenda = (codigos) =>
  GRUPOS.map(([tipo, rotulo]) => ({
    rotulo,
    itens: codigos
      .filter((c) => c.tipo === tipo)
      .sort((a, b) => numero(a.codigo) - numero(b.codigo))
      .map((c) => ({ codigo: c.codigo, texto: textoDoTurno(c) })),
  })).filter((g) => g.itens.length > 0);
