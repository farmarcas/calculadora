import { describe, expect, it } from "vitest";
import { ABA_TODOS, abaInicial, inicioDeGrupo, analiseDosCargos, cargosNaGrade, cartoesDeQualidade, celulaEmDestaque, contagemPorCargo, destaqueDoTipo, diasComDestaque, ehAjustada, faixaDoDia, folgasDasPessoas, marcaDaCelula, pessoasDaGrade, rotuloDaCelula, totaisDeQualidade, totaisDoDia } from "./qualidade.js";

const analise = {
  geral: { nota: 80, notasDia: [80, 60], achados: [{ tipo: "descanso", gravidade: "erro", pessoaId: "a", dia: 2 }, { tipo: "falta", gravidade: "aviso", dia: 2 }] },
  porCargo: {
    Atendente: { nota: 90, notasDia: [100, 80], achados: [{ tipo: "falta", gravidade: "aviso", dia: 2 }], pessoas: 3 },
    Líder: { nota: 60, notasDia: [60, 40], achados: [{ tipo: "descanso", gravidade: "erro", pessoaId: "a", dia: 2 }], pessoas: 1 },
    Farmacêutico: { nota: 100, notasDia: [100, 100], achados: [], pessoas: 1 },
  },
};

describe("cargos na grade", () => {
  it("o cargo da aba sempre aparece; os marcados entram na ordem dos cargos", () => {
    expect(cargosNaGrade("Líder", { Atendente: true })).toEqual(["Atendente", "Líder"]);
    expect(cargosNaGrade("Atendente", { Atendente: false })).toEqual(["Atendente"]);
  });
  it("conta pessoas por cargo e escolhe a primeira aba com gente", () => {
    const c = contagemPorCargo([{ cargo: "Líder" }, { cargo: "Líder" }]);
    expect(c).toEqual({ Líder: 2 });
    expect(abaInicial(c)).toBe("Líder");
  });
  it("com mais de um cargo a primeira aba é Todos, que mostra todos os cargos", () => {
    expect(abaInicial({ Atendente: 7, Líder: 3 })).toBe(ABA_TODOS);
    expect(cargosNaGrade(ABA_TODOS)).toEqual(["Atendente", "Farmacêutico", "Líder"]);
  });
  it("ordena as pessoas por cargo e depois pela ordem da equipe", () => {
    const ps = [{ id: "1", cargo: "Líder" }, { id: "2", cargo: "Atendente" }, { id: "3", cargo: "Atendente" }];
    expect(pessoasDaGrade(ps, ["Atendente", "Líder"]).map((p) => p.id)).toEqual(["2", "3", "1"]);
    expect(pessoasDaGrade(ps, ["Líder"]).map((p) => p.id)).toEqual(["1"]);
  });
});

describe("faixa de separação por cargo", () => {
  const ps = [{ cargo: "Atendente" }, { cargo: "Atendente" }, { cargo: "Farmacêutico" }, { cargo: "Líder" }, { cargo: "Líder" }];
  it("só a primeira pessoa de cada cargo abre uma faixa, com o total do cargo", () => {
    expect(ps.map((_, i) => inicioDeGrupo(ps, i))).toEqual([
      { cargo: "Atendente", total: 2 },
      null,
      { cargo: "Farmacêutico", total: 1 },
      { cargo: "Líder", total: 2 },
      null,
    ]);
  });
  it("lista vazia ou posição inexistente não gera faixa", () => {
    expect(inicioDeGrupo([], 0)).toBeNull();
  });
});

describe("recorte da análise", () => {
  it("um cargo usa a análise do cargo", () => {
    expect(analiseDosCargos(analise, ["Atendente"]).nota).toBe(90);
  });
  it("todos os cargos usam a análise da loja", () => {
    expect(analiseDosCargos(analise, ["Atendente", "Farmacêutico", "Líder"]).nota).toBe(80);
  });
  it("vários cargos: média ponderada pelas pessoas e achados juntos", () => {
    const r = analiseDosCargos(analise, ["Atendente", "Líder"]);
    expect(r.nota).toBe(83); // (90*3 + 60*1) / 4 = 82,5
    expect(r.notasDia).toEqual([90, 70]);
    expect(r.achados).toHaveLength(2);
  });
  it("sem cargo com gente não quebra", () => {
    expect(analiseDosCargos({ porCargo: {} }, ["Atendente"]).achados).toEqual([]);
  });
});

