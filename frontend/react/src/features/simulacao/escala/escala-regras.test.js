import { describe, expect, it } from "vitest";
import {
  barraDoTurno, intervaloSemCobertura, posicaoDoIntervalo, quemEstaEmIntervalo, textoDoIntervalo, turnosParaGravar, avisosDaPessoa, novoTurnoNaFolga, semTurnoNoDia, sugerirTurnosDasVagas, turnoHabitual, turnosParaVaga, vagaSemTurnos,
  cargaDaContratacao, celulasDaFuncao, contratacoesSimuladas, diasDasAbas, efeitoDaContratacao, erroDoFormulario, faixaDeAviso,
  faltasDaFuncao, horasDoDia, horasReforcadas, mediaDoDia, minimoDaFuncao, quartis, recalcularCobertura, sugerirContratacao,
  diasPorExtenso, faixaDasFaltas, horaTxt, jornadaBrutaDoDia, opcoesDeEntrada, opcoesDeHora, opcoesDeSaida, textoDaSugestao, textoDoEfeito, textoDoTurno, tomDoQuartil, totalDaSemana, turnosDoFormulario,
} from "./escala-regras.js";

const REGRA = { teto: 42, dias: 5, maxDia: 8 }; // teto efetivo 40
const cel = (hora, pessoas, exigido = 1) => ({ hora, pessoas, exigido, ok: pessoas >= exigido });
const cob = (funcao, pares, exigido = 1) => ({ funcao, minimo: exigido, porHora: pares.map(([h, p]) => cel(h, p, exigido)) });
const horas = (de, ate, pessoas) => Array.from({ length: ate - de + 1 }, (_, i) => [de + i, typeof pessoas === "function" ? pessoas(de + i) : pessoas]);

