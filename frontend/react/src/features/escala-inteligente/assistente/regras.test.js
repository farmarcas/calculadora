import { describe, expect, it } from "vitest";
import {
  atualizar, contarDomingos, domingosAnteriores, domingosDoMes, erroDaAusencia, folgasPorDia, diasFracos, horaDecimal, mesPadrao, mesesDisponiveis,
  montarCorpo, mover, moverParaOLugarDe, moverUm, pessoaDaEquipe, periodoCurto, regimeValido, remover, trazerDeVolta,
  ultimoDia, validarPasso, vendaCurta, naEscala, foraDaEscala, totalDeAusencias, ausenciaVazia,
} from "./regras.js";

const equipe = [
  { id: "a", nome: "Ana", matricula: "1", cargo: "Atendente", entrada: 8, regime: "5x2_40h" },
  { id: "b", nome: "Bruno", matricula: "2", cargo: "Farmacêutico", entrada: 9.5, regime: "6x1" },
  { id: "c", nome: "Carla", matricula: "3", cargo: "Gerente", entrada: null, regime: "Mensalista" },
];
const base = () => equipe.map((f) => pessoaDaEquipe(f));

describe("meses e datas", () => {
  it("lista o mês atual e os próximos", () => {
    const m = mesesDisponiveis(new Date(2026, 10, 24));
    expect(m[0]).toEqual({ mes: "2026-11", rotulo: "Novembro 2026" });
    expect(m[2].mes).toBe("2027-01");
    expect(m).toHaveLength(6);
  });
  it("sugere o mês que vem", () => expect(mesPadrao(new Date(2026, 11, 5))).toBe("2027-01"));
  it("fim do mês, inclusive fevereiro bissexto", () => {
    expect(ultimoDia("2027-07")).toBe("2027-07-31");
    expect(ultimoDia("2028-02")).toBe("2028-02-29");
  });
});

describe("pessoaDaEquipe", () => {
  it("todo mundo entra com 5x2 42h, mesmo quando o cadastro traz 6x1 ou 5x2 40h", () => {
    expect(pessoaDaEquipe(equipe[0]).regime).toBe("5x2_42h");
    expect(pessoaDaEquipe(equipe[1]).regime).toBe("5x2_42h");
  });
  it("normaliza cargo e regime desconhecidos e começa sem dia fixo de folga", () => {
    const p = pessoaDaEquipe(equipe[2]);
    expect(p.cargo).toBe("Atendente");
    expect(p.regime).toBe("5x2_42h");
    expect(p.folga).toBeNull();
    expect(p.entrada).toBeNull();
  });
  it("entende regime escrito com espaço", () => expect(regimeValido("5x2 42h")).toBe("5x2_42h"));
  it("hora decimal", () => {
    expect(horaDecimal(8.5)).toBe("08:30");
    expect(horaDecimal(null)).toBe("");
  });
});

describe("ordem da equipe", () => {
  it("mover leva a pessoa para a posição", () => expect(mover(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]));
  it("mover ignora posições inválidas", () => {
    const l = ["a", "b"];
    expect(mover(l, 0, 5)).toBe(l);
    expect(mover(l, 1, 1)).toBe(l);
  });
  it("subir e descer por id", () => {
    expect(moverUm(base(), "b", -1).map((p) => p.id)).toEqual(["b", "a", "c"]);
    expect(moverUm(base(), "b", 1).map((p) => p.id)).toEqual(["a", "c", "b"]);
  });
  it("não sobe quem já é o primeiro nem desce o último", () => {
    const p = base();
    expect(moverUm(p, "a", -1)).toBe(p);
    expect(moverUm(p, "c", 1)).toBe(p);
  });
  it("pula quem foi removido ao subir e descer", () => {
    const p = remover(base(), "b");
    expect(moverUm(p, "c", -1).map((x) => x.id)).toEqual(["c", "a", "b"]);
  });
  it("arrastar para o lugar de outra pessoa", () => expect(moverParaOLugarDe(base(), "a", "c").map((p) => p.id)).toEqual(["b", "c", "a"]));
  it("remover e voltar", () => {
    let p = remover(base(), "a");
    expect(naEscala(p).map((x) => x.id)).toEqual(["b", "c"]);
    expect(foraDaEscala(p).map((x) => x.id)).toEqual(["a"]);
    p = trazerDeVolta(p, "a");
    expect(naEscala(p)).toHaveLength(3);
  });
});

