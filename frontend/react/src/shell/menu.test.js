import { describe, expect, it } from "vitest";
import { destinoDoItem, folhaAtual, folhas, itemDaFolha, itensDoMenu, telaTemFaixa, telaTemFiltroDeGrupo } from "./menu.js";

const ids = (perfil, flags) => itensDoMenu(perfil, flags).map((i) => i.id);
const LIGADA = { escala_inteligente: true };

describe("menu por perfil", () => {
  it("o operador vê Minhas Lojas, Parâmetros legais, Escala e Grupos, todos diretos (sem submenu)", () => {
    expect(ids("PLATFORM_OPERATOR")).toEqual(["lojas", "parametros", "escala", "grupos"]);
    for (const i of itensDoMenu("PLATFORM_OPERATOR")) expect(i.filhos).toBeUndefined();
  });
  it.each(["TENANT_ADMIN", "SCHEDULE_MANAGER", "SCHEDULE_VIEWER"])("%s vê só Minhas Lojas e Escala, diretos (a Escala Inteligente depende da flag)", (p) => {
    expect(ids(p)).toEqual(["lojas", "escala"]);
  });
  it("Diagnóstico e Simulações não são itens do menu: ficam nas abas da Escala", () => {
    expect(folhas("TENANT_ADMIN").map((f) => f.id)).not.toContain("escala-diagnostico");
    expect(folhas("TENANT_ADMIN").map((f) => f.id)).not.toContain("escala-simulacoes");
  });
});

describe("item atual", () => {
  it("acha o item pela tela e seção", () => {
    expect(folhaAtual("TENANT_ADMIN", "cadastros", "lojas").id).toBe("lojas");
    expect(folhaAtual("PLATFORM_OPERATOR", "cadastros", "parametros").id).toBe("parametros");
    expect(folhaAtual("PLATFORM_OPERATOR", "grupos", null).id).toBe("grupos");
  });
  it("a Escala fica destacada nas duas abas (Diagnóstico e Simulações)", () => {
    expect(folhaAtual("TENANT_ADMIN", "escala", "diagnostico").id).toBe("escala");
    expect(folhaAtual("TENANT_ADMIN", "escala", "grade").id).toBe("escala");
  });
  it("seção que o perfil não vê cai no item da tela; tela que o perfil não vê cai no primeiro item", () => {
    expect(folhaAtual("TENANT_ADMIN", "cadastros", "parametros").id).toBe("lojas");
    expect(folhaAtual("TENANT_ADMIN", "grupos", null).id).toBe("lojas");
  });
  it("o item de primeiro nível é o próprio item", () => {
    const f = folhaAtual("TENANT_ADMIN", "escala", "grade");
    expect(itemDaFolha("TENANT_ADMIN", f).id).toBe("escala");
  });
  it("clicar num item leva a ele mesmo; a Escala abre no Diagnóstico", () => {
    const escala = itensDoMenu("TENANT_ADMIN").find((i) => i.id === "escala");
    expect(destinoDoItem(escala)).toMatchObject({ id: "escala", tela: "escala", secao: "diagnostico" });
  });
  it("as folhas seguem a ordem do menu", () => {
    expect(folhas("PLATFORM_OPERATOR").map((f) => f.id)).toEqual(["lojas", "parametros", "escala", "grupos"]);
  });
});

describe("faixa de contexto", () => {
  it("só nas telas da Escala", () => {
    expect(telaTemFaixa("escala")).toBe(true);
    expect(telaTemFaixa("cadastros")).toBe(false);
    expect(telaTemFaixa("grupos")).toBe(false);
  });
});

describe("filtro de Grupo", () => {
  it("aparece na Escala e em Minhas Lojas, só com o login ligado", () => {
    expect(telaTemFiltroDeGrupo({ tela: "escala", secao: "diagnostico" }, true)).toBe(true);
    expect(telaTemFiltroDeGrupo({ tela: "cadastros", secao: "lojas" }, true)).toBe(true);
    expect(telaTemFiltroDeGrupo({ tela: "cadastros", secao: "lojas" }, false)).toBe(false);
  });
  it("não aparece no que vale para toda a plataforma", () => {
    expect(telaTemFiltroDeGrupo({ tela: "cadastros", secao: "parametros" }, true)).toBe(false);
    expect(telaTemFiltroDeGrupo({ tela: "grupos", secao: null }, true)).toBe(false);
  });
});

describe("Escala Inteligente só com a flag escala_inteligente", () => {
  it.each(["PLATFORM_OPERATOR", "TENANT_ADMIN", "SCHEDULE_MANAGER", "SCHEDULE_VIEWER"])("%s: flag desligada, ausente ou carregando esconde o item do menu", (p) => {
    expect(ids(p)).not.toContain("escalas");
    expect(ids(p, {})).not.toContain("escalas");
    expect(ids(p, { escala_inteligente: false })).not.toContain("escalas");
    expect(folhas(p, { escala_inteligente: false }).map((f) => f.id)).not.toContain("escalas");
  });
  it("só o valor true liga (qualquer outra coisa conta como desligada)", () => {
    expect(ids("TENANT_ADMIN", { escala_inteligente: "true" })).not.toContain("escalas");
    expect(ids("TENANT_ADMIN", { escala_inteligente: 1 })).not.toContain("escalas");
  });
  it("flag ligada mostra o item, depois da Escala", () => {
    expect(ids("TENANT_ADMIN", LIGADA)).toEqual(["lojas", "escala", "escalas"]);
    expect(ids("PLATFORM_OPERATOR", LIGADA)).toEqual(["lojas", "parametros", "escala", "escalas", "grupos"]);
  });
  it("endereço direto (?tela=escalas) com a flag desligada não abre o módulo: cai na primeira tela", () => {
    expect(folhaAtual("TENANT_ADMIN", "escalas", null, {}).tela).not.toBe("escalas");
    expect(folhaAtual("TENANT_ADMIN", "escalas", null, {}).id).toBe("lojas");
    expect(folhaAtual("TENANT_ADMIN", "escalas", null, LIGADA).tela).toBe("escalas");
  });
  it("o item atual do menu também respeita a flag", () => {
    const f = folhaAtual("TENANT_ADMIN", "escalas", null, LIGADA);
    expect(itemDaFolha("TENANT_ADMIN", f, LIGADA)?.id).toBe("escalas");
    expect(itemDaFolha("TENANT_ADMIN", f, {})).toBeUndefined();
  });
});