describe("dias e horas", () => {
  it("as abas seguem os dias abertos, em ordem, com o nome", () => {
    expect(diasDasAbas([{ dia: 5, abre: 8, fecha: 20 }, { dia: 0, abre: 7, fecha: 22 }]).map((a) => [a.dia, a.nome])).toEqual([[0, "Seg"], [5, "Sáb"]]);
    expect(diasDasAbas([{ dia: 6, abre: 8, fecha: 14 }])[0].nome).toBe("Dom");
  });
  it("as horas abertas do dia, incluindo meia hora no fechamento", () => {
    expect(horasDoDia({ abre: 7, fecha: 22 })).toHaveLength(15);
    expect(horasDoDia({ abre: 8, fecha: 20.5 })).toEqual([8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    expect(horasDoDia(null)).toEqual([]);
  });
  it("texto do turno", () => {
    expect(textoDoTurno({ entrada: 7, saida: 15 })).toBe("07h–15h");
    expect(textoDoTurno({ entrada: 7.5, saida: 15.25 })).toBe("07h30–15h15");
  });
});

describe("venda e clientes: quatro tons por quartil do dia", () => {
  const v = [420, 780, 1150, 1320, 1180, 980, 860, 790, 850, 1010, 1290, 1410, 1120, 760, 430];
  it("o mais baixo é o tom 0 e o mais alto é o tom 3", () => {
    const qs = quartis(v);
    expect(tomDoQuartil(420, qs)).toBe(0);
    expect(tomDoQuartil(1410, qs)).toBe(3);
    expect(new Set(v.map((x) => tomDoQuartil(x, qs))).size).toBe(4);
  });
  it("sem movimento, tudo é o tom mais claro", () => {
    expect(quartis([0, 0])).toEqual([0, 0, 0]);
    expect(tomDoQuartil(0, [0, 0, 0])).toBe(0);
  });
  it("média do dia", () => {
    expect(mediaDoDia([100, 200, 300])).toBe(200);
    expect(mediaDoDia([])).toBe(0);
  });
});

describe("pessoas e turnos", () => {
  const turnos = [
    { matricula: "A", dia: 0, entrada: 7, saida: 15, iniIntervalo: null, fimIntervalo: null },
    { matricula: "A", dia: 1, entrada: 7, saida: 16, iniIntervalo: 11, fimIntervalo: 12 },
  ];
  it("total da semana descontando o intervalo", () => {
    expect(totalDaSemana(turnos, "A")).toEqual({ horas: 16, dias: 2, texto: "16h · 2 dias" });
    expect(totalDaSemana(turnos, "B").texto).toBe("sem turnos");
  });
});

describe("cobertura", () => {
  it("a caixa mostra pessoas/exigido: 2/2 coberto, 3/2 sobra, 1/2 alerta; sem exigência só o número", () => {
    const cels = celulasDaFuncao({ porHora: [cel(8, 2, 2), cel(9, 3, 2), cel(10, 1, 2), cel(11, 2, 0)] });
    expect(cels.map((x) => x.texto)).toEqual(["2/2", "3/2", "1/2", "2"]);
    expect(cels.map((x) => x.ok)).toEqual([true, true, false, true]);
    expect(cels.map((x) => x.descricao)).toEqual(["2 de 2 pessoas", "3 de 2 pessoas", "1 de 2 pessoas, abaixo do mínimo", "2 pessoas"]);
  });
  it("abaixo do mínimo aparece em alerta (N/exigido); reforçada marca a borda", () => {
    const c = cob("Farmacêutico", horas(18, 21, (h) => (h >= 19 ? 0 : 1)));
    const cels = celulasDaFuncao(c, new Set([20]));
    expect(cels.map((x) => x.texto)).toEqual(["1/1", "0/1", "0/1", "0/1"]);
    expect(cels.find((x) => x.hora === 20).reforcada).toBe(true);
    expect(cels.find((x) => x.hora === 19).reforcada).toBe(false);
  });
  it("mínimo da função: único, com reforço ou sem", () => {
    expect(minimoDaFuncao(cob("F", horas(8, 12, 1)).porHora)).toBe("mín. 1");
    expect(minimoDaFuncao([cel(8, 2, 2), cel(9, 2, 5), cel(10, 2, 2)])).toBe("mín. 2 + reforço");
    expect(minimoDaFuncao([cel(8, 0, 0), cel(9, 0, 0)])).toBe("sem mínimo");
    expect(minimoDaFuncao([cel(8, 1, 0), cel(9, 1, 2)])).toBe("mín. 2 em parte do dia");
  });
  it("recalcula pessoas e ok quando os turnos mudam", () => {
    const c = cob("Farmacêutico", horas(8, 12, 0));
    const r = recalcularCobertura(c, [{ entrada: 9, saida: 11, iniIntervalo: null, fimIntervalo: null }]);
    expect(r.porHora.map((x) => [x.hora, x.pessoas, x.ok])).toEqual([[8, 0, false], [9, 1, true], [10, 1, true], [11, 0, false], [12, 0, false]]);
    // Spec 045: intervalo de até 2 h não desconta; o de 3 h desconta
    const comIntervalo = recalcularCobertura(c, [{ entrada: 8, saida: 12, iniIntervalo: 10, fimIntervalo: 11 }]);
    expect(comIntervalo.porHora.map((x) => x.pessoas)).toEqual([1, 1, 1, 1, 0]);
    const longo = recalcularCobertura(c, [{ entrada: 8, saida: 12, iniIntervalo: 9, fimIntervalo: 12 }]);
    expect(longo.porHora.map((x) => x.pessoas)).toEqual([1, 0, 0, 0, 0]);
  });
});

describe("faixa de aviso", () => {
  it("diz quantas horas faltam, de qual função, em que dia e faixa", () => {
    const dia = [cob("Farmacêutico", horas(18, 21, (h) => (h >= 19 ? 0 : 1))), cob("Atendimento", horas(18, 21, 2), 2)];
    expect(faixaDeAviso(dia, 5)).toBe("Faltam 3 h de farmacêutico no sábado, das 19h às 21h. Contratar na linha da função resolve.");
    expect(faixaDeAviso(dia, 0)).toContain("na segunda");
  });
  it("várias faixas e várias funções", () => {
    const dia = [cob("Farmacêutico", [[8, 0], [9, 1], [10, 0]]), cob("Caixa", [[9, 0], [10, 0]])];
    expect(faixaDeAviso(dia, 2)).toBe("Faltam 2 h de farmacêutico na quarta, às 8h e às 10h. Faltam 2 h de caixa na quarta, das 9h às 10h. Contratar na linha da função resolve.");
  });
  it("some quando a cobertura fecha", () => {
    expect(faixaDeAviso([cob("Farmacêutico", horas(8, 12, 1))], 1)).toBeNull();
  });
  it("faixas seguidas", () => {
    expect(faltasDaFuncao(cob("F", [[8, 0], [9, 0], [10, 1], [11, 0]]))).toEqual([{ de: 8, ate: 9, horas: 2 }, { de: 11, ate: 11, horas: 1 }]);
  });
});

describe("contratação: turnos, carga e erros", () => {
  it("gera o mesmo horário nos dias escolhidos, com intervalo no meio quando passa de 6 h", () => {
    expect(turnosDoFormulario({ dias: [5, 4], entra: 16, sai: 22 })).toEqual([
      { dia: 4, entrada: 16, saida: 22, iniIntervalo: null, fimIntervalo: null },
      { dia: 5, entrada: 16, saida: 22, iniIntervalo: null, fimIntervalo: null },
    ]);
    expect(turnosDoFormulario({ dias: [0], entra: 8, sai: 17 })[0]).toMatchObject({ iniIntervalo: 12, fimIntervalo: 13 });
  });
  it("carga: integral é a jornada cheia; parcial é a soma dos turnos", () => {
    expect(cargaDaContratacao({ tipo: "integral", turnos: [], regra: REGRA })).toBe(40);
    expect(cargaDaContratacao({ tipo: "integral", turnos: [], regra: { teto: 44, dias: 6, maxDia: 8 } })).toBe(44);
    expect(cargaDaContratacao({ tipo: "parcial", turnos: turnosDoFormulario({ dias: [4, 5], entra: 16, sai: 22 }), regra: REGRA })).toBe(12);
  });
  it("erros do formulário", () => {
    const base = { tipo: "parcial", dias: [4, 5], entra: 16, sai: 22, regra: REGRA };
    expect(erroDoFormulario(base)).toBeNull();
    expect(erroDoFormulario({ ...base, dias: [] })).toBe("Escolha ao menos um dia.");
    expect(erroDoFormulario({ ...base, entra: 22, sai: 16 })).toBe("A saída precisa ser depois da entrada.");
    expect(erroDoFormulario({ ...base, dias: [0, 1, 2, 3, 4, 5], entra: 8, sai: 14 })).toBe("O parcial vai até 30 horas por semana.");
    expect(erroDoFormulario({ ...base, dias: [4], entra: 16, sai: 18 })).toBe("A contratação precisa ter ao menos 4 horas por semana.");
    expect(erroDoFormulario({ ...base, dias: [4], entra: 8, sai: 20 })).toBe("Esta regra vai até 8h por dia.");
    expect(erroDoFormulario({ ...base, tipo: "integral", dias: [0, 1, 2, 3, 4, 5], entra: 8, sai: 17 })).toBe("Esta regra permite até 5 dias por semana.");
  });
});

describe("sugestão de contratação", () => {
  const abas = [4, 5].map((dia) => ({ dia, abre: 8, fecha: 22 }));
  const semFalta = Object.fromEntries(abas.map((a) => [a.dia, cob("Farmacêutico", horas(8, 21, 1))]));

  it("cobre as horas sem cobertura: 16h–22h na sexta e no sábado", () => {
    const faltaTarde = cob("Farmacêutico", horas(8, 21, (h) => (h >= 19 ? 0 : 1)));
    const s = sugerirContratacao({ funcao: "Farmacêutico", coberturaPorDia: { 4: faltaTarde, 5: faltaTarde }, abas, tipo: "parcial", regra: REGRA });
    expect(s).toMatchObject({ tipo: "parcial", dias: [4, 5], entra: 16, sai: 22, cargaH: 12, semFalta: false });
    expect(efeitoDaContratacao({ coberturaPorDia: { 4: faltaTarde, 5: faltaTarde }, turnos: s.turnos })).toEqual({ horasCobertas: 6, horasRestantes: 0 });
  });
  it("só os dias com falta entram na sugestão", () => {
    const faltaSab = cob("Farmacêutico", horas(8, 21, (h) => (h >= 19 ? 0 : 1)));
    const s = sugerirContratacao({ funcao: "Farmacêutico", coberturaPorDia: { 4: semFalta[4], 5: faltaSab }, abas, tipo: "parcial", regra: REGRA });
    expect(s.dias).toEqual([5]);
  });
  it("sem falta alguma: uma sugestão simples no dia preferido, marcada como sem falta", () => {
    const s = sugerirContratacao({ funcao: "Atendimento", coberturaPorDia: semFalta, abas, tipo: "parcial", regra: REGRA, diaPreferido: 5 });
    expect(s).toMatchObject({ semFalta: true, dias: [5], entra: 8, sai: 14 });
  });
  it("o parcial nunca passa de 30 horas e respeita o mínimo de 4", () => {
    const abasSemana = [0, 1, 2, 3, 4, 5].map((dia) => ({ dia, abre: 8, fecha: 22 }));
    const falta = cob("Farmacêutico", horas(8, 21, (h) => (h < 14 ? 0 : 1)));
    const todas = Object.fromEntries(abasSemana.map((a) => [a.dia, falta]));
    const s = sugerirContratacao({ funcao: "Farmacêutico", coberturaPorDia: todas, abas: abasSemana, tipo: "parcial", regra: REGRA });
    expect(s.cargaH).toBeLessThanOrEqual(30);
    expect(s.cargaH).toBeGreaterThanOrEqual(4);
  });
  it("integral: a jornada cheia nos dias que a regra permite, com intervalo", () => {
    const abasSemana = [0, 1, 2, 3, 4, 5].map((dia) => ({ dia, abre: 8, fecha: 22 }));
    const falta = cob("Farmacêutico", horas(8, 21, (h) => (h < 14 ? 0 : 1)));
    const s = sugerirContratacao({ funcao: "Farmacêutico", coberturaPorDia: Object.fromEntries(abasSemana.map((a) => [a.dia, falta])), abas: abasSemana, tipo: "integral", regra: REGRA });
    expect(s.cargaH).toBe(40);
    expect(s.dias).toHaveLength(5);
    expect(s.turnos[0].iniIntervalo).not.toBeNull();
  });
});

describe("efeito e contratações simuladas", () => {
  it("conta as horas cobertas e as que ainda faltam", () => {
    const c = cob("Farmacêutico", horas(18, 21, 0));
    expect(efeitoDaContratacao({ coberturaPorDia: { 5: c }, turnos: [{ dia: 5, entrada: 19, saida: 21, iniIntervalo: null, fimIntervalo: null }] })).toEqual({ horasCobertas: 2, horasRestantes: 2 });
  });
  it("texto do efeito", () => {
    expect(textoDoEfeito({ funcao: "Farmacêutico", horasCobertas: 3 })).toBe("cobre 3h sem farmacêutico · horário da loja sem mudança");
    expect(textoDoEfeito({ funcao: "Atendimento", horasCobertas: 2 })).toBe("cobre 2h abaixo do mínimo de atendimento · horário da loja sem mudança");
    expect(textoDoEfeito({ funcao: "Caixa", horasCobertas: 0 })).toBe("não cobre horas sem cobertura · horário da loja sem mudança");
  });
  it("horas reforçadas e lista de contratações simuladas", () => {
    const t = { matricula: "VAGA-1", dia: 5, entrada: 16, saida: 22, iniIntervalo: null, fimIntervalo: null };
    expect([...horasReforcadas([t], 5)]).toEqual([16, 17, 18, 19, 20, 21]);
    expect(horasReforcadas([t], 4).size).toBe(0);
    const lista = contratacoesSimuladas([{ matricula: "VAGA-1", nome: "Vaga 1", funcao: "Farmacêutico", cargaH: 16, vaga: true }, { matricula: "A", nome: "Ana", funcao: "Farmacêutico", cargaH: 44 }], [t], "Farmacêutico");
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ texto: "Farmacêutico · 16h", matricula: "VAGA-1" });
  });
});

