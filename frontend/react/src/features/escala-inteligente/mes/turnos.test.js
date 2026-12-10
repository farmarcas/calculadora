import { describe, expect, it } from "vitest";
import {
  LIMITES_DO_TURNO, blocosDaFaixa, cargaDoDia, codigosDoTipo, descricaoDaFaixa, formularioDoTurno, intervaloDoTurno, mensagemDeErro, mensagemDeErroDoTurno,
  motivoDeNaoExcluir, mudouHorarios, primeiraMensagem, proximoCodigo, resumoDaPrevia, textoDeUso, usaCampoDeTexto, usoPorCodigo, validarTurno,
} from "./turnos.js";

const codigos = [
  { tipo: "semana", codigo: "2", entrada: 600, saidaAlmoco: 850, volta: 910, saida: 1100 },
  { tipo: "semana", codigo: "1", entrada: 410, saidaAlmoco: 760, volta: 820, saida: 910 },
  { tipo: "sabado", codigo: "S1", entrada: 420, saidaAlmoco: 660, volta: 720, saida: 960 },
];
const form = { codigo: "3", entrada: "08:00", saidaAlmoco: "12:00", volta: "13:00", saida: "17:00" };

describe("tabelas de horários", () => {
  it("lista por tipo em ordem numérica", () => {
    expect(codigosDoTipo(codigos, "semana").map((c) => c.codigo)).toEqual(["1", "2"]);
  });
  it("sugere o próximo código livre de cada tipo", () => {
    expect(proximoCodigo("semana", codigos)).toBe("3");
    expect(proximoCodigo("sabado", codigos)).toBe("S2");
    expect(proximoCodigo("domingo", codigos)).toBe("D1");
  });
  it("formulário de edição mostra os horários em HH:MM", () => {
    expect(formularioDoTurno("semana", codigos, codigos[1])).toMatchObject({ codigo: "1", entrada: "06:50", saida: "15:10" });
    expect(formularioDoTurno("semana", codigos).codigo).toBe("3");
  });
});

describe("validação do turno", () => {
  it("converte para minutos quando está certo", () => {
    const r = validarTurno({ tipo: "semana", form, codigos, emEdicao: false });
    expect(r.erros).toEqual({});
    expect(r.corpo).toEqual({ tipo: "semana", codigo: "3", entrada: 480, saidaAlmoco: 720, volta: 780, saida: 1020, estendido: false });
  });
  it("aceita minúscula no código e mantém o estendido na edição", () => {
    const r = validarTurno({ tipo: "sabado", form: { ...form, codigo: "s2" }, codigos, emEdicao: false, estendido: true });
    expect(r.corpo).toMatchObject({ codigo: "S2", estendido: true });
  });
  it("recusa código no formato errado e código repetido", () => {
    expect(validarTurno({ tipo: "sabado", form: { ...form, codigo: "3" }, codigos, emEdicao: false }).erros.codigo).toContain("S");
    expect(validarTurno({ tipo: "semana", form: { ...form, codigo: "1" }, codigos, emEdicao: false }).erros.codigo).toBe("Já existe o turno 1");
    expect(validarTurno({ tipo: "semana", form: { ...form, codigo: "1" }, codigos, emEdicao: true }).erros.codigo).toBeUndefined();
  });
  it("recusa hora fora do formato e fora de ordem", () => {
    expect(validarTurno({ tipo: "semana", form: { ...form, entrada: "8h" }, codigos, emEdicao: false }).erros.entrada).toContain("HH:MM");
    expect(validarTurno({ tipo: "semana", form: { ...form, saida: "11:00" }, codigos, emEdicao: false }).erros.ordem).toContain("em ordem");
    expect(validarTurno({ tipo: "semana", form: { ...form, saida: "31:00" }, codigos, emEdicao: false }).erros.saida).toContain("30:00");
  });
});

