import { describe, expect, it } from "vitest";
import { ehTrabalho } from "../util.js";
import { descricaoDoDia, diaParaAVisao, faixaDeHorario, horarioDaCelula, plural, resumoDaPessoa, rotuloDoTurno } from "./formato.js";
import { linhasDoBloqueio, ehBloqueioDePublicacao, tituloDoBloqueio } from "./publicar.js";
import { proximaPosicao } from "./teclado.js";

describe("formatos", () => {
  it("descreve o dia em português", () => {
    expect(descricaoDoDia("2027-07", 15)).toBe("quinta, 15 de julho");
    expect(descricaoDoDia("2027-12", 4)).toBe("sábado, 4 de dezembro");
  });
  it("rótulos e horários", () => {
    expect([rotuloDoTurno("F"), rotuloDoTurno("AUS"), rotuloDoTurno("3"), rotuloDoTurno("")]).toEqual(["Folga", "Ausência", "Turno 3", "Sem turno"]);
    expect(faixaDeHorario({ entrada: 410, saida: 910 })).toBe("06:50–15:10");
    const codigos = [{ codigo: "1", entrada: 410, saidaAlmoco: 760, volta: 820, saida: 910 }];
    expect(horarioDaCelula({ codigo: "1" }, codigos)).toBe("06:50–15:10");
    expect(horarioDaCelula({ codigo: "F" }, codigos)).toBe("Dia de descanso");
    expect(horarioDaCelula({ codigo: "1", horarios: { entrada: 420, saida: 930 } }, codigos)).toBe("07:00–15:30");
  });
  it("plural", () => {
    expect(plural(1, "folga", "folgas")).toBe("1 folga");
    expect(plural(2, "folga", "folgas")).toBe("2 folgas");
  });
  it("dia da visão do dia: hoje se estiver no mês, senão o dia 1", () => {
    expect(diaParaAVisao("2027-07", "2027-07-20")).toBe("2027-07-20");
    expect(diaParaAVisao("2027-07", "2027-08-02")).toBe("2027-07-01");
  });
  it("resumo da pessoa no celular", () => {
    const dias = [{ n: 1 }, { n: 2 }, { n: 3 }];
    const celulas = { 1: { codigo: "1" }, 2: { codigo: "F" }, 3: { codigo: "AUS" } };
    expect(resumoDaPessoa(dias, celulas, [{ codigo: "1" }], ehTrabalho)).toBe("1 dia de trabalho · 1 folga · 1 ausência");
  });
});

describe("bloqueio de publicação", () => {
  it("reconhece o 422 e monta uma linha por erro", () => {
    expect(ehBloqueioDePublicacao({ code: "ESCALA_COM_ERROS" })).toBe(true);
    expect(ehBloqueioDePublicacao({ code: "OUTRO" })).toBe(false);
    const linhas = linhasDoBloqueio(
      [{ tipo: "descanso", pessoaId: "a", dia: 14, detalhe: "Descanso de 9 h entre os dois dias. O mínimo é 11 h." }, { tipo: "farmaceutico", dia: 3, detalhe: "Sem farmacêutico às 21:00." }, { tipo: "intervalo" }],
      [{ id: "a", nome: "Ana Souza" }],
      "2027-07",
    );
    expect(linhas[0]).toBe("Ana Souza, quarta, 14 de julho: Descanso de 9 h entre os dois dias. O mínimo é 11 h.");
    expect(linhas[1]).toBe("sábado, 3 de julho: Sem farmacêutico às 21:00.");
    expect(linhas[2]).toBe("Intervalo fora do permitido");
    expect(linhasDoBloqueio(undefined, [], "2027-07")).toEqual([]);
    expect(tituloDoBloqueio(1)).toBe("Não dá para publicar: 1 erro precisa de correção.");
    expect(tituloDoBloqueio(3)).toBe("Não dá para publicar: 3 erros precisam de correção.");
  });
});

describe("teclado da grade", () => {
  it("setas andam uma célula e param nas bordas", () => {
    expect(proximaPosicao({ linha: 0, coluna: 0 }, "ArrowRight", 3, 31)).toEqual({ linha: 0, coluna: 1 });
    expect(proximaPosicao({ linha: 0, coluna: 0 }, "ArrowLeft", 3, 31)).toEqual({ linha: 0, coluna: 0 });
    expect(proximaPosicao({ linha: 2, coluna: 5 }, "ArrowDown", 3, 31)).toEqual({ linha: 2, coluna: 5 });
    expect(proximaPosicao({ linha: 1, coluna: 5 }, "ArrowUp", 3, 31)).toEqual({ linha: 0, coluna: 5 });
  });
  it("Home, End e Ctrl+Home/End", () => {
    expect(proximaPosicao({ linha: 1, coluna: 5 }, "Home", 3, 31)).toEqual({ linha: 1, coluna: 0 });
    expect(proximaPosicao({ linha: 1, coluna: 5 }, "End", 3, 31)).toEqual({ linha: 1, coluna: 30 });
    expect(proximaPosicao({ linha: 1, coluna: 5 }, "End", 3, 31, true)).toEqual({ linha: 2, coluna: 30 });
  });
  it("outras teclas não movem", () => {
    expect(proximaPosicao({ linha: 0, coluna: 0 }, "a", 3, 31)).toBeNull();
  });
});