describe("texto da sugestão e opções de hora", () => {
  const falta = cob("Farmacêutico", horas(8, 21, (h) => (h >= 19 ? 0 : 1)));
  const cobPorDia = { 4: falta, 5: falta };
  it("faixa das faltas e texto da sugestão", () => {
    expect(faixaDasFaltas(cobPorDia, [4, 5])).toBe("19h às 21h");
    expect(faixaDasFaltas({ 5: cob("F", [[8, 0], [9, 1]]) }, [5])).toBe("às 8h");
    expect(faixaDasFaltas({ 5: cob("F", [[8, 1]]) }, [5])).toBeNull();
    const sugestao = { dias: [4, 5], entra: 16, sai: 22, semFalta: false };
    expect(textoDaSugestao({ sugestao, funcao: "Farmacêutico", coberturaPorDia: cobPorDia })).toBe("Sugestão: 16h–22h na sexta e no sábado cobre as horas sem farmacêutico (19h às 21h).");
    expect(textoDaSugestao({ sugestao, funcao: "Caixa", coberturaPorDia: cobPorDia })).toContain("abaixo do mínimo de caixa");
    expect(textoDaSugestao({ sugestao: { ...sugestao, semFalta: true }, funcao: "Caixa", coberturaPorDia: cobPorDia })).toContain("Nenhuma hora está abaixo do mínimo");
  });
  it("a faixa da sugestão conta só as horas que o turno novo cobre", () => {
    const duas = { 5: cob("Farmacêutico", [[10, 0], [11, 1], [17, 0], [18, 1]]) };
    expect(faixaDasFaltas(duas, [5])).toBe("10h às 17h");
    expect(faixaDasFaltas(duas, [5], { de: 16, ate: 22 })).toBe("às 17h");
    expect(faixaDasFaltas(duas, [5], { de: 12, ate: 16 })).toBeNull();
  });
  it("dias por extenso: intervalos de 3 ou mais e listas", () => {
    expect(diasPorExtenso([0, 1, 2, 3, 4])).toBe("de segunda a sexta");
    expect(diasPorExtenso([4, 5])).toBe("na sexta e no sábado");
    expect(diasPorExtenso([0, 1, 2, 5])).toBe("de segunda a quarta e no sábado");
    expect(diasPorExtenso([1, 3, 5])).toBe("na terça, na quinta e no sábado");
    expect(diasPorExtenso([6])).toBe("no domingo");
  });
  it("opções de hora de 15 em 15 minutos", () => {
    const o = opcoesDeHora(7, 9);
    expect(o.map((x) => x.texto)).toEqual(["07:00", "07:15", "07:30", "07:45", "08:00", "08:15", "08:30", "08:45", "09:00"]);
    expect(o[1].valor).toBe(7.25);
  });
});

