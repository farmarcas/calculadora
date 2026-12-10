import { describe, expect, it } from "vitest";
import { cargoDoFuncionario, ehDoze36, cpfValido, erroDoIntervalo, errosDoFuncionario, formularioDe, formularioVazio, FUNCOES, funcionarioParaApi, mascararCpf, ROTULO_SEM_CARGO, resumoDeDias, rotuloDoSexo, SEXOS } from "./equipe.js";
import { gravaSexoDaEquipe, veSexoDaEquipe } from "../../api/perfis.js";

describe("CPF", () => {
  it("valida os dígitos verificadores", () => {
    expect(cpfValido("529.982.247-25")).toBe(true);
    expect(cpfValido("52998224725")).toBe(true);
    expect(cpfValido("529.982.247-24")).toBe(false);
    expect(cpfValido("111.111.111-11")).toBe(false);
    expect(cpfValido("123")).toBe(false);
  });
  it("mascara: só o miolo aparece", () => {
    expect(mascararCpf("52998224725")).toBe("•••.982.247-••");
    expect(mascararCpf("")).toBe("—");
  });
});

describe("dias da semana em texto", () => {
  it("sequência vira 'Seg a sex'; salteado lista; todos 'Seg a dom'", () => {
    expect(resumoDeDias([0, 1, 2, 3, 4])).toBe("Seg a sex");
    expect(resumoDeDias([0, 1, 2, 3, 4, 5])).toBe("Seg a sáb");
    expect(resumoDeDias([0, 1, 2, 3, 4, 5, 6])).toBe("Seg a dom");
    expect(resumoDeDias([0, 2, 4])).toBe("Seg, qua e sex");
    expect(resumoDeDias([6])).toBe("Dom");
    expect(resumoDeDias([])).toBe("—");
  });
});

describe("formulário de funcionário", () => {
  const ok = { ...formularioVazio(), nome: "Ana Souza", cargoSel: "Farmacêutico" };
  it("válido: nome, cargo e horário coerente", () => {
    expect(errosDoFuncionario(ok)).toEqual([]);
  });
  it("erros em texto: nome curto, CPF inválido, cargo vazio, saída igual à entrada, horário pela metade", () => {
    const campos = (v) => errosDoFuncionario(v).map((e) => e.campo);
    expect(campos({ ...ok, nome: "A" })).toContain("nome");
    expect(campos({ ...ok, cpf: "111.111.111-11" })).toContain("cpf");
    expect(campos({ ...ok, cargoSel: "" })).toContain("cargo");
    expect(campos({ ...ok, cargoSel: "outro" })).toEqual([]);
    expect(campos({ ...ok, entrada: "08:00", saida: "08:00" })).toContain("saida");
    expect(campos({ ...ok, entrada: "08:00", saida: "" })).toContain("saida");
    expect(campos({ ...ok, entrada: "", saida: "" })).toEqual([]);
  });
  it("corpo da API: função vira funcaoEscala (os seis cargos contam); matrícula é gerada", () => {
    const farma = funcionarioParaApi(ok, "L1", true);
    expect(farma).toMatchObject({ nome: "Ana Souza", lojaId: "L1", funcaoEscala: "Farmacêutico", cargo: "Farmacêutico", cargaMensalH: 220, dias: [0, 1, 2, 3, 4] });
    expect(farma.matricula).toMatch(/^EQ-/);
    for (const c of ["Administrativo", "Apoio", "Outros"]) expect(funcionarioParaApi({ ...ok, cargoSel: c }, "L1", true)).toMatchObject({ funcaoEscala: c, cargo: c });
    // ao editar, horário em branco limpa (null); ao criar, em branco nem vai
    expect(funcionarioParaApi({ ...ok, entrada: "", saida: "", matricula: "M1" }, "L1", false)).toMatchObject({ matricula: "M1", entrada: null, saida: null });
    expect(funcionarioParaApi({ ...ok, entrada: "", saida: "" }, "L1", true)).not.toHaveProperty("entrada");
  });
});

