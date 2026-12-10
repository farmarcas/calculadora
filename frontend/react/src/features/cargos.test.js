import { describe, expect, it } from "vitest";
import { FUNCOES, NOME_SINGULAR, ORDEM_FUNCOES, posicaoDaFuncao } from "./cargos.js";
import { montarSemana } from "./simulacao/escala/semana-regras.js";
import { corDaFuncao } from "./simulacao/formato.js";

describe("cargos no cálculo (spec 069)", () => {
  it("são seis, na ordem de sempre, e os três de antes não mudam de posição", () => {
    expect(FUNCOES).toEqual(["Farmacêutico", "Atendimento", "Caixa", "Administrativo", "Apoio", "Outros"]);
    expect(ORDEM_FUNCOES).toBe(FUNCOES);
    expect(posicaoDaFuncao("Caixa")).toBe(2);
    expect(posicaoDaFuncao("Desconhecido")).toBe(6);
  });
  it("todo cargo tem nome no singular e cor própria", () => {
    for (const f of FUNCOES) {
      expect(NOME_SINGULAR[f]).toBeTruthy();
      expect(corDaFuncao(f)).not.toBe("var(--surface-muted)");
    }
  });
  it("a escala da semana ordena os cargos novos depois dos três e só mostra quem tem gente", () => {
    const quadro = [
      { matricula: "1", nome: "Ana", funcao: "Outros", cargaH: 44 },
      { matricula: "2", nome: "Bia", funcao: "Caixa", cargaH: 44 },
      { matricula: "3", nome: "Cris", funcao: "Administrativo", cargaH: 44 },
    ];
    const grupos = montarSemana({ quadro, turnos: [], diasAbertos: [{ dia: 0 }] });
    expect(grupos.map((g) => g.funcao)).toEqual(["Caixa", "Administrativo", "Outros"]);
  });
});