describe("turnos sugeridos para as vagas (spec 040)", () => {
  const abas = [0, 1, 2, 3, 4, 5].map((dia) => ({ dia, abre: 8, fecha: 22 }));
  const faltaTarde = (de) => cob("Farmacêutico", horas(8, 21, (h) => (h >= de ? 0 : 1)));
  const todasAsFaltas = (cobDia) => Object.fromEntries(abas.map((a) => [a.dia, cobDia]));

  it("parcial: o menor número de dias com até 6 h por dia, sobre as horas sem cobertura", () => {
    // 12 h por semana = 2 dias de 6 h; falta das 16h às 21h na sexta e no sábado
    const porDia = { ...todasAsFaltas(cob("Farmacêutico", horas(8, 21, 1))), 4: faltaTarde(16), 5: faltaTarde(16) };
    const t = turnosParaVaga({ cargaH: 12, coberturaPorDia: porDia, abas, regra: REGRA });
    expect(t.map((x) => x.dia)).toEqual([4, 5]);
    expect(t.every((x) => x.entrada === 16 && x.saida === 22 && x.iniIntervalo === null)).toBe(true);
  });
  it("as horas semanais dos turnos batem com as da vaga (15 h = 3 dias de 5 h)", () => {
    const t = turnosParaVaga({ cargaH: 15, coberturaPorDia: todasAsFaltas(faltaTarde(14)), abas, regra: REGRA });
    expect(t).toHaveLength(3);
    expect(t.reduce((s, x) => s + (x.saida - x.entrada), 0)).toBe(15);
  });
  it("integral: a jornada cheia da regra nos dias que ela permite, com intervalo", () => {
    const t = turnosParaVaga({ cargaH: 40, coberturaPorDia: todasAsFaltas(faltaTarde(10)), abas, regra: REGRA });
    expect(t).toHaveLength(5);
    expect(t[0].saida - t[0].entrada).toBe(9); // 8 h líquidas + 1 h de intervalo
    expect(t[0].fimIntervalo - t[0].iniIntervalo).toBe(1);
  });
  it("sem falta alguma, começa na abertura do primeiro dia", () => {
    const t = turnosParaVaga({ cargaH: 6, coberturaPorDia: todasAsFaltas(cob("Farmacêutico", horas(8, 21, 1))), abas, regra: REGRA });
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ dia: 0, entrada: 8, saida: 14 });
  });
  it("vaga que não cabe nos dias abertos usa os dias que existem e sobe as horas por dia até o máximo", () => {
    const poucos = [{ dia: 5, abre: 8, fecha: 20 }, { dia: 6, abre: 8, fecha: 14 }];
    const t = turnosParaVaga({ cargaH: 28, coberturaPorDia: {}, abas: poucos, regra: REGRA });
    expect(t.length).toBeLessThanOrEqual(2);
    for (const x of t) expect(x.saida - x.entrada).toBeLessThanOrEqual(9);
  });

  const quadro = [
    { matricula: "A", nome: "Ana", funcao: "Farmacêutico", cargaH: 40 },
    { matricula: "VAGA-1", nome: "Vaga 1", funcao: "Farmacêutico", cargaH: 12, vaga: true },
    { matricula: "VAGA-2", nome: "Vaga 2", funcao: "Farmacêutico", cargaH: 12, vaga: true },
    { matricula: "VAGA-3", nome: "Vaga 3", funcao: "Caixa", cargaH: 12, vaga: true, desligado: true },
  ];
  it("vagas sem turno: só as simuladas e ativas que não têm nenhum", () => {
    expect(vagaSemTurnos(quadro, [{ matricula: "VAGA-1", dia: 0 }]).map((v) => v.matricula)).toEqual(["VAGA-2"]);
  });
  it("`somente` sugere só para uma vaga, contando os turnos que já existem", () => {
    const cobertura = Object.fromEntries(abas.map((a) => [a.dia, [{ funcao: "Farmacêutico", minimo: 1, porHora: horas(8, 21, (h) => (h >= 16 ? 0 : 1)).map(([hora, p]) => cel(hora, p, 1)) }]]));
    const turnosDaAna = abas.map((x) => ({ matricula: "A", dia: x.dia, entrada: 8, saida: 16, iniIntervalo: null, fimIntervalo: null }));
    const so2 = sugerirTurnosDasVagas({ quadro, turnos: turnosDaAna, cobertura, abas, regra: REGRA, somente: "VAGA-2" });
    expect(so2.length).toBeGreaterThan(0);
    expect(so2.every((t) => t.matricula === "VAGA-2")).toBe(true);
  });
  it("duas vagas da mesma função: a segunda cobre o que a primeira deixou", () => {
    const cobertura = Object.fromEntries(abas.map((a) => [a.dia, [{ funcao: "Farmacêutico", minimo: 1, porHora: horas(8, 21, (h) => (h >= 16 ? 0 : 1)).map(([hora, p]) => cel(hora, p, 1)) }]]));
    // Ana cobre das 8h às 16h em todos os dias; sobram 16h–22h por cobrir
    const turnosDaAna = abas.map((x) => ({ matricula: "A", dia: x.dia, entrada: 8, saida: 16, iniIntervalo: null, fimIntervalo: null }));
    const novos = sugerirTurnosDasVagas({ quadro, turnos: turnosDaAna, cobertura, abas, regra: REGRA });
    const v1 = novos.filter((t) => t.matricula === "VAGA-1");
    const v2 = novos.filter((t) => t.matricula === "VAGA-2");
    expect(v1.length).toBeGreaterThan(0);
    expect(v2.length).toBeGreaterThan(0);
    // a primeira cobre 16h–22h em 2 dias; a segunda vai para outros dias que ainda faltam
    const diasV1 = new Set(v1.map((t) => t.dia));
    expect(v2.some((t) => !diasV1.has(t.dia))).toBe(true);
    expect(novos.every((t) => t.matricula !== "VAGA-3")).toBe(true);
  });
});