describe("cartões e destaques", () => {
  const achados = [
    { tipo: "descanso", gravidade: "erro", pessoaId: "a", dia: 15 },
    { tipo: "falta", gravidade: "aviso", dia: 11 },
    { tipo: "domingosDesbalanceados", gravidade: "aviso", pessoaId: "b", dias: [4, 11] },
    { tipo: "horarioRepetido", gravidade: "aviso", pessoaId: "b", dia: 10, contaNaNota: true },
    { tipo: "horarioRepetido", gravidade: "aviso", pessoaId: "b", dia: 11, contaNaNota: false },
  ];
  it("traz os 9 cartões, 3 de erro e 6 de aviso, com a contagem", () => {
    const c = cartoesDeQualidade(achados);
    expect(c).toHaveLength(9);
    expect(c.find((x) => x.tipo === "domingoFeminino")).toMatchObject({ gravidade: "aviso", n: 0 });
    expect(c.filter((x) => x.gravidade === "erro")).toHaveLength(3);
    expect(c.find((x) => x.tipo === "descanso").n).toBe(1);
    expect(c.find((x) => x.tipo === "farmaceutico").n).toBe(0);
    expect(c.find((x) => x.tipo === "horarioRepetido").n).toBe(1);
  });
  it("respeita a gravidade que o servidor mandar", () => {
    const c = cartoesDeQualidade([{ tipo: "farmaceutico", gravidade: "aviso", dia: 3 }]);
    expect(c.find((x) => x.tipo === "farmaceutico").gravidade).toBe("aviso");
  });
  it("soma erros e avisos", () => {
    expect(totaisDeQualidade(achados)).toEqual({ erros: 1, avisos: 3 });
  });
  it("destaca só as células do tipo; achado de dia inteiro destaca a coluna", () => {
    const d = destaqueDoTipo(achados, "domingosDesbalanceados");
    expect(celulaEmDestaque(d, "b", 4)).toBe(true);
    expect(celulaEmDestaque(d, "a", 4)).toBe(false);
    const f = destaqueDoTipo(achados, "falta");
    expect(celulaEmDestaque(f, "qualquer", 11)).toBe(true);
    expect(celulaEmDestaque(f, "qualquer", 12)).toBe(false);
    expect([...diasComDestaque(d)].sort()).toEqual([11, 4].sort());
  });
});

describe("célula", () => {
  it("marca erro antes de aviso", () => {
    expect(marcaDaCelula([{ gravidade: "aviso" }, { gravidade: "erro" }])).toBe("erro");
    expect(marcaDaCelula([{ gravidade: "aviso" }])).toBe("aviso");
    expect(marcaDaCelula([])).toBeNull();
  });
  it("só pontual e semanal contam como ajuste", () => {
    expect(ehAjustada({ origem: "pontual" })).toBe(true);
    expect(ehAjustada({ origem: "semanal" })).toBe(true);
    expect(ehAjustada({ origem: "gerada" })).toBe(false);
    expect(ehAjustada(undefined)).toBe(false);
  });
  it("rótulo para leitor de tela", () => {
    const r = rotuloDaCelula({ pessoa: { nome: "Ana Souza" }, dia: { n: 14, dow: 3 }, celula: { codigo: "3", origem: "gerada" }, achados: [{ tipo: "descanso", gravidade: "erro" }] });
    expect(r).toBe("Ana Souza, quarta 14, turno 3, erro de descanso entre turnos");
    expect(rotuloDaCelula({ pessoa: { nome: "Ana" }, dia: { n: 4, dow: 0 }, celula: { codigo: "F", origem: "pontual" } })).toBe("Ana, domingo 4, folga, ajustado por você");
    expect(rotuloDaCelula({ pessoa: { nome: "Ana" }, dia: { n: 5, dow: 1 }, celula: { codigo: "AUS" } })).toContain("ausência");
  });
  it("faixa da nota do dia", () => {
    expect([50, 69, 70, 89, 90].map(faixaDoDia)).toEqual(["baixa", "baixa", "media", "media", "boa"]);
  });
  it("totais do dia e folgas só de quem está na grade", () => {
    const pessoas = [{ id: "a" }, { id: "b" }, { id: "c" }];
    const grade = { a: { 1: { codigo: "1" } }, b: { 1: { codigo: "F" } }, c: { 1: { codigo: "AUS" } } };
    expect(totaisDoDia(pessoas, grade, [{ codigo: "1" }], 1)).toEqual({ trabalhando: 1, folgas: 2 });
    expect(folgasDasPessoas([{ id: "a" }, { id: "z" }], { a: 5, b: 9 })).toEqual({ a: 5, z: 0 });
  });
});
