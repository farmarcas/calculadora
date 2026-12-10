import { describe, expect, it } from "vitest";
import { filtrarEscalas, gerarCsv, nomeDaLoja, nomeDoArquivoCsv, podeDesagendar, textoDeContagem, ultimaAlteracao } from "./regras.js";

const itens = [
  { id: "1", nome: "Julho 2027", lojaId: "L", lojaNome: "Loja Centro", inicio: "2027-07-01", fim: "2027-07-31", status: "rascunho", atualizadoEm: "2027-06-10T13:42:00" },
  { id: "2", nome: "Dezembro 2026", lojaId: "L", lojaNome: "Loja Centro", inicio: "2026-12-01", fim: "2026-12-31", status: "agendada", atualizadoEm: "2026-11-23T20:08:00" },
  { id: "3", nome: 'Cópia de "Natal"', lojaId: "L", lojaNome: "Loja Centro", inicio: "2026-11-01", fim: "2026-11-30", status: "ativa", atualizadoEm: "2026-11-03T09:00:00" },
];

describe("filtrarEscalas", () => {
  it("sem filtro devolve tudo", () => expect(filtrarEscalas(itens)).toHaveLength(3));
  it("filtra por status", () => expect(filtrarEscalas(itens, { status: "agendada" }).map((e) => e.id)).toEqual(["2"]));
  it("busca sem diferenciar maiúscula nem acento", () => expect(filtrarEscalas(itens, { q: "copia" }).map((e) => e.id)).toEqual(["3"]));
  it("combina busca e status", () => expect(filtrarEscalas(itens, { q: "2026", status: "ativa" })).toHaveLength(0));
});

describe("ultimaAlteracao", () => {
  const agora = new Date("2026-11-24T12:00:00");
  it("hoje e ontem", () => {
    expect(ultimaAlteracao("2026-11-24T10:42:00", agora)).toBe("Hoje, 10:42");
    expect(ultimaAlteracao("2026-11-23T17:08:00", agora)).toBe("Ontem, 17:08");
  });
  it("data mais antiga", () => expect(ultimaAlteracao("2026-11-03T09:00:00", agora)).toBe("03/11/2026"));
  it("sem data", () => expect(ultimaAlteracao(null, agora)).toBe("—"));
});

describe("podeDesagendar", () => {
  it("só agendada e só quem escreve", () => {
    expect(podeDesagendar(itens[1], true)).toBe(true);
    expect(podeDesagendar(itens[1], false)).toBe(false);
    expect(podeDesagendar(itens[0], true)).toBe(false);
  });
});

describe("gerarCsv", () => {
  const csv = gerarCsv(itens, [], new Date("2026-11-24T12:00:00"));
  const linhas = csv.split("\r\n");
  it("tem cabeçalho e uma linha por escala", () => {
    expect(linhas).toHaveLength(4);
    expect(linhas[0]).toBe('"Nome da escala";"Loja";"Início";"Fim";"Status";"Última alteração"');
  });
  it("usa data brasileira e rótulo do status", () => expect(linhas[2]).toContain('"01/12/2026";"31/12/2026";"Agendada"'));
  it("duplica aspas dentro do texto", () => expect(linhas[3]).toContain('"Cópia de ""Natal"""'));
});

describe("pequenos textos", () => {
  it("loja pelo nome ou pela lista", () => {
    expect(nomeDaLoja(itens[0])).toBe("Loja Centro");
    expect(nomeDaLoja({ lojaId: "x" }, [{ id: "x", nome: "Filial" }])).toBe("Filial");
  });
  it("contagem no singular e no plural", () => {
    expect(textoDeContagem(1, 1)).toBe("Mostrando 1 de 1 escala");
    expect(textoDeContagem(2, 5)).toBe("Mostrando 2 de 5 escalas");
  });
  it("nome do arquivo", () => expect(nomeDoArquivoCsv(new Date(2026, 10, 4))).toBe("escalas-2026-11-04.csv"));
});