describe("folga, tirar do dia e avisos (spec 040)", () => {
  const T = (matricula, dia, entrada = 8, saida = 16, ini = null, fim = null) => ({ matricula, dia, entrada, saida, iniIntervalo: ini, fimIntervalo: fim });
  const aba = { dia: 5, abre: 8, fecha: 20 };
  it("turno habitual: o mais repetido nos outros dias; sem histórico, nulo", () => {
    const turnos = [T("A", 0, 8, 16), T("A", 1, 8, 16), T("A", 2, 10, 18), T("A", 5, 7, 11)];
    expect(turnoHabitual(turnos, "A", 5)).toMatchObject({ entrada: 8, saida: 16 });
    expect(turnoHabitual([T("A", 5)], "A", 5)).toBeNull();
    expect(turnoHabitual(turnos, "B", 5)).toBeNull();
  });
  it("folga clicável: o habitual cortado nas horas do dia", () => {
    const turnos = [T("A", 0, 7, 19, 12, 13)];
    expect(novoTurnoNaFolga({ turnos, matricula: "A", dia: 5, aba, regra: REGRA })).toEqual({ matricula: "A", dia: 5, entrada: 8, saida: 19, iniIntervalo: 12, fimIntervalo: 13 });
    expect(novoTurnoNaFolga({ turnos: [T("A", 0, 8, 19, 9, 10)], matricula: "A", dia: 5, aba: { dia: 5, abre: 11, fecha: 20 }, regra: REGRA }).iniIntervalo).toBeNull();
  });
  it("folga sem histórico: a abertura do dia com a jornada diária da regra", () => {
    expect(novoTurnoNaFolga({ turnos: [], matricula: "A", dia: 5, aba, regra: REGRA })).toMatchObject({ entrada: 8, saida: 17, iniIntervalo: 12, fimIntervalo: 13 });
    expect(novoTurnoNaFolga({ turnos: [], matricula: "A", dia: 5, aba: { dia: 5, abre: 8, fecha: 12 }, regra: REGRA }).saida).toBe(12);
  });
  it("tirar do dia remove só o turno daquele dia", () => {
    const turnos = [T("A", 0), T("A", 1), T("B", 1)];
    expect(semTurnoNoDia(turnos, "A", 1).map((t) => [t.matricula, t.dia])).toEqual([["A", 0], ["B", 1]]);
  });
  it("avisos da pessoa: só os dela e sem cobertura", () => {
    const av = {
      erros: [{ matricula: "A", regra: "jornada-semanal", texto: "A: 56h na semana" }, { matricula: "A", regra: "cobertura", texto: "x" }, { matricula: "B", regra: "folgas", texto: "B: 7 dias" }],
      avisos: [{ matricula: "A", regra: "intervalo-descoberto", texto: "A sozinho" }],
    };
    expect(avisosDaPessoa(av, "A")).toEqual(["A: 56h na semana", "A sozinho"]);
    expect(avisosDaPessoa(undefined, "A")).toEqual([]);
  });
});

