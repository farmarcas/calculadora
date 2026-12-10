// Regras puras da faixa de qualidade e dos destaques da grade (sem React, sem rede).
// A análise em si vem do servidor; aqui só escolhemos o recorte (cargos na grade), contamos e marcamos células.
import { CARGOS, NOME_DIA, ROTULO_ACHADO, achadosPorCelula, ehTrabalho } from "../util.js";

// Os cartões da faixa: 3 erros e 6 avisos, nesta ordem. `gravidade` é a de partida; se o servidor mandar outra
// (o farmacêutico pode ser aviso, conforme o parâmetro da rede), vale a que veio.
export const CARTOES = [
  { tipo: "descanso", gravidade: "erro" },
  { tipo: "farmaceutico", gravidade: "erro" },
  { tipo: "intervalo", gravidade: "erro" },
  { tipo: "falta", gravidade: "aviso" },
  { tipo: "folgaFixa", gravidade: "aviso" },
  { tipo: "domingoSeguido", gravidade: "aviso" },
  { tipo: "domingosDesbalanceados", gravidade: "aviso" },
  { tipo: "domingoFeminino", gravidade: "aviso" },
  { tipo: "horarioRepetido", gravidade: "aviso" },
];

// Texto curto de cada achado, para a leitura em voz alta da célula ("erro de descanso").
const NOME_CURTO = {
  descanso: "descanso entre turnos",
  farmaceutico: "hora sem farmacêutico",
  intervalo: "intervalo",
  falta: "falta de gente",
  folgaFixa: "folga fixa fora do dia",
  domingoSeguido: "domingo seguido",
  domingosDesbalanceados: "domingos desbalanceados",
  domingoFeminino: "domingo seguido sem folga quinzenal",
  horarioRepetido: "mesmo horário repetido",
  repouso: "menos folgas que o repouso",
};

export const contagemPorCargo = (pessoas) => {
  const r = {};
  for (const p of pessoas) r[p.cargo] = (r[p.cargo] ?? 0) + 1;
  return r;
};

// Aba que mostra todos os funcionários juntos (vem antes das abas por cargo).
export const ABA_TODOS = "Todos";

// Primeira aba: "Todos" quando há mais de um cargo; com um cargo só, esse cargo.
export const abaInicial = (contagem) => {
  const comGente = CARGOS.filter((c) => (contagem[c] ?? 0) > 0);
  return comGente.length > 1 ? ABA_TODOS : (comGente[0] ?? CARGOS[0]);
};

// Cargos visíveis: todos na aba "Todos"; no resto, o da aba (e os marcados em "Cargos na grade", se o filtro estiver ligado).
export const cargosNaGrade = (aba, extras = {}) => (aba === ABA_TODOS ? [...CARGOS] : CARGOS.filter((c) => c === aba || extras[c]));

// Pessoas da grade: só os cargos visíveis, na ordem do cargo e depois na ordem da equipe.
export const pessoasDaGrade = (pessoas, cargos) =>
  pessoas
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => cargos.includes(p.cargo))
    .sort((a, b) => CARGOS.indexOf(a.p.cargo) - CARGOS.indexOf(b.p.cargo) || a.i - b.i)
    .map(({ p }) => p);

// Faixa de separação por cargo na aba "Todos": devolve { cargo, total } na primeira pessoa de cada cargo (a lista já vem ordenada por cargo).
export const inicioDeGrupo = (pessoas, i) => {
  const p = pessoas[i];
  if (!p || (i > 0 && pessoas[i - 1].cargo === p.cargo)) return null;
  return { cargo: p.cargo, total: pessoas.filter((x) => x.cargo === p.cargo).length };
};

const mediaPonderada = (valores, pesos) => {
  const total = pesos.reduce((s, x) => s + x, 0) || 1;
  return valores.reduce((s, v, i) => s + v * pesos[i], 0) / total;
};

// Recorte da análise para os cargos na grade: { nota, notasDia, achados }.
// Um cargo: o do servidor. Todos os cargos: o da loja. Vários: junta os achados e tira a média ponderada pelo número de pessoas.
export const analiseDosCargos = (analise, cargos) => {
  const porCargo = analise?.porCargo ?? {};
  const existentes = cargos.filter((c) => porCargo[c]);
  if (!existentes.length) return { nota: 100, notasDia: [], achados: [] };
  if (existentes.length === Object.keys(porCargo).length) {
    const { nota, notasDia, achados } = analise.geral;
    return { nota, notasDia, achados };
  }
  if (existentes.length === 1) {
    const { nota, notasDia, achados } = porCargo[existentes[0]];
    return { nota, notasDia, achados };
  }
  const grupos = existentes.map((c) => porCargo[c]);
  const pesos = grupos.map((g) => g.pessoas ?? 1);
  const dias = Math.max(...grupos.map((g) => g.notasDia.length));
  return {
    nota: Math.round(mediaPonderada(grupos.map((g) => g.nota), pesos)),
    notasDia: Array.from({ length: dias }, (_, k) => Math.round(mediaPonderada(grupos.map((g) => g.notasDia[k] ?? 100), pesos))),
    achados: grupos.flatMap((g) => g.achados),
  };
};

