import { describe, expect, it } from "vitest";
import { AREA_UTIL, escalaDeImpressao } from "./impressao.js";

describe("escala de impressão (uma página A4 paisagem)", () => {
  it("a área útil é a folha menos 10 mm de margem", () => {
    expect(AREA_UTIL.largura).toBeGreaterThan(1000);
    expect(AREA_UTIL.altura).toBeGreaterThan(700);
  });
  it("grade pequena imprime no tamanho natural, com folga", () => {
    expect(escalaDeImpressao(600, 300)).toBeCloseTo(0.96, 2);
  });
  it("grade larga encolhe pela largura", () => {
    const z = escalaDeImpressao(2000, 500);
    expect(z).toBeLessThan(0.55);
    expect(2000 * z).toBeLessThanOrEqual(AREA_UTIL.largura);
  });
  it("grade comprida encolhe pela altura", () => {
    const z = escalaDeImpressao(1000, 2000);
    expect(2000 * z).toBeLessThanOrEqual(AREA_UTIL.altura);
  });
  it("sempre cabe: o resultado vezes a grade nunca passa da área útil, até o limite mínimo", () => {
    for (const [l, a] of [[1300, 900], [1500, 1400], [1274, 1200], [900, 3000]]) {
      const z = escalaDeImpressao(l, a);
      if (z > 0.3) {
        expect(l * z).toBeLessThanOrEqual(AREA_UTIL.largura);
        expect(a * z).toBeLessThanOrEqual(AREA_UTIL.altura);
      }
    }
  });
  it("sem medida válida usa o valor de antes", () => {
    expect(escalaDeImpressao(0, 0)).toBe(0.72);
    expect(escalaDeImpressao(NaN, 100)).toBe(0.72);
  });
});