describe("turnos para gravar", () => {
  it("mantém só os campos que o servidor aceita, com intervalo nulo quando não há", () => {
    expect(turnosParaGravar([{ id: "x", matricula: "A", dia: 1, entrada: 8, saida: 16, extra: 1 }])).toEqual([{ matricula: "A", dia: 1, entrada: 8, saida: 16, iniIntervalo: null, fimIntervalo: null }]);
  });
});

describe("intervalo na escala", () => {
  const eliane = { matricula: "E", dia: 0, entrada: 7, saida: 15, iniIntervalo: 10, fimIntervalo: 11 };
  it("posição do intervalo dentro da barra, em %", () => {
    expect(posicaoDoIntervalo(eliane)).toEqual({ esq: 37.5, larg: 12.5 });
    expect(posicaoDoIntervalo({ ...eliane, iniIntervalo: null, fimIntervalo: null })).toBeNull();
    expect(posicaoDoIntervalo({ ...eliane, iniIntervalo: 6, fimIntervalo: 7 })).toBeNull(); // fora do turno
    expect(posicaoDoIntervalo(null)).toBeNull();
  });
  it("texto do intervalo", () => {
    expect(textoDoIntervalo(eliane)).toBe("10h–11h");
    expect(textoDoIntervalo({ ...eliane, iniIntervalo: 12.5, fimIntervalo: 13.5 })).toBe("12h30–13h30");
    expect(textoDoIntervalo({ ...eliane, iniIntervalo: null })).toBe("");
  });
  it("quem está no intervalo em cada hora, pelo primeiro nome", () => {
    const quadro = [{ matricula: "E", nome: "Eliane Aparecida Garcia" }, { matricula: "O", nome: "Olimpia Barbosa" }];
    const olimpia = { matricula: "O", dia: 0, entrada: 14, saida: 22, iniIntervalo: 17, fimIntervalo: 18 };
    expect(quemEstaEmIntervalo([eliane, olimpia], quadro)).toEqual({ 10: ["Eliane"], 17: ["Olimpia"] });
    expect(quemEstaEmIntervalo([{ ...eliane, iniIntervalo: 10, fimIntervalo: 12 }], quadro)).toEqual({ 10: ["Eliane"], 11: ["Eliane"] });
    expect(quemEstaEmIntervalo([{ ...eliane, iniIntervalo: null, fimIntervalo: null }], quadro)).toEqual({});
  });
});