describe("cargo é só o do dropdown", () => {
  it("o dropdown tem os seis cargos, todos no cálculo (spec 069)", () => {
    expect(FUNCOES).toEqual(["Farmacêutico", "Atendimento", "Caixa", "Administrativo", "Apoio", "Outros"]);
  });
  it("a lista mostra o cargo do dropdown, nunca o texto livre antigo", () => {
    expect(cargoDoFuncionario({ funcaoEscala: "Atendimento", cargo: "Atendente / Balconista" })).toBe("Atendimento");
    expect(cargoDoFuncionario({ funcaoEscala: "Apoio", cargo: "Auxiliar" })).toBe("Apoio");
    expect(cargoDoFuncionario({ funcaoEscala: "Outros", cargo: "x" })).toBe("Outros");
    expect(cargoDoFuncionario({ funcaoEscala: null, cargo: "Gerente e Farmaceutico" })).toBe(ROTULO_SEM_CARGO);
  });
  it("editar abre com o cargo da pessoa; sem cargo abre em branco para escolher", () => {
    expect(formularioDe({ nome: "A", funcaoEscala: "Apoio" }).cargoSel).toBe("Apoio");
    expect(formularioDe({ nome: "A", funcaoEscala: null, cargo: "Gerente" }).cargoSel).toBe("");
    expect(formularioDe({ nome: "A", funcaoEscala: "Caixa" }).cargoSel).toBe("Caixa");
    expect("cargoTexto" in formularioVazio()).toBe(false);
  });
});

describe("carga mensal 'Outra' (digitada)", () => {
  const ok = { ...formularioVazio(), nome: "Ana Souza", cargoSel: "Caixa" };
  it("aceita número inteiro de 1 a 260 ou vazio; recusa o resto", () => {
    const campos = (c) => errosDoFuncionario({ ...ok, cargaMensalH: c }).map((e) => e.campo);
    expect(campos("120")).toEqual([]);
    expect(campos("")).toEqual([]);
    expect(campos("0")).toContain("cargaMensalH");
    expect(campos("261")).toContain("cargaMensalH");
    expect(campos("100.5")).toContain("cargaMensalH");
    expect(campos("abc")).toContain("cargaMensalH");
  });
  it("vai para a API como número", () => {
    expect(funcionarioParaApi({ ...ok, cargaMensalH: "120" }, "L1", true).cargaMensalH).toBe(120);
  });
});

describe("intervalo do funcionário", () => {
  const base = { entrada: "08:00", saida: "17:00", iniIntervalo: "", fimIntervalo: "" };
  it("sem intervalo é válido", () => {
    expect(erroDoIntervalo(base)).toBeNull();
  });
  it("12:00 às 13:00 dentro de 08:00 às 17:00 é válido", () => {
    expect(erroDoIntervalo({ ...base, iniIntervalo: "12:00", fimIntervalo: "13:00" })).toBeNull();
  });
  it("só um dos dois, fim antes do início, fora do turno e sem horário de trabalho", () => {
    expect(erroDoIntervalo({ ...base, iniIntervalo: "12:00" })).toMatchObject({ campo: "fimIntervalo", texto: expect.stringContaining("início e o fim") });
    expect(erroDoIntervalo({ ...base, fimIntervalo: "13:00" })).toMatchObject({ campo: "iniIntervalo" });
    expect(erroDoIntervalo({ ...base, iniIntervalo: "13:00", fimIntervalo: "12:00" })).toMatchObject({ campo: "fimIntervalo", texto: expect.stringContaining("depois do início") });
    expect(erroDoIntervalo({ ...base, iniIntervalo: "07:00", fimIntervalo: "08:30" })).toMatchObject({ texto: expect.stringContaining("dentro do horário") });
    expect(erroDoIntervalo({ ...base, iniIntervalo: "16:30", fimIntervalo: "17:30" })).toMatchObject({ texto: expect.stringContaining("dentro do horário") });
    expect(erroDoIntervalo({ ...base, entrada: "", saida: "", iniIntervalo: "12:00", fimIntervalo: "13:00" })).toMatchObject({ texto: expect.stringContaining("entrada e a saída") });
  });
  it("entra nos erros do formulário", () => {
    const ok = { ...formularioVazio(), nome: "Ana Souza", cargoSel: "Caixa" };
    expect(errosDoFuncionario({ ...ok, iniIntervalo: "12:00" }).map((e) => e.campo)).toContain("fimIntervalo");
    expect(errosDoFuncionario({ ...ok, iniIntervalo: "12:00", fimIntervalo: "13:00" })).toEqual([]);
  });
  it("corpo da API: ao criar só vai se informado; ao editar em branco limpa", () => {
    const v = { ...formularioVazio(), nome: "Ana Souza", cargoSel: "Caixa" };
    expect(funcionarioParaApi(v, "L1", true)).not.toHaveProperty("iniIntervalo");
    expect(funcionarioParaApi({ ...v, iniIntervalo: "12:00", fimIntervalo: "13:00" }, "L1", true)).toMatchObject({ iniIntervalo: "12:00", fimIntervalo: "13:00" });
    expect(funcionarioParaApi(v, "L1", false)).toMatchObject({ iniIntervalo: null, fimIntervalo: null });
  });
  it("formulário de um funcionário traz o intervalo gravado", () => {
    expect(formularioDe({ entrada: "08:00", saida: "17:00", iniIntervalo: "12:00", fimIntervalo: "13:00" })).toMatchObject({ iniIntervalo: "12:00", fimIntervalo: "13:00" });
    expect(formularioDe({})).toMatchObject({ iniIntervalo: "", fimIntervalo: "" });
  });
});

