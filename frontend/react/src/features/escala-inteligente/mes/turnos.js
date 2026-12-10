// Tabelas de horários (semana, sábado, domingo): listas, sugestão de código e validação do formulário.
import { duracao, hhmm, minutosDe } from "../util.js";

// Limites de validação de um turno, em minutos. Hoje são fixos aqui; a convenção coletiva pode alterá-los
// (e o servidor também valida intervalo e jornada pelos parâmetros com vigência: a mensagem dele aparece se ele recusar).
export const LIMITES_DO_TURNO = {
  intervaloMinimo: 30, // volta − saída para o almoço
  jornadaSeguidaMaxima: 360, // entrada até a saída para o almoço (6 h)
  horarioMaximo: 1800, // 30:00, turnos que passam da meia-noite
};
// Janela da faixa visual: 07h às 23h.
export const JANELA_DA_FAIXA = { inicio: 420, fim: 1380 };

export const TABELAS = [
  { tipo: "semana", titulo: "Horários de semana", abaNome: "Semana", nomeCurto: "semana", prefixo: "", exemplo: "5", dica: "Use um número, como 5" },
  { tipo: "sabado", titulo: "Horários de sábado", abaNome: "Sábado", nomeCurto: "sábado", prefixo: "S", exemplo: "S4", dica: "Use S e um número, como S4" },
  { tipo: "domingo", titulo: "Horários de domingo", abaNome: "Domingo", nomeCurto: "domingo", prefixo: "D", exemplo: "D3", dica: "Use D e um número, como D3" },
];
const REGRA_DO_CODIGO = { semana: /^\d{1,2}$/, sabado: /^S\d{1,2}$/, domingo: /^D\d{1,2}$/ };
const numero = (c) => Number(String(c).replace(/\D/g, "")) || 0;

export const codigosDoTipo = (codigos, tipo) => codigos.filter((c) => c.tipo === tipo).sort((a, b) => numero(a.codigo) - numero(b.codigo));

export const proximoCodigo = (tipo, codigos) => {
  const prefixo = TABELAS.find((t) => t.tipo === tipo)?.prefixo ?? "";
  const maior = Math.max(0, ...codigosDoTipo(codigos, tipo).map((c) => numero(c.codigo)));
  return `${prefixo}${maior + 1}`;
};

const CAMPOS_DE_HORA = [
  ["entrada", "Entrada"],
  ["saidaAlmoco", "Saída para o almoço"],
  ["volta", "Volta do almoço"],
  ["saida", "Saída"],
];
export { CAMPOS_DE_HORA };

export const formularioDoTurno = (tipo, codigos, existente = null) =>
  existente
    ? { codigo: existente.codigo, entrada: hhmm(existente.entrada), saidaAlmoco: hhmm(existente.saidaAlmoco), volta: hhmm(existente.volta), saida: hhmm(existente.saida) }
    : { codigo: proximoCodigo(tipo, codigos), entrada: "", saidaAlmoco: "", volta: "", saida: "" };

// Valida o formulário (campos em HH:MM) e devolve { erros, corpo }; `corpo` (em minutos, como a API pede) só vem sem erros.
export const validarTurno = ({ tipo, form, codigos, emEdicao, estendido = false }) => {
  const erros = {};
  const codigo = String(form.codigo ?? "").trim().toUpperCase();
  const regra = TABELAS.find((t) => t.tipo === tipo);
  if (!REGRA_DO_CODIGO[tipo].test(codigo)) erros.codigo = regra.dica;
  else if (!emEdicao && codigos.some((c) => c.codigo === codigo)) erros.codigo = `Já existe o turno ${codigo}`;
  const m = {};
  let vazio = false;
  for (const [campo] of CAMPOS_DE_HORA) {
    const txt = String(form[campo] ?? "").trim();
    m[campo] = minutosDe(txt);
    if (txt === "") vazio = true;
    else if (m[campo] === null) erros[campo] = "Use o formato HH:MM, como 06:50";
    else if (m[campo] > LIMITES_DO_TURNO.horarioMaximo) erros[campo] = "O máximo é 30:00";
  }
  if (vazio) erros.preencher = "Preencha os quatro horários.";
  if (!Object.keys(erros).length) {
    const { entrada, saidaAlmoco, volta, saida } = m;
    if (!(entrada < saidaAlmoco && saidaAlmoco < volta && volta < saida)) erros.ordem = "Os horários precisam estar em ordem: entrada, saída para o almoço, volta e saída.";
    else if (volta - saidaAlmoco < LIMITES_DO_TURNO.intervaloMinimo) erros.intervalo = `O intervalo precisa ter pelo menos ${LIMITES_DO_TURNO.intervaloMinimo} minutos.`;
    else if (saidaAlmoco - entrada > LIMITES_DO_TURNO.jornadaSeguidaMaxima) erros.jornada = `Depois de ${duracao(LIMITES_DO_TURNO.jornadaSeguidaMaxima)} seguidas é preciso parar para o intervalo.`;
  }
  if (Object.keys(erros).length) return { erros, corpo: null };
  return { erros, corpo: { tipo, codigo, entrada: m.entrada, saidaAlmoco: m.saidaAlmoco, volta: m.volta, saida: m.saida, estendido } };
};