describe("turnosParaGravar (minutos inteiros, spec 047)", () => {
  it("mantém um horário do Cadastro como 14h38 e arredonda só a fração de minuto", () => {
    const [t] = turnosParaGravar([{ matricula: "A", dia: 0, entrada: 7, saida: 14 + 38 / 60, iniIntervalo: 11.1, fimIntervalo: 12.1, extra: "x" }]);
    expect(t).toEqual({ matricula: "A", dia: 0, entrada: 7, saida: 14 + 38 / 60, iniIntervalo: 11.1, fimIntervalo: 12.1 });
    // 8h24 (8,4) segue exato; fração de minuto some
    expect(turnosParaGravar([{ matricula: "A", dia: 0, entrada: 7, saida: 15.4, iniIntervalo: null, fimIntervalo: null }])[0].saida).toBe(15.4);
    expect(turnosParaGravar([{ matricula: "A", dia: 0, entrada: 9, saida: 9.00001, iniIntervalo: null, fimIntervalo: null }])[0].saida).toBe(9 + 1 / 60);
  });
});

describe("intervalo de até 2 horas não precisa de cobertura (spec 045)", () => {
  const cobBase = { funcao: "Caixa", porHora: [9, 10, 11, 12, 13].map((hora) => ({ hora, pessoas: 0, ok: false, exigido: 1 })) };
  const t = (ini, fim) => ({ matricula: "A", dia: 0, entrada: 9, saida: 14, iniIntervalo: ini, fimIntervalo: fim });
  const pessoas = (ts) => recalcularCobertura(cobBase, ts).porHora.map((c) => c.pessoas);
  it("1 h e 2 h de intervalo contam; 3 h desconta; sem intervalo conta", () => {
    expect(pessoas([t(11, 12)])).toEqual([1, 1, 1, 1, 1]);
    expect(pessoas([t(11, 13)])).toEqual([1, 1, 1, 1, 1]);
    expect(pessoas([t(10, 13)])).toEqual([1, 0, 0, 0, 1]);
    expect(pessoas([t(null, null)])).toEqual([1, 1, 1, 1, 1]);
  });
  it("intervaloSemCobertura: só até 2 horas", () => {
    expect(intervaloSemCobertura(t(11, 12))).toBe(true);
    expect(intervaloSemCobertura(t(11, 13))).toBe(true);
    expect(intervaloSemCobertura(t(11, 13.25))).toBe(false);
    expect(intervaloSemCobertura(t(null, null))).toBe(false);
  });
});

describe("só se contrata integral (spec 044)", () => {
  it("a sugestão do formulário é integral por padrão, com a jornada cheia da regra e até os dias da regra", () => {
    const abas = [0, 1, 2, 3, 4, 5].map((dia) => ({ dia, abre: 8, fecha: 22 }));
    const cob = Object.fromEntries(abas.map((a) => [a.dia, { funcao: "Farmacêutico", porHora: horasDoDia(a).map((hora) => ({ hora, pessoas: 0, ok: false, exigido: 1 })) }]));
    const s = sugerirContratacao({ funcao: "Farmacêutico", coberturaPorDia: cob, abas, regra: { dias: 5, maxDia: 8, teto: 42 } });
    expect(s.tipo).toBe("integral");
    expect(s.cargaH).toBe(40);
    expect(s.dias.length).toBeLessThanOrEqual(5);
  });
});