// Um achado de horário repetido só conta na primeira marcação de cada sequência; os demais são dias da mesma sequência.
export const contaComoCaso = (a) => a.tipo !== "horarioRepetido" || a.contaNaNota !== false;

export const cartoesDeQualidade = (achados) =>
  CARTOES.map(({ tipo, gravidade }) => {
    const doTipo = achados.filter((a) => a.tipo === tipo);
    return { tipo, rotulo: ROTULO_ACHADO[tipo], gravidade: doTipo[0]?.gravidade ?? gravidade, n: doTipo.filter(contaComoCaso).length };
  });

export const totaisDeQualidade = (achados) => ({
  erros: achados.filter((a) => a.gravidade === "erro" && contaComoCaso(a)).length,
  avisos: achados.filter((a) => a.gravidade === "aviso" && contaComoCaso(a)).length,
});

// Destaque de um tipo de achado: células da pessoa (por dia ou lista de dias) e dias inteiros (achados sem pessoa, como falta de gente).
export const destaqueDoTipo = (achados, tipo) => {
  const { celulas, porDia } = achadosPorCelula(achados.filter((a) => a.tipo === tipo));
  return { celulas: new Set(Object.keys(celulas)), dias: new Set(Object.keys(porDia).map(Number)) };
};
export const celulaEmDestaque = (destaque, pessoaId, dia) => destaque.dias.has(dia) || destaque.celulas.has(`${pessoaId}:${dia}`);
export const diasComDestaque = (destaque) => {
  const r = new Set(destaque.dias);
  for (const k of destaque.celulas) r.add(Number(k.split(":")[1]));
  return r;
};

// "erro" se há erro na célula, senão "aviso" se há aviso, senão null.
export const marcaDaCelula = (achadosDaCelula = []) => (achadosDaCelula.some((a) => a.gravidade === "erro") ? "erro" : achadosDaCelula.length ? "aviso" : null);

export const ehAjustada = (celula) => !!celula && (celula.origem === "pontual" || celula.origem === "semanal");

export const rotuloDoEstado = (celula) => {
  if (!celula || celula.codigo === "") return "sem turno";
  if (celula.codigo === "F") return "folga";
  if (celula.codigo === "AUS") return "ausência";
  return `turno ${celula.codigo}`;
};

// "Ana Souza, quarta 14, turno 3, erro de descanso entre turnos, ajustado por você".
export const rotuloDaCelula = ({ pessoa, dia, celula, achados = [] }) => {
  const partes = [`${pessoa.nome}, ${NOME_DIA[dia.dow]} ${dia.n}`, rotuloDoEstado(celula)];
  const erros = [...new Set(achados.filter((a) => a.gravidade === "erro").map((a) => NOME_CURTO[a.tipo] ?? a.tipo))];
  const avisos = [...new Set(achados.filter((a) => a.gravidade === "aviso").map((a) => NOME_CURTO[a.tipo] ?? a.tipo))];
  for (const e of erros) partes.push(`erro de ${e}`);
  for (const a of avisos) partes.push(`aviso de ${a}`);
  if (ehAjustada(celula)) partes.push("ajustado por você");
  return partes.join(", ");
};

// Faixa da nota de um dia: baixa (< 70), média (< 90) ou boa.
export const faixaDoDia = (nota) => (nota < 70 ? "baixa" : nota < 90 ? "media" : "boa");

export const totaisDoDia = (pessoas, grade, codigos, dia) => {
  let trabalhando = 0;
  for (const p of pessoas) if (ehTrabalho(grade[p.id]?.[dia]?.codigo ?? "", codigos)) trabalhando++;
  return { trabalhando, folgas: pessoas.length - trabalhando };
};

// Folgas por pessoa só das pessoas na grade (o "âmbar" compara com o colega com mais folgas que está à vista).
export const folgasDasPessoas = (pessoas, folgasPorPessoa) => Object.fromEntries(pessoas.map((p) => [p.id, folgasPorPessoa?.[p.id] ?? 0]));
