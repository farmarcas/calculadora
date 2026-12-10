// Textos e formatos da tela "Escala do mês" (puros).
import { NOME_DIA, hhmm, turnoDaCelula } from "../util.js";

const NOME_MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// "2027-07", 15 → "quarta, 15 de julho"
export const descricaoDoDia = (mes, dia) => {
  const [a, m] = mes.split("-").map(Number);
  const dow = new Date(Date.UTC(a, m - 1, dia)).getUTCDay();
  return `${NOME_DIA[dow]}, ${dia} de ${NOME_MES[m - 1]}`;
};
export const primeiraMaiuscula = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

export const rotuloDoTurno = (codigo) => (codigo === "F" ? "Folga" : codigo === "AUS" ? "Ausência" : codigo === "" ? "Sem turno" : `Turno ${codigo}`);

// "06:50–15:10" (entrada e saída), ou o texto de descanso.
export const faixaDeHorario = (turno) => (turno ? `${hhmm(turno.entrada)}–${hhmm(turno.saida)}` : "");
export const horarioDaOpcao = (codigo, codigos) => {
  if (codigo === "F") return "Dia de descanso";
  const c = codigos.find((x) => x.codigo === codigo);
  return c ? faixaDeHorario(c) : "";
};
export const horarioDaCelula = (celula, codigos) => (celula?.codigo === "F" ? "Dia de descanso" : celula?.codigo === "AUS" ? "Ausência" : faixaDeHorario(turnoDaCelula(celula, codigos)));

// Dia da "Visão do dia" aberta pelo botão do topo: hoje, se estiver no mês; senão o dia 1.
export const diaParaAVisao = (mes, hojeISO) => (hojeISO?.startsWith(`${mes}-`) ? hojeISO : `${mes}-01`);

// Resumo de uma pessoa na lista do celular.
export const resumoDaPessoa = (diasDoMesLista, celulasDaPessoa, codigos, ehTrabalho) => {
  let trabalho = 0;
  let folgas = 0;
  let ausencias = 0;
  for (const d of diasDoMesLista) {
    const c = celulasDaPessoa?.[d.n]?.codigo ?? "";
    if (c === "F") folgas++;
    else if (c === "AUS") ausencias++;
    else if (ehTrabalho(c, codigos)) trabalho++;
  }
  return `${plural(trabalho, "dia de trabalho", "dias de trabalho")} · ${plural(folgas, "folga", "folgas")} · ${plural(ausencias, "ausência", "ausências")}`;
};