describe("folgas", () => {
  it("conta folgas fixas por dia da semana", () => {
    const p = atualizar(atualizar(atualizar(base(), "a", { folga: 2 }), "b", { folga: 3 }), "c", { folga: 2 });
    expect(folgasPorDia(p)).toEqual([0, 0, 2, 1, 0, 0, 0]);
    expect(folgasPorDia(remover(p, "c"))).toEqual([0, 0, 1, 1, 0, 0, 0]);
  });
  it("destaca os 3 dias mais fracos de segunda a sexta", () => {
    expect([...diasFracos([8.9, 14.2, 13.5, 13.9, 14.5, 16.8, 17.1])].sort()).toEqual([1, 2, 3]);
  });
  it("venda curta", () => {
    expect(vendaCurta(14200, 17000)).toBe("14,2");
    expect(vendaCurta(14.25, 17)).toBe("14,3");
    expect(vendaCurta(undefined, 1)).toBe("—");
  });
});

describe("domingos", () => {
  it("lista os domingos do mês", () => expect(domingosDoMes("2027-07")).toEqual(["2027-07-04", "2027-07-11", "2027-07-18", "2027-07-25"]));
  it("os 4 domingos antes do início", () => expect(domingosAnteriores("2027-07-01")).toEqual(["2027-06-06", "2027-06-13", "2027-06-20", "2027-06-27"]));
  it("início num domingo conta a partir do domingo anterior", () => expect(domingosAnteriores("2027-07-04").at(-1)).toBe("2027-06-27"));

  const doze = Array.from({ length: 12 }, (_, i) => pessoaDaEquipe({ id: `p${i}`, nome: `P${i}`, cargo: "Atendente", regime: "5x2_40h" }));
  it("equilibrando, cada domingo tem 1/3 de folga", () => {
    const r = contarDomingos(doze, "2027-07", "2027-07-01", true);
    expect(r.map((d) => d.trabalham)).toEqual([8, 8, 8, 8]);
    expect(r.every((d) => d.total === 12)).toBe(true);
  });
  it("sem equilibrar, todo mundo com a mesma última folga folga junto", () => {
    const todos = doze.map((p) => ({ ...p, ultimoDomingo: "2027-06-13" }));
    const r = contarDomingos(todos, "2027-07", "2027-07-01", false);
    // 13/06 + 21 dias = 04/07 e + 42 = 25/07: ninguém trabalha nesses dois
    expect(r.map((d) => d.trabalham)).toEqual([0, 12, 12, 0]);
    expect(r[0].pct).toBe(0);
  });
  it("quem saiu da escala não conta", () => {
    const r = contarDomingos(remover(doze, "p0"), "2027-07", "2027-07-01", true);
    expect(r[0].total).toBe(11);
  });
  it("sem ninguém não quebra", () => expect(contarDomingos([], "2027-07", "2027-07-01", true)[0]).toMatchObject({ trabalham: 0, total: 0, pct: 0 }));
});

describe("ausências", () => {
  it("valida o período", () => {
    expect(erroDaAusencia({ inicio: "2027-07-10", fim: "2027-07-05" })).toMatch(/antes/);
    expect(erroDaAusencia({ inicio: "", fim: "2027-07-05" })).toMatch(/período/);
    expect(erroDaAusencia({ inicio: "2027-07-10", fim: "2027-07-10" })).toBeNull();
  });
  it("período curto", () => {
    expect(periodoCurto({ inicio: "2027-07-12", fim: "2027-07-14" })).toBe("12/07 a 14/07");
    expect(periodoCurto({ inicio: "2027-07-12", fim: "2027-07-12" })).toBe("12/07");
  });
  it("ausência nova começa no mês, sem contar na cobertura", () => expect(ausenciaVazia("2027-07")).toMatchObject({ tipo: "ferias", inicio: "2027-07-01", contaNaCobertura: false }));
  it("total só das pessoas na escala", () => {
    let p = atualizar(base(), "a", { ausencias: [{}, {}] });
    p = atualizar(p, "b", { ausencias: [{}] });
    expect(totalDeAusencias(p)).toBe(3);
    expect(totalDeAusencias(remover(p, "a"))).toBe(1);
  });
});

