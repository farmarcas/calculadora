// Regras puras do assistente "Criar escala do mês" (sem React, sem rede).
import { CARGOS, REGIMES, diasDoMes, nomeDoMes } from "../util.js";

export const PASSOS = ["Mês e nome", "Equipe", "Folgas", "Ausências"];
export const TIPOS_AUSENCIA = [
  { id: "ferias", rotulo: "Férias" },
  { id: "atestado", rotulo: "Atestado" },
  { id: "outro", rotulo: "Outro" },
];
export const rotuloDoTipo = (id) => TIPOS_AUSENCIA.find((t) => t.id === id)?.rotulo ?? "Outro";
// Valor nulo = sem dia fixo: a folga vai mudando de dia durante o mês (o servidor escolhe os dias de menos venda e mais gente).
// Regime que vem marcado para todo mundo ao montar a equipe (a pessoa troca quando for outro).
export const REGIME_PADRAO = "5x2_42h";
export const SEM_DIA_FIXO = null;
export const DIAS_DE_FOLGA = [
  [1, "Segunda"],
  [2, "Terça"],
  [3, "Quarta"],
  [4, "Quinta"],
  [5, "Sexta"],
];

const dois = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getUTCFullYear()}-${dois(d.getUTCMonth() + 1)}-${dois(d.getUTCDate())}`;
const somaDias = (txt, n) => {
  const [a, m, d] = txt.split("-").map(Number);
  return iso(new Date(Date.UTC(a, m - 1, d + n)));
};

// ---------- Mês, nome e datas ----------

// O mês atual e os 5 seguintes, como "AAAA-MM" com rótulo.
export const mesesDisponiveis = (hoje = new Date(), quantidade = 6) =>
  Array.from({ length: quantidade }, (_, k) => {
    const d = new Date(Date.UTC(hoje.getFullYear(), hoje.getMonth() + k, 1));
    const mes = `${d.getUTCFullYear()}-${dois(d.getUTCMonth() + 1)}`;
    return { mes, rotulo: nomeDoMes(mes) };
  });
// Quem abre o assistente quase sempre monta o mês que vem.
export const mesPadrao = (hoje = new Date()) => mesesDisponiveis(hoje)[1].mes;

export const primeiroDia = (mes) => `${mes}-01`;
export const ultimoDia = (mes) => {
  const dias = diasDoMes(mes);
  return dias[dias.length - 1].data;
};
export const mesDaData = (data) => data.slice(0, 7);

// ---------- Equipe ----------

export const regimeValido = (r) => {
  if (REGIMES.some((x) => x.id === r)) return r;
  const norm = String(r ?? "").toLowerCase().replace(/\s+/g, "_");
  return REGIMES.find((x) => x.id === norm)?.id ?? REGIME_PADRAO;
};
export const cargoValido = (c) => (CARGOS.includes(c) ? c : "Atendente");

// Pessoa do assistente a partir de um item da equipe da loja. A ordem inicial é a que o servidor mandou (por horário de entrada).
export const pessoaDaEquipe = (f) => ({
  id: f.id,
  nome: f.nome,
  matricula: f.matricula ?? "",
  cargo: cargoValido(f.cargo),
  entrada: typeof f.entrada === "number" ? f.entrada : null,
  // Todo mundo entra com o regime padrão (5x2 42h); quem for de outro regime a pessoa troca na lista.
  regime: REGIME_PADRAO,
  dentro: true,
  fora: false,
  // O normal é não ter dia fixo: a folga vai girando pela semana. O dia fixo é a exceção, escolhida pela pessoa.
  folga: SEM_DIA_FIXO,
  ultimoDomingo: null,
  ausencias: [],
});

// 8.5 → "08:30"
export const horaDecimal = (h) => {
  if (typeof h !== "number") return "";
  const m = Math.round(h * 60);
  return `${dois(Math.floor(m / 60))}:${dois(m % 60)}`;
};

export const naEscala = (pessoas) => pessoas.filter((p) => p.dentro && !p.fora);
export const foraDaEscala = (pessoas) => pessoas.filter((p) => p.fora);

export const mover = (lista, de, para) => {
  if (de === para || de < 0 || para < 0 || de >= lista.length || para >= lista.length) return lista;
  const r = lista.slice();
  const [x] = r.splice(de, 1);
  r.splice(para, 0, x);
  return r;
};
// Sobe ou desce uma pessoa (por id) um lugar entre as visíveis; as removidas não contam.
export const moverUm = (pessoas, id, delta) => {
  const visiveis = pessoas.filter((p) => !p.fora);
  const i = visiveis.findIndex((p) => p.id === id);
  const alvo = visiveis[i + delta];
  if (i < 0 || !alvo) return pessoas;
  return mover(pessoas, pessoas.findIndex((p) => p.id === id), pessoas.findIndex((p) => p.id === alvo.id));
};
// Arrastar: leva a pessoa `de` para a posição que a pessoa `para` ocupa.
export const moverParaOLugarDe = (pessoas, deId, paraId) => mover(pessoas, pessoas.findIndex((p) => p.id === deId), pessoas.findIndex((p) => p.id === paraId));
export const atualizar = (pessoas, id, mudanca) => pessoas.map((p) => (p.id === id ? { ...p, ...mudanca } : p));
export const remover = (pessoas, id) => atualizar(pessoas, id, { fora: true, dentro: false });
export const trazerDeVolta = (pessoas, id) => atualizar(pessoas, id, { fora: false, dentro: true });

// ---------- Folgas e domingos ----------


// Quantas folgas fixas caem em cada dia da semana (índice 0 = domingo).
export const folgasPorDia = (pessoas) => {
  const r = [0, 0, 0, 0, 0, 0, 0];
  for (const p of naEscala(pessoas)) if (typeof p.folga === "number" && p.folga >= 0 && p.folga <= 6) r[p.folga] += 1;
  return r;
};

// Os 3 dias de menor venda entre segunda e sexta, para destacar no gráfico.
export const diasFracos = (vendaPorDow = []) => {
  const uteis = [1, 2, 3, 4, 5].filter((d) => typeof vendaPorDow[d] === "number");
  return new Set(uteis.sort((a, b) => vendaPorDow[a] - vendaPorDow[b] || a - b).slice(0, 3));
};

// Valor da venda para o gráfico: em mil reais quando o número é grande.
export const vendaCurta = (v, maximo) => {
  if (typeof v !== "number") return "—";
  const n = maximo >= 1000 ? v / 1000 : v;
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 1 });
};

export const domingosDoMes = (mes) => diasDoMes(mes).filter((d) => d.dow === 0).map((d) => d.data);

// Os 4 domingos que terminam na véspera do início da escala (do mais antigo ao mais recente).
export const domingosAnteriores = (inicio, quantidade = 4) => {
  const [a, m, d] = inicio.split("-").map(Number);
  const base = new Date(Date.UTC(a, m - 1, d - 1));
  base.setUTCDate(base.getUTCDate() - base.getUTCDay());
  return Array.from({ length: quantidade }, (_, k) => iso(new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() - 7 * (quantidade - 1 - k)))));
};

// Último domingo de folga de cada pessoa. Com os domingos equilibrados, as pessoas se espalham pelos 3 domingos mais recentes
// (um terço de folga em cada); sem isso vale o que cada uma escolheu.
export const ultimoDomingoEfetivo = (pessoa, posicao, anteriores, equilibrar) => {
  if (equilibrar) return anteriores[anteriores.length - 3 + (posicao % 3)] ?? anteriores[anteriores.length - 1];
  return pessoa.ultimoDomingo ?? anteriores[anteriores.length - 1];
};

// Quem trabalha em cada domingo do mês. Cada pessoa folga um domingo a cada três, a partir da última folga.
export const contarDomingos = (pessoas, mes, inicio, equilibrar) => {
  const ativas = naEscala(pessoas);
  const anteriores = domingosAnteriores(inicio);
  const domingos = domingosDoMes(mes);
  const folgas = new Set();
  ativas.forEach((p, i) => {
    const ultimo = ultimoDomingoEfetivo(p, i, anteriores, equilibrar);
    for (let k = 1; k <= 6; k++) folgas.add(`${i}|${somaDias(ultimo, 21 * k)}`);
  });
  return domingos.map((data) => {
    const folgam = ativas.filter((_, i) => folgas.has(`${i}|${data}`)).length;
    const trabalham = ativas.length - folgam;
    return { data, trabalham, total: ativas.length, pct: ativas.length ? Math.round((100 * trabalham) / ativas.length) : 0 };
  });
};

// ---------- Ausências ----------

export const ausenciaVazia = (mes) => ({ tipo: "ferias", inicio: `${mes}-01`, fim: `${mes}-01`, motivo: "", contaNaCobertura: false });

export const erroDaAusencia = (a) => {
  if (!a.inicio || !a.fim) return "Informe o período: a data inicial e a final.";
  if (a.fim < a.inicio) return "A data final não pode ser antes da inicial.";
  return null;
};
export const periodoCurto = (a) => {
  const f = (v) => `${v.slice(8, 10)}/${v.slice(5, 7)}`;
  return a.inicio === a.fim ? f(a.inicio) : `${f(a.inicio)} a ${f(a.fim)}`;
};
export const totalDeAusencias = (pessoas) => naEscala(pessoas).reduce((n, p) => n + p.ausencias.length, 0);

// ---------- Passos e envio ----------

// Mensagem de bloqueio do passo (ou null quando pode continuar).
export const validarPasso = (passo, e) => {
  if (passo === 1) {
    if (!e.nome || e.nome.trim().length < 2) return "Dê um nome para a escala, com pelo menos 2 letras.";
    if (e.nome.trim().length > 80) return "O nome da escala pode ter até 80 letras.";
    if (!e.inicio || mesDaData(e.inicio) !== e.mes) return "A data de início precisa estar dentro do mês escolhido.";
  }
  if (passo === 2 && naEscala(e.pessoas).length === 0) return "Marque pelo menos uma pessoa para continuar.";
  return null;
};

// Corpo do POST /escalas. A ordem das pessoas é a ordem de entrada.
export const montarCorpo = ({ lojaId, nome, mes, inicio, modo, pessoas, equilibrar }) => {
  const anteriores = domingosAnteriores(inicio);
  return {
    lojaId,
    nome: nome.trim(),
    mes,
    inicio,
    modo,
    pessoas: naEscala(pessoas).map((p, i) => ({
      funcionarioId: p.id,
      cargo: p.cargo,
      regime: p.regime,
      folgaFixaDow: p.folga,
      ultimoDomingoFolga: ultimoDomingoEfetivo(p, i, anteriores, equilibrar),
      equilibrarDomingos: equilibrar,
      ausencias: p.ausencias.map((a) => ({ tipo: a.tipo, inicio: a.inicio, fim: a.fim, motivo: (a.motivo ?? "").trim(), contaNaCobertura: !!a.contaNaCobertura })),
    })),
  };
};
