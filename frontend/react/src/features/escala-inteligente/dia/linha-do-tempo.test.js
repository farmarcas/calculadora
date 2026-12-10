import { describe, expect, it } from "vitest";
import { caixa, faixaDeHoras, larguraDaFaixa, marcasDeHora, posicao } from "./linha-do-tempo.js";

describe("linha do tempo", () => {
  it("cobre horas abertas e turnos com uma hora de folga", () => {
    expect(faixaDeHoras({ horas: [8, 9, 20], turnos: [{ entrada: 410, saida: 1300 }, null] })).toEqual({ de: 5, ate: 23 });
  });
  it("não passa de 0 a 24 horas", () => {
    expect(faixaDeHoras({ horas: [0], turnos: [{ entrada: 0, saida: 1440 }] })).toEqual({ de: 0, ate: 24 });
  });
  it("usa 7 a 22 sem dados", () => {
    expect(faixaDeHoras({})).toEqual({ de: 6, ate: 23 });
  });
  it("converte minutos em pixels", () => {
    const f = { de: 6, ate: 10 };
    expect(posicao(420, f, 60)).toBe(60);
    expect(larguraDaFaixa(f, 52)).toBe(208);
    expect(caixa(480, 540, f, 60)).toEqual({ esq: 120, larg: 60 });
    expect(marcasDeHora(f, 52)).toHaveLength(5);
    expect(marcasDeHora(f, 52)[1]).toEqual({ x: 52, texto: "07:00" });
  });
});
