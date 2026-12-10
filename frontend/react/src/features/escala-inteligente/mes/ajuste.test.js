import { describe, expect, it } from "vitest";
import { diasDoMes } from "../util.js";
import { celulasCandidatas, descansoDaTroca, melhorCorrecao, notaDoDiaDoCargo, opcoesDoDia, textoDaCorrecao, textoDaPrevia } from "./ajuste.js";

const codigos = [
  { tipo: "semana", codigo: "1" }, { tipo: "semana", codigo: "10" }, { tipo: "semana", codigo: "2" },
  { tipo: "sabado", codigo: "S1" }, { tipo: "domingo", codigo: "D1" },
];
const dias = diasDoMes("2027-07");

describe("opções de turno por tipo de dia", () => {
  it("semana: folga e turnos de semana em ordem numérica", () => {
    expect(opcoesDoDia(codigos, dias[14])).toEqual(["F", "1", "2", "10"]); // dia 15, quinta... semana
  });
  it("sábado e domingo usam os seus códigos", () => {
    expect(opcoesDoDia(codigos, dias[2])).toEqual(["F", "S1"]); // dia 3 é sábado
    expect(opcoesDoDia(codigos, dias[10])).toEqual(["F", "D1"]); // dia 11 é domingo
  });
});

describe("células candidatas da prévia", () => {
  const grade = { p: { 1: { codigo: "1" }, 8: { codigo: "AUS" }, 15: { codigo: "1" } } };
  it("pontual atinge só o dia", () => {
    expect(celulasCandidatas({ pessoaId: "p", dia: 15, codigo: "F", escopo: "pontual", dias, grade })).toEqual([{ pessoaId: "p", dia: 15, codigo: "F" }]);
  });
  it("semanal atinge os mesmos dias da semana e pula ausência", () => {
    const r = celulasCandidatas({ pessoaId: "p", dia: 15, codigo: "F", escopo: "semanal", dias, grade });
    expect(r.map((c) => c.dia)).toEqual([1, 15, 22, 29]); // quintas de julho de 2027; o dia 8 é ausência
  });
  it("dia fora do mês não gera célula", () => {
    expect(celulasCandidatas({ pessoaId: "p", dia: 40, codigo: "F", escopo: "pontual", dias, grade })).toEqual([]);
  });
});

describe("prévia e descanso", () => {
  it("texto de quando sobe, cai, continua ou nada mudou", () => {
    expect(textoDaPrevia({ dia: 15, antes: 62, depois: 89, escopo: "pontual", igual: false, diaDaSemana: "quinta" })).toEqual({ tom: "ok", texto: "Com essa troca o dia 15 sobe de 62% para 89%." });
    expect(textoDaPrevia({ dia: 15, antes: 89, depois: 62, escopo: "pontual", igual: false, diaDaSemana: "quinta" }).tom).toBe("aviso");
    expect(textoDaPrevia({ dia: 15, antes: 80, depois: 80, escopo: "semanal", igual: false, diaDaSemana: "quinta" }).texto).toBe("Com essa troca o dia 15 continua em 80%. Vale para todas as quintas do mês.");
    expect(textoDaPrevia({ dia: 15, antes: 80, depois: 80, escopo: "pontual", igual: true, comErro: true, diaDaSemana: "quinta" }).texto).toContain("problema de descanso");
    expect(textoDaPrevia({ dia: 15, antes: 80, depois: 80, escopo: "pontual", igual: true, comErro: false, diaDaSemana: "quinta" }).texto).toContain("Escolha outro turno");
  });
  it("acha o descanso curto do dia trocado ou do dia seguinte, só da pessoa", () => {
    const achados = [
      { tipo: "descanso", pessoaId: "a", dia: 16, detalhe: "x" },
      { tipo: "descanso", pessoaId: "b", dia: 15 },
      { tipo: "falta", dia: 15 },
    ];
    expect(descansoDaTroca(achados, "a", 15).dia).toBe(16);
    expect(descansoDaTroca(achados, "a", 15 + 5)).toBeNull();
    expect(descansoDaTroca(achados, "c", 15)).toBeNull();
  });
  it("nota do dia: do cargo, ou da loja quando o cargo não veio", () => {
    const an = { geral: { notasDia: [70, 71] }, porCargo: { Líder: { notasDia: [90, 91] } } };
    expect(notaDoDiaDoCargo(an, "Líder", 2)).toBe(91);
    expect(notaDoDiaDoCargo(an, "Atendente", 2)).toBe(71);
  });
});

describe("corrigir em um clique", () => {
  it("escolhe a melhor nota entre os turnos sem descanso curto, ignorando folga", () => {
    const r = melhorCorrecao(
      [
        { codigo: "F", notaDoDia: 99, temDescanso: false },
        { codigo: "1", notaDoDia: 90, temDescanso: true },
        { codigo: "2", notaDoDia: 80, temDescanso: false },
        { codigo: "3", notaDoDia: 85, temDescanso: false },
      ],
      "1",
      62,
    );
    expect(r).toEqual({ codigo: "3", notaAntes: 62, notaDepois: 85 });
    expect(textoDaCorrecao(r)).toBe("usar o turno 3. A nota do dia vai de 62% para 85%.");
  });
  it("no empate fica o turno mais parecido com o atual", () => {
    const r = melhorCorrecao([{ codigo: "4", notaDoDia: 80 }, { codigo: "2", notaDoDia: 80 }], "1", 50);
    expect(r.codigo).toBe("2");
  });
  it("sem opção que resolva devolve nulo", () => {
    expect(melhorCorrecao([{ codigo: "1", notaDoDia: 90, temDescanso: true }], "1", 50)).toBeNull();
  });
});
