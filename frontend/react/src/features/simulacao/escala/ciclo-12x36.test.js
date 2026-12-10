import { describe, expect, it } from "vitest";
import { avisosDaPessoa } from "./escala-regras.js";

// Spec 066: o servidor manda o ciclo A/B; a tela só lê. Os avisos do 12x36 chegam prontos com regra "doze36".
describe("avisos do 12x36 na escala", () => {
  const avaliacao = {
    erros: [],
    avisos: [
      { tipo: "aviso", regra: "doze36", matricula: "A", texto: "Ana: o 12x36 pede 36 horas de descanso entre os turnos." },
      { tipo: "aviso", regra: "doze36", matricula: "B", texto: "Bia: turno de 13h passa de 12 horas." },
    ],
  };
  it("mostra só os avisos da pessoa escolhida", () => {
    expect(avisosDaPessoa(avaliacao, "A")).toEqual(["Ana: o 12x36 pede 36 horas de descanso entre os turnos."]);
  });
});
