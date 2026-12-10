// Regras puras da lista "Minhas escalas" (sem React, sem rede).
import { dataBR } from "../util.js";

export const STATUS_DA_LISTA = [
  ["todos", "Todos"],
  ["rascunho", "Rascunho"],
  ["agendada", "Agendada"],
  ["ativa", "Ativa"],
  ["encerrada", "Encerrada"],
];

const semAcento = (t) => (t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Busca por nome (ou loja) e filtro por status. Os dois se combinam.
export const filtrarEscalas = (itens, { q = "", status = "todos" } = {}) => {
  const termo = semAcento(q.trim());
  return itens.filter((e) => (status === "todos" || e.status === status) && (!termo || semAcento(`${e.nome} ${e.lojaNome ?? ""}`).includes(termo)));
};

const dois = (n) => String(n).padStart(2, "0");
const hora = (d) => `${dois(d.getHours())}:${dois(d.getMinutes())}`;
const diaCivil = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

// "Hoje, 10:42", "Ontem, 17:08" ou "03/11/2026".
export const ultimaAlteracao = (iso, agora = new Date()) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const dias = Math.round((diaCivil(agora) - diaCivil(d)) / 86400000);
  if (dias === 0) return `Hoje, ${hora(d)}`;
  if (dias === 1) return `Ontem, ${hora(d)}`;
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()}`;
};

// Só uma escala agendada pode ser desagendada.
export const podeDesagendar = (e, podeEscrever) => podeEscrever && e.status === "agendada";

export const nomeDaLoja = (e, lojas = []) => e.lojaNome || lojas.find((l) => l.id === e.lojaId)?.nome || "—";

const ROTULO_STATUS = { rascunho: "Rascunho", agendada: "Agendada", ativa: "Ativa", encerrada: "Encerrada" };

// CSV para abrir no Excel em português: separador ";" e aspas duplicadas dentro do texto.
export const gerarCsv = (itens, lojas = [], agora = new Date()) => {
  const celula = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const linhas = [["Nome da escala", "Loja", "Início", "Fim", "Status", "Última alteração"]];
  for (const e of itens) linhas.push([e.nome, nomeDaLoja(e, lojas), dataBR(e.inicio), dataBR(e.fim), ROTULO_STATUS[e.status] ?? e.status, ultimaAlteracao(e.atualizadoEm, agora)]);
  return linhas.map((l) => l.map(celula).join(";")).join("\r\n");
};

export const nomeDoArquivoCsv = (agora = new Date()) => `escalas-${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}.csv`;

export const textoDeContagem = (mostradas, total) => `Mostrando ${mostradas} de ${total} ${total === 1 ? "escala" : "escalas"}`;