describe("entrada e saída da contratação com a jornada cheia", () => {
  const r42 = { dias: 5, maxDia: 8.4, teto: 42 };
  const r44 = { dias: 6, maxDia: 8, teto: 44 };
  const grade = opcoesDeHora(7, 22);

  it("a jornada cheia do dia em horas de relógio: 8h24 mais 1 h de intervalo", () => {
    expect(jornadaBrutaDoDia(r42)).toBeCloseTo(9.4, 5);
    expect(jornadaBrutaDoDia(r44)).toBeCloseTo(44 / 6 + 1, 5);
    expect(jornadaBrutaDoDia({ dias: 5, maxDia: 8, teto: 40 })).toBe(9);
  });

  it("a hora mostra os minutos só quando não é cheia", () => {
    expect(horaTxt(12)).toBe("12h");
    expect(horaTxt(21.4)).toBe("21h24");
    expect(horaTxt(7.25)).toBe("7h15");
  });

  it("a saída tem a jornada cheia (12:00 → 21:24) e o campo nunca mostra um horário que não é o valor dele", () => {
    const o = opcoesDeSaida(grade, { entra: 12, sai: 21.4, regra: r42, maxFecha: 22 });
    expect(o.find((x) => Math.round(x.valor * 60) === Math.round(21.4 * 60))).toMatchObject({ texto: "21:24 · jornada cheia" });
    // a grade de 15 em 15 minutos continua lá
    expect(o.some((x) => x.texto === "21:15")).toBe(true);
    // sem repetir valor e em ordem
    const valores = o.map((x) => Math.round(x.valor * 60));
    expect(new Set(valores).size).toBe(valores.length);
    expect(valores).toEqual([...valores].sort((a, b) => a - b));
  });

  it("um valor fora da grade (a saída atual) entra na lista", () => {
    const o = opcoesDeSaida(grade, { entra: 8, sai: 15.1, regra: r42, maxFecha: 22 });
    expect(o.some((x) => x.texto === "15:06")).toBe(true);
    expect(opcoesDeEntrada(grade, 12.1).some((x) => x.texto === "12:06")).toBe(true);
  });

  it("a jornada cheia que passa do fechamento da loja não é oferecida", () => {
    const o = opcoesDeSaida(grade, { entra: 15, sai: 22, regra: r42, maxFecha: 22 });
    expect(o.some((x) => /jornada cheia/.test(x.texto))).toBe(false);
  });

  it("a sugestão escreve a saída com os minutos (12h às 21h24, e não 21h)", () => {
    const sugestao = { entra: 12, sai: 21.4, dias: [0, 1, 2, 5, 6], semFalta: false };
    expect(textoDaSugestao({ sugestao, funcao: "Atendimento", coberturaPorDia: {} })).toContain("12h–21h24");
  });
});

describe("barraDoTurno (a barra não passa da grade)", () => {
  const t = { matricula: "A", dia: 0, entrada: 12.85, saida: 22.25, iniIntervalo: 15, fimIntervalo: 16 };

  it("turno dentro do dia: ocupa o que ocupa, sem aviso", () => {
    const b = barraDoTurno({ entrada: 8, saida: 16, iniIntervalo: 12, fimIntervalo: 13 }, 7, 22);
    expect(b.esq).toBeCloseTo((1 / 15) * 100, 6);
    expect(b.larg).toBeCloseTo((8 / 15) * 100, 6);
    expect(b.antes).toBe(false);
    expect(b.depois).toBe(false);
    expect(b.intervalo.esq).toBeCloseTo(50, 6);
    expect(b.intervalo.larg).toBeCloseTo(12.5, 6);
  });
  it("turno que termina depois de fechar (22h15 numa loja que fecha às 22h) é cortado na borda da grade e avisa", () => {
    const b = barraDoTurno(t, 7, 22);
    expect(b.esq + b.larg).toBeCloseTo(100, 6); // nunca passa de 100%
    expect(b.depois).toBe(true);
    expect(b.antes).toBe(false);
  });
  it("turno que começa antes de abrir é cortado na borda esquerda e avisa", () => {
    const b = barraDoTurno({ entrada: 6.5, saida: 14, iniIntervalo: null, fimIntervalo: null }, 7, 22);
    expect(b.esq).toBe(0);
    expect(b.antes).toBe(true);
    expect(b.larg).toBeCloseTo((7 / 15) * 100, 6);
  });
  it("o intervalo fica na posição certa dentro da barra cortada", () => {
    const b = barraDoTurno(t, 7, 22);
    const comprimento = 22 - 12.85;
    expect(b.intervalo.esq).toBeCloseTo(((15 - 12.85) / comprimento) * 100, 6);
    expect(b.intervalo.larg).toBeCloseTo((1 / comprimento) * 100, 6);
  });
  it("sem turno ou sem intervalo, devolve o que dá", () => {
    expect(barraDoTurno(null, 7, 22)).toBeNull();
    expect(barraDoTurno({ entrada: 8, saida: 12, iniIntervalo: null, fimIntervalo: null }, 7, 22).intervalo).toBeNull();
  });
  it("turno todo fora do dia não desenha barra", () => {
    expect(barraDoTurno({ entrada: 23, saida: 24, iniIntervalo: null, fimIntervalo: null }, 7, 22).larg).toBe(0);
  });
});

describe("duração do turno em horas e minutos", () => {
  it("8,4 horas aparece como 8h24, e hora cheia como 8h", async () => {
    const { duracaoDoTurno, horasLiquidasDoTurno } = await import("./escala-regras.js");
    const t = { entrada: 7, saida: 16.4, iniIntervalo: 12, fimIntervalo: 13 };
    expect(horasLiquidasDoTurno(t)).toBe(8.4);
    expect(duracaoDoTurno(t)).toBe("8h24");
    expect(duracaoDoTurno({ entrada: 8, saida: 17, iniIntervalo: 12, fimIntervalo: 13 })).toBe("8h");
  });
});