describe("regime 12x36 (spec 066)", () => {
  it("reconhece as variações e trata o resto como Padrão", () => {
    for (const r of ["12x36", "12 x 36", "12X36", "12×36"]) expect(ehDoze36(r)).toBe(true);
    for (const r of ["6x1", "CLT", "", null, undefined]) expect(ehDoze36(r)).toBe(false);
  });
  it("leva o regime do cadastro ao formulário e de volta à API", () => {
    const v = formularioDe({ nome: "Ana", funcaoEscala: "Farmacêutico", regime: "12x36", dias: [0] });
    expect(v.regime).toBe("12x36");
    expect(funcionarioParaApi(v, "L1", false).regime).toBe("12x36");
    expect(formularioVazio().regime).toBe("");
  });
});

describe("sexo do funcionário (dado pessoal)", () => {
  const v = { ...formularioVazio(), nome: "Ana Souza", cargoSel: "Caixa" };
  it("o seletor tem Não informado, Feminino e Masculino", () => {
    expect(SEXOS.map((o) => [o.valor, o.rotulo])).toEqual([["", "Não informado"], ["F", "Feminino"], ["M", "Masculino"]]);
  });
  it("o formulário parte de 'não informado' e traz o valor gravado (qualquer outra coisa vira vazio)", () => {
    expect(formularioVazio().sexo).toBe("");
    expect(formularioDe({ sexo: "F" }).sexo).toBe("F");
    expect(formularioDe({ sexo: "M" }).sexo).toBe("M");
    expect(formularioDe({}).sexo).toBe("");
    expect(formularioDe({ sexo: "X" }).sexo).toBe("");
  });
  it("na lista: rótulo discreto, traço quando não informado", () => {
    expect(rotuloDoSexo("F")).toBe("Feminino");
    expect(rotuloDoSexo("M")).toBe("Masculino");
    expect(rotuloDoSexo(undefined)).toBe("—");
  });
  it("só o dono grava; o dono e o operador veem; os demais perfis não", () => {
    expect(gravaSexoDaEquipe("TENANT_ADMIN")).toBe(true);
    for (const p of ["PLATFORM_OPERATOR", "SCHEDULE_MANAGER", "SCHEDULE_VIEWER", undefined]) expect(gravaSexoDaEquipe(p)).toBe(false);
    expect(veSexoDaEquipe("TENANT_ADMIN")).toBe(true);
    expect(veSexoDaEquipe("PLATFORM_OPERATOR")).toBe(true);
    for (const p of ["SCHEDULE_MANAGER", "SCHEDULE_VIEWER", undefined]) expect(veSexoDaEquipe(p)).toBe(false);
  });
  it("corpo da API: sem permissão o campo nem vai; com permissão, criar só envia se escolhido e editar limpa com null", () => {
    expect(funcionarioParaApi({ ...v, sexo: "F" }, "L1", true)).not.toHaveProperty("sexo");
    expect(funcionarioParaApi({ ...v, sexo: "F" }, "L1", false)).not.toHaveProperty("sexo");
    expect(funcionarioParaApi(v, "L1", true, true)).not.toHaveProperty("sexo");
    expect(funcionarioParaApi({ ...v, sexo: "F" }, "L1", true, true)).toMatchObject({ sexo: "F" });
    expect(funcionarioParaApi({ ...v, sexo: "M" }, "L1", false, true)).toMatchObject({ sexo: "M" });
    expect(funcionarioParaApi({ ...v, sexo: "" }, "L1", false, true)).toMatchObject({ sexo: null });
  });
  it("o sexo nunca vai para a análise de uso (Mixpanel)", () => {
    const fontes = import.meta.glob("../../analytics/*.js", { query: "?raw", import: "default", eager: true });
    const nomes = Object.keys(fontes).filter((n) => !n.endsWith(".test.js"));
    expect(nomes.length).toBeGreaterThan(0);
    for (const n of nomes) expect(fontes[n].toLowerCase(), n).not.toMatch(/sexo|genero|gênero/);
  });
});