export const mensagemDeErroDoTurno = (erro, codigo) => {
  if (erro?.code === "TURNO_EM_USO") return `O turno ${codigo} está em uso na grade. Troque as pessoas de turno antes de excluir.`;
  return mensagemDeErro(erro);
};

// Mensagem amigável para qualquer erro da API desta tela.
export const mensagemDeErro = (erro) => {
  if (erro?.code === "ESCALA_FECHADA") return "Esta escala já está ativa ou encerrada e não pode ser alterada.";
  if (erro?.code === "SEM_AJUSTES") return "Não há ajustes para desfazer.";
  return erro?.message || "Algo deu errado. Tente de novo.";
};

// Primeira mensagem de uma validação, para mostrar uma só na linha (a ordem importa: preencher, formato, ordem, intervalo, jornada).
export const primeiraMensagem = (erros) => {
  for (const k of ["preencher", "entrada", "saidaAlmoco", "volta", "saida", "ordem", "intervalo", "jornada", "codigo"]) if (erros[k]) return erros[k];
  return null;
};

const completo = (t) => t && [t.entrada, t.saidaAlmoco, t.volta, t.saida].every((v) => Number.isInteger(v));
const emOrdem = (t) => completo(t) && t.entrada < t.saidaAlmoco && t.saidaAlmoco < t.volta && t.volta < t.saida;

// Carga do dia: (saída para o almoço − entrada) + (saída − volta). Intervalo: volta − saída para o almoço. Null se a ordem estiver quebrada.
export const cargaDoDia = (t) => (emOrdem(t) ? t.saidaAlmoco - t.entrada + (t.saida - t.volta) : null);
export const intervaloDoTurno = (t) => (emOrdem(t) ? t.volta - t.saidaAlmoco : null);
export const textoDeDuracao = (m) => (m === null || m === undefined ? "—" : duracao(m));

// Texto lido pelo leitor de tela na faixa: "08:00 a 12:00 e 13:00 a 16:20".
export const descricaoDaFaixa = (t) => (completo(t) ? `${hhmm(t.entrada)} a ${hhmm(t.saidaAlmoco)} e ${hhmm(t.volta)} a ${hhmm(t.saida)}` : "Horários incompletos");

// Blocos de trabalho da faixa em % da janela 07h–23h: [{ esquerda, largura }]. O espaço entre eles é o almoço.
export const blocosDaFaixa = (t, janela = JANELA_DA_FAIXA) => {
  if (!emOrdem(t)) return [];
  const total = janela.fim - janela.inicio;
  const pct = (m) => ((Math.min(Math.max(m, janela.inicio), janela.fim) - janela.inicio) / total) * 100;
  return [[t.entrada, t.saidaAlmoco], [t.volta, t.saida]]
    .map(([a, b]) => ({ esquerda: pct(a), largura: pct(b) - pct(a) }))
    .filter((b) => b.largura > 0);
};

// Uso de cada código na grade do mês: { [codigo]: { pessoas, dias } }, a partir de escala.celulas.
export const usoPorCodigo = (celulas) => {
  const quem = {};
  const uso = {};
  for (const c of celulas ?? []) {
    if (!c.codigo) continue;
    (quem[c.codigo] ??= new Set()).add(c.pessoaId);
    (uso[c.codigo] ??= { pessoas: 0, dias: 0 }).dias += 1;
  }
  for (const [codigo, set] of Object.entries(quem)) uso[codigo].pessoas = set.size;
  return uso;
};
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
export const textoDeUso = (uso) => (uso?.dias ? `${plural(uso.pessoas, "pessoa", "pessoas")} · ${plural(uso.dias, "dia", "dias")}` : "Sem uso");

// Motivo de não poder excluir (turno em uso na grade) ou null quando está livre.
export const motivoDeNaoExcluir = (codigo, uso) =>
  uso?.dias ? `Não dá para excluir o turno ${codigo}: está em ${plural(uso.dias, "dia", "dias")} da grade. Troque as pessoas de turno antes.` : null;

export const mudouHorarios = (antigo, corpo) => !antigo || ["entrada", "saidaAlmoco", "volta", "saida"].some((k) => antigo[k] !== corpo[k]);

const descansos = (analise) => (analise?.geral?.achados ?? []).filter((a) => a.tipo === "descanso").length;
// Prévia do impacto de salvar um turno: dias da grade que mudam e descansos novos abaixo de 11 h (comparando as duas análises).
export const resumoDaPrevia = ({ analiseAtual, analiseNova, dias }) => {
  const novos = Math.max(0, descansos(analiseNova) - descansos(analiseAtual));
  return {
    dias,
    novos,
    tom: novos > 0 ? "atencao" : "ok",
    textoDias: dias > 0 ? `${plural(dias, "dia da grade muda", "dias da grade mudam")} de horário.` : "Nenhum dia da grade usa este turno ainda.",
    textoDescanso: novos > 0 ? `Atenção: ${novos === 1 ? "surgiu 1 descanso menor" : `surgiram ${novos} descansos menores`} que 11 h.` : "Nenhum descanso novo ficou abaixo de 11 h.",
  };
};

// Turno que passa das 24h (até 30:00) não cabe em <input type="time">: a edição usa campo de texto HH:MM.
export const usaCampoDeTexto = (t) => !!t && [t.entrada, t.saidaAlmoco, t.volta, t.saida].some((v) => v >= 1440);
