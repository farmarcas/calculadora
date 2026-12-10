import { describe, expect, it } from "vitest";
import { linhasDaLegenda, textoDoTurno } from "./legenda-turnos.js";

const c = (tipo, codigo, entrada, saidaAlmoco, volta, saida) => ({ tipo, codigo, entrada, saidaAlmoco, volta, saida });
const codigos = [
  c("domingo", "D2", 780, 1020, 1080, 1320),
  c("semana", "2", 600, 850, 910, 1100),
  c("semana", "1", 410, 760, 820, 910),
  c("sabado", "S1", 420, 660, 720, 960),
  c("semana", "10", 480, 720, 780, 980),
];

describe("legenda dos turnos para impressão", () => {
  it("mostra os dois períodos de trabalho de cada turno", () => {
    expect(textoDoTurno(codigos[2])).toBe("06:50–12:40 · 13:40–15:10");
  });
  it("agrupa em semana, sábado e domingo, com os códigos em ordem numérica", () => {
    const l = linhasDaLegenda(codigos);
    expect(l.map((g) => g.rotulo)).toEqual(["Semana", "Sábado", "Domingo"]);
    expect(l[0].itens.map((i) => i.codigo)).toEqual(["1", "2", "10"]);
  });
  it("não mostra grupo sem turno", () => {
    expect(linhasDaLegenda([c("semana", "1", 410, 760, 820, 910)]).map((g) => g.rotulo)).toEqual(["Semana"]);
    expect(linhasDaLegenda([])).toEqual([]);
  });
});