describe("validarPasso", () => {
  const e = { nome: "Julho 2027", mes: "2027-07", inicio: "2027-07-01", pessoas: base() };
  it("passo 1", () => {
    expect(validarPasso(1, e)).toBeNull();
    expect(validarPasso(1, { ...e, nome: " a " })).toMatch(/nome/);
    expect(validarPasso(1, { ...e, nome: "x".repeat(81) })).toMatch(/80/);
    expect(validarPasso(1, { ...e, inicio: "2027-08-01" })).toMatch(/dentro do mês/);
    expect(validarPasso(1, { ...e, inicio: "" })).toMatch(/início/);
  });
  it("passo 2 exige alguém marcado", () => {
    expect(validarPasso(2, e)).toBeNull();
    expect(validarPasso(2, { ...e, pessoas: base().map((p) => ({ ...p, dentro: false })) })).toMatch(/pelo menos uma/);
  });
  it("passos 3 e 4 sempre liberam", () => {
    expect(validarPasso(3, e)).toBeNull();
    expect(validarPasso(4, e)).toBeNull();
  });
});

describe("montarCorpo", () => {
  let pessoas = base();
  pessoas = atualizar(pessoas, "b", { ausencias: [{ tipo: "atestado", inicio: "2027-07-12", fim: "2027-07-14", motivo: " consulta ", contaNaCobertura: true }] });
  pessoas = atualizar(pessoas, "b", { regime: "6x1" }); // a pessoa trocou o regime na lista
  pessoas = remover(pessoas, "c");
  pessoas = moverUm(pessoas, "b", -1);
  const corpo = montarCorpo({ lojaId: "L1", nome: " Julho 2027 ", mes: "2027-07", inicio: "2027-07-01", modo: "sugerida", pessoas, equilibrar: true });
  it("mantém a ordem e deixa de fora quem saiu", () => expect(corpo.pessoas.map((p) => p.funcionarioId)).toEqual(["b", "a"]));
  it("campos de cabeçalho", () => expect(corpo).toMatchObject({ lojaId: "L1", nome: "Julho 2027", mes: "2027-07", inicio: "2027-07-01", modo: "sugerida" }));
  it("cargo e regime por pessoa; sem dia fixo de folga por padrão", () => expect(corpo.pessoas[0]).toMatchObject({ cargo: "Farmacêutico", regime: "6x1", folgaFixaDow: null, equilibrarDomingos: true }));
  it("dia fixo escolhido vai para a API (a exceção)", () => {
    const c = montarCorpo({ lojaId: "L1", nome: "x1", mes: "2027-07", inicio: "2027-07-01", modo: "sugerida", pessoas: atualizar(base(), "a", { folga: 3 }), equilibrar: true });
    expect(c.pessoas[0].folgaFixaDow).toBe(3);
  });
  it("ausência vira o formato da API", () => expect(corpo.pessoas[0].ausencias).toEqual([{ tipo: "atestado", inicio: "2027-07-12", fim: "2027-07-14", motivo: "consulta", contaNaCobertura: true }]));
  it("último domingo de folga é uma data dos domingos anteriores", () => {
    for (const p of corpo.pessoas) expect(domingosAnteriores("2027-07-01")).toContain(p.ultimoDomingoFolga);
  });
  it("sem equilibrar usa a data escolhida", () => {
    const c = montarCorpo({ lojaId: "L1", nome: "x1", mes: "2027-07", inicio: "2027-07-01", modo: "em_branco", pessoas: atualizar(base(), "a", { ultimoDomingo: "2027-06-13" }), equilibrar: false });
    expect(c.pessoas[0].ultimoDomingoFolga).toBe("2027-06-13");
    expect(c.modo).toBe("em_branco");
  });
});

describe("sem dia fixo de folga", () => {
  it("não conta no gráfico e vai como nulo para o servidor", () => {
    const pessoas = [
      { id: "a", dentro: true, fora: false, folga: null },
      { id: "b", dentro: true, fora: false, folga: 2 },
    ];
    expect(folgasPorDia(pessoas)).toEqual([0, 0, 1, 0, 0, 0, 0]);
  });
});