describe("mensagens de erro", () => {
  it("turno em uso fica amigável", () => {
    expect(mensagemDeErroDoTurno({ code: "TURNO_EM_USO", message: "x" }, "3")).toBe("O turno 3 está em uso na grade. Troque as pessoas de turno antes de excluir.");
  });
  it("escala fechada e erro genérico", () => {
    expect(mensagemDeErro({ code: "ESCALA_FECHADA" })).toContain("não pode ser alterada");
    expect(mensagemDeErro({ message: "Falhou" })).toBe("Falhou");
    expect(mensagemDeErro(null)).toBe("Algo deu errado. Tente de novo.");
  });
});

const turno4 = { entrada: 480, saidaAlmoco: 720, volta: 780, saida: 980 }; // 08:00 12:00 13:00 16:20

describe("limites do turno", () => {
  const v = (campos) => validarTurno({ tipo: "semana", form: { ...form, ...campos }, codigos, emEdicao: false }).erros;
  it("exige os quatro horários preenchidos", () => {
    expect(v({ volta: "" }).preencher).toBe("Preencha os quatro horários.");
  });
  it("exige ordem estritamente crescente", () => {
    expect(v({ volta: "12:00" }).ordem).toContain("em ordem");
    expect(v({ saida: "13:00" }).ordem).toContain("em ordem");
  });
  it("exige intervalo mínimo de 30 minutos", () => {
    expect(v({ volta: "12:20" }).intervalo).toBe("O intervalo precisa ter pelo menos 30 minutos.");
    expect(v({ volta: "12:30" }).intervalo).toBeUndefined();
    expect(LIMITES_DO_TURNO.intervaloMinimo).toBe(30);
  });
  it("não deixa passar de 6 h seguidas até a saída para o almoço", () => {
    expect(v({ entrada: "06:00", saidaAlmoco: "12:01", volta: "13:00" }).jornada).toBe("Depois de 6 h seguidas é preciso parar para o intervalo.");
    expect(v({ entrada: "06:00", saidaAlmoco: "12:00", volta: "13:00" }).jornada).toBeUndefined();
  });
  it("primeiraMensagem escolhe uma só, na ordem de importância", () => {
    expect(primeiraMensagem({ ordem: "b", jornada: "c" })).toBe("b");
    expect(primeiraMensagem({})).toBeNull();
  });
});

describe("carga do dia e intervalo", () => {
  it("calcula a carga e o intervalo do exemplo do protótipo", () => {
    expect(cargaDoDia(turno4)).toBe(440); // 7 h 20 min
    expect(intervaloDoTurno(turno4)).toBe(60);
    expect(cargaDoDia({ entrada: 410, saidaAlmoco: 760, volta: 820, saida: 910 })).toBe(440);
  });
  it("devolve null quando falta horário ou a ordem está quebrada", () => {
    expect(cargaDoDia({ entrada: 480, saidaAlmoco: null, volta: 780, saida: 980 })).toBeNull();
    expect(intervaloDoTurno({ entrada: 480, saidaAlmoco: 800, volta: 780, saida: 980 })).toBeNull();
  });
  it("usa campo de texto só para turno que passa das 24h", () => {
    expect(usaCampoDeTexto(turno4)).toBe(false);
    expect(usaCampoDeTexto({ ...turno4, saida: 1500 })).toBe(true);
  });
});

describe("faixa visual 07h–23h", () => {
  it("gera dois blocos proporcionais, com o almoço no vazio", () => {
    const [a, b] = blocosDaFaixa(turno4);
    expect(a.esquerda).toBeCloseTo(((480 - 420) / 960) * 100);
    expect(a.largura).toBeCloseTo((240 / 960) * 100);
    expect(b.esquerda).toBeCloseTo(((780 - 420) / 960) * 100);
    expect(b.esquerda).toBeGreaterThan(a.esquerda + a.largura);
  });
  it("corta o que está fora da janela e some sem horários válidos", () => {
    const [a] = blocosDaFaixa({ entrada: 360, saidaAlmoco: 600, volta: 660, saida: 1500 });
    expect(a.esquerda).toBe(0);
    expect(blocosDaFaixa({ entrada: 480 })).toEqual([]);
  });
  it("descreve os horários para o leitor de tela", () => {
    expect(descricaoDaFaixa(turno4)).toBe("08:00 a 12:00 e 13:00 a 16:20");
    expect(descricaoDaFaixa({})).toBe("Horários incompletos");
  });
});

