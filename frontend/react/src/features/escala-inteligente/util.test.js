import { describe, expect, it } from "vitest";
import { semanasDoMes, achadosPorCelula, comMenosFolgas, dataBR, diasDoMes, duracao, faixaDaNota, gradePorPessoa, hhmm, minutosDe, nomeDoMes, textoDaCelula, tipoDoCodigo } from "./util.js";

describe("util da Escala Inteligente", () => {
  it("formata horas e durações", () => {
    expect(hhmm(410)).toBe("06:50");
    expect(minutosDe("06:50")).toBe(410);
    expect(minutosDe("x")).toBeNull();
    expect(duracao(540)).toBe("9 h");
    expect(duracao(545)).toBe("9 h 05 min");
  });
  it("formata datas brasileiras e o nome do mês", () => {
    expect(dataBR("2027-07-25")).toBe("25/07/2027");
    expect(nomeDoMes("2027-07")).toBe("Julho 2027");
  });
  it("dias do mês: julho de 2027 começa na quinta e o dia 11 é domingo", () => {
    const d = diasDoMes("2027-07");
    expect(d).toHaveLength(31);
    expect(d[0].dow).toBe(4);
    expect(d[10]).toMatchObject({ dow: 0, tipo: "D" });
  });
  it("tipo do código", () => {
    expect(["1", "S2", "D1"].map(tipoDoCodigo)).toEqual(["semana", "sabado", "domingo"]);
  });
  it("texto da célula por código ou por hora", () => {
    const codigos = [{ codigo: "1", entrada: 410, saidaAlmoco: 760, volta: 820, saida: 910 }];
    expect(textoDaCelula({ codigo: "1" }, codigos, "codigo")).toBe("1");
    expect(textoDaCelula({ codigo: "1" }, codigos, "hora")).toBe("06:50");
    expect(textoDaCelula({ codigo: "F" }, codigos, "hora")).toBe("F");
    expect(textoDaCelula({ codigo: "AUS" }, codigos, "codigo")).toBe("Aus");
    expect(textoDaCelula({ codigo: "1", horarios: { entrada: 420 } }, codigos, "hora")).toBe("07:00");
  });
  it("agrupa achados por célula e por dia", () => {
    const r = achadosPorCelula([
      { tipo: "descanso", pessoaId: "a", dia: 15 },
      { tipo: "falta", dia: 11 },
      { tipo: "domingosDesbalanceados", pessoaId: "b", dias: [4, 11] },
    ]);
    expect(r.celulas["a:15"]).toHaveLength(1);
    expect(r.celulas["b:11"]).toHaveLength(1);
    expect(r.porDia[11]).toHaveLength(1);
  });
  it("grade por pessoa", () => {
    expect(gradePorPessoa([{ pessoaId: "a", dia: 2, codigo: "F" }]).a[2].codigo).toBe("F");
  });
  it("folgas: âmbar com 2 ou mais a menos que o maior", () => {
    expect([...comMenosFolgas({ a: 8, b: 6, c: 7 })]).toEqual(["b"]);
    expect(comMenosFolgas({}).size).toBe(0);
  });
  it("faixa da nota", () => {
    expect(faixaDaNota(95).tom).toBe("ok");
    expect(faixaDaNota(80).tom).toBe("neutro");
    expect(faixaDaNota(60).tom).toBe("aviso");
  });
});

describe("semanas do mês (segunda a domingo)", () => {
  it("julho de 2027 começa numa quinta: a primeira semana é parcial (1 a 4) e as seguintes vão de segunda a domingo", () => {
    const w = semanasDoMes(diasDoMes("2027-07"));
    expect(w.map((x) => [x.inicio, x.fim, x.colunas, x.completa])).toEqual([
      [1, 4, 4, false],
      [5, 11, 7, true],
      [12, 18, 7, true],
      [19, 25, 7, true],
      [26, 31, 6, false],
    ]);
    expect(w.map((x) => x.n)).toEqual([1, 2, 3, 4, 5]);
  });
  it("mês que começa na segunda tem a primeira semana completa", () => {
    const w = semanasDoMes(diasDoMes("2027-02"));
    expect(w[0]).toMatchObject({ inicio: 1, fim: 7, completa: true });
    expect(w).toHaveLength(4);
  });
  it("a soma das colunas é o número de dias do mês", () => {
    expect(semanasDoMes(diasDoMes("2027-08")).reduce((s, x) => s + x.colunas, 0)).toBe(31);
  });
});
