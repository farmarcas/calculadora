import { describe, expect, it } from "vitest";
import { ALTURA, MARGEM, montarGrafico, presencaPorHora, presenteNaHora, rotuloDoGrafico } from "./grafico-dia.js";

const T = { entrada: 410, saidaAlmoco: 760, volta: 820, saida: 910 };

describe("grafico do dia", () => {
  it("conta presença às XX:30 e fora do intervalo", () => {
    expect(presenteNaHora(T, 6)).toBe(false); // 06:30 é antes da entrada das 06:50
    expect(presenteNaHora(T, 7)).toBe(true);
    expect(presenteNaHora(T, 13)).toBe(false); // 13:30 está no intervalo
    expect(presenteNaHora(null, 9)).toBe(false);
  });
  it("presença por hora", () => {
    expect(presencaPorHora([T, null, { entrada: 600, saidaAlmoco: 720, volta: 780, saida: 1080 }], [7, 12, 13, 14, 17, 18])).toEqual([1, 1, 1, 2, 1, 0]);
  });
  it("monta barras, linha e eixos", () => {
    const g = montarGrafico({ horas: [8, 9, 10], venda: [5, 10, 7.5], presentes: [1, 3, 2] });
    expect(g.barras).toHaveLength(3);
    expect(g.pontos).toHaveLength(3);
    expect(g.maxPessoas).toBe(4);
    expect(g.maxVenda).toBe(10);
    expect(g.grade).toHaveLength(5);
    expect(g.grade[0]).toMatchObject({ esq: "4", dir: "10" });
    expect(g.grade[4]).toMatchObject({ esq: "0", dir: "0" });
    expect(g.barras[1].h).toBeGreaterThan(g.barras[0].h);
    expect(g.barras[0].y + g.barras[0].h).toBeCloseTo(ALTURA - MARGEM.base);
    expect(g.linha.split(" ")).toHaveLength(3);
    expect(g.barras[0].rotuloHora).toBe("08h");
  });
  it("a linha chega ao topo no maior valor", () => {
    const g = montarGrafico({ horas: [8, 9], venda: [2, 10], presentes: [0, 0] });
    expect(g.pontos[1].y).toBe(MARGEM.topo);
  });
  it("com o original, a escala cobre as barras tracejadas", () => {
    const g = montarGrafico({ horas: [8], venda: [1], presentes: [1], originais: [9], comparar: true });
    expect(g.maxPessoas).toBe(12);
    expect(g.barras[0].mostrarOriginal).toBe(true);
    expect(montarGrafico({ horas: [8], venda: [1], presentes: [1], originais: [9] }).barras[0].mostrarOriginal).toBe(false);
  });
  it("não quebra sem horas nem sem vendas", () => {
    const g = montarGrafico({ horas: [], venda: [], presentes: [] });
    expect(g.barras).toEqual([]);
    expect(g.maxVenda).toBeGreaterThan(0);
  });
  it("descreve o gráfico para leitor de tela", () => {
    expect(rotuloDoGrafico({ horas: [8, 9], presentes: [1, 2], nota: 90, dataTexto: "15/07/2027" })).toBe(
      "Venda e presença por hora em 15/07/2027. Nota do dia 90%. Pessoas presentes por hora: 8 horas, 1; 9 horas, 2.",
    );
  });
});
