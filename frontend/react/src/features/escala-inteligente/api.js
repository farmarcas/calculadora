// Chamadas da Escala Inteligente (spec 066). Contrato: specs/066-escala-inteligente/contracts/api.md.
import { api } from "../../api/client.js";

const j = (body) => ({ method: "POST", body });

export const listarEscalas = ({ lojaId, status, q } = {}) => {
  const p = new URLSearchParams();
  if (lojaId) p.set("lojaId", lojaId);
  if (status) p.set("status", status);
  if (q) p.set("q", q);
  const s = p.toString();
  return api(`/escalas${s ? `?${s}` : ""}`);
};
export const sugestaoDeFolgas = (lojaId) => api(`/escalas/sugestao-folgas?lojaId=${lojaId}`);
export const criarEscala = (corpo) => api("/escalas", j(corpo));
export const obterEscala = (id) => api(`/escalas/${id}`);
export const excluirEscala = (id) => api(`/escalas/${id}`, { method: "DELETE" });
// `codigos` (opcional) simula horários novos de turnos sem gravar: [{ codigo, entrada, saidaAlmoco, volta, saida }].
export const analisarEscala = (id, celulas, codigos) => api(`/escalas/${id}/analisar`, j({ ...(celulas ? { celulas } : {}), ...(codigos ? { codigos } : {}) }));
export const ajustarCelula = (id, { pessoaId, dia, codigo, escopo }) =>
  api(`/escalas/${id}/celulas`, { method: "PATCH", body: { pessoaId, dia, codigo, escopo } });
export const moverHorarios = (id, pessoaId, dia, horarios) =>
  api(`/escalas/${id}/pessoas/${pessoaId}/dias/${dia}/horarios`, { method: "PUT", body: horarios });
export const corrigirDescanso = (id, pessoaId, dia) => api(`/escalas/${id}/corrigir`, j({ pessoaId, dia }));
export const desfazerAjuste = (id) => api(`/escalas/${id}/desfazer`, j({}));
export const limparAjustes = (id) => api(`/escalas/${id}/limpar-ajustes`, j({}));
export const criarCodigoDeTurno = (id, codigo) => api(`/escalas/${id}/codigos-turno`, j(codigo));
export const alterarCodigoDeTurno = (id, codigo, dados) =>
  api(`/escalas/${id}/codigos-turno/${encodeURIComponent(codigo)}`, { method: "PATCH", body: dados });
export const excluirCodigoDeTurno = (id, codigo) =>
  api(`/escalas/${id}/codigos-turno/${encodeURIComponent(codigo)}`, { method: "DELETE" });
export const duplicarEscala = (id) => api(`/escalas/${id}/duplicar`, j({}));
export const agendarEscala = (id) => api(`/escalas/${id}/agendar`, j({}));
export const desagendarEscala = (id) => api(`/escalas/${id}/desagendar`, j({}));
export const publicarEscala = (id) => api(`/escalas/${id}/publicar`, j({}));
export const visaoDoDia = (id, data) => api(`/escalas/${id}/dia/${data}`);
// Equipe da loja: o cadastro de funcionários que já existe.
export const equipeDaLoja = (lojaId) => api(`/funcionarios?lojaId=${lojaId}&limit=200`);