describe("uso na grade e exclusão", () => {
  const celulas = [
    { pessoaId: "a", dia: 1, codigo: "1" }, { pessoaId: "a", dia: 2, codigo: "1" }, { pessoaId: "b", dia: 1, codigo: "1" },
    { pessoaId: "b", dia: 2, codigo: "F" }, { pessoaId: "b", dia: 3, codigo: "" }, { pessoaId: "a", dia: 3, codigo: "S1" },
  ];
  it("conta pessoas distintas e dias por código", () => {
    const uso = usoPorCodigo(celulas);
    expect(uso["1"]).toEqual({ pessoas: 2, dias: 3 });
    expect(uso.S1).toEqual({ pessoas: 1, dias: 1 });
    expect(uso[""]).toBeUndefined();
  });
  it("escreve o uso no singular e no plural", () => {
    expect(textoDeUso({ pessoas: 3, dias: 12 })).toBe("3 pessoas · 12 dias");
    expect(textoDeUso({ pessoas: 1, dias: 1 })).toBe("1 pessoa · 1 dia");
    expect(textoDeUso(undefined)).toBe("Sem uso");
  });
  it("bloqueia a exclusão de turno em uso, com o motivo", () => {
    expect(motivoDeNaoExcluir("1", { pessoas: 4, dias: 33 })).toBe("Não dá para excluir o turno 1: está em 33 dias da grade. Troque as pessoas de turno antes.");
    expect(motivoDeNaoExcluir("1", { pessoas: 1, dias: 1 })).toContain("está em 1 dia da grade");
  });
  it("libera a exclusão de turno sem uso", () => {
    expect(motivoDeNaoExcluir("4", undefined)).toBeNull();
    expect(motivoDeNaoExcluir("4", { pessoas: 0, dias: 0 })).toBeNull();
  });
  it("próximo código de cada aba (S4, D3, número seguinte)", () => {
    const cs = [
      ...["1", "2", "3", "4"].map((c) => ({ tipo: "semana", codigo: c })), ...["S1", "S2", "S3"].map((c) => ({ tipo: "sabado", codigo: c })),
      ...["D1", "D2"].map((c) => ({ tipo: "domingo", codigo: c })),
    ];
    expect([proximoCodigo("semana", cs), proximoCodigo("sabado", cs), proximoCodigo("domingo", cs)]).toEqual(["5", "S4", "D3"]);
  });
});

describe("prévia do impacto antes de salvar", () => {
  const com = (n) => ({ geral: { achados: [...Array(n).fill({ tipo: "descanso" }), { tipo: "falta" }] } });
  it("avisa quando surgem descansos novos abaixo de 11 h", () => {
    const r = resumoDaPrevia({ analiseAtual: com(1), analiseNova: com(3), dias: 33 });
    expect(r).toMatchObject({ novos: 2, tom: "atencao", textoDias: "33 dias da grade mudam de horário." });
    expect(r.textoDescanso).toBe("Atenção: surgiram 2 descansos menores que 11 h.");
  });
  it("singular e caso sem descanso novo", () => {
    expect(resumoDaPrevia({ analiseAtual: com(0), analiseNova: com(1), dias: 1 })).toMatchObject({ textoDias: "1 dia da grade muda de horário.", textoDescanso: "Atenção: surgiu 1 descanso menor que 11 h." });
    const igual = resumoDaPrevia({ analiseAtual: com(2), analiseNova: com(2), dias: 5 });
    expect(igual).toMatchObject({ novos: 0, tom: "ok", textoDescanso: "Nenhum descanso novo ficou abaixo de 11 h." });
  });
  it("descanso que sumiu não vira aviso", () => {
    expect(resumoDaPrevia({ analiseAtual: com(2), analiseNova: com(0), dias: 5 }).novos).toBe(0);
  });
  it("só pede prévia quando os horários mudaram", () => {
    expect(mudouHorarios(codigos[1], { entrada: 410, saidaAlmoco: 760, volta: 820, saida: 910 })).toBe(false);
    expect(mudouHorarios(codigos[1], { entrada: 420, saidaAlmoco: 760, volta: 820, saida: 910 })).toBe(true);
  });
});
