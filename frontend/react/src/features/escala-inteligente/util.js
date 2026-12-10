// Funções puras compartilhadas pelas telas da Escala Inteligente (sem React, sem rede).
export const LETRA_DIA = ["D", "S", "T", "Q", "Q", "S", "S"];
export const NOME_DIA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export const NOME_DIA_CURTO = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const CARGOS = ["Atendente", "Farmacêutico", "Líder"];
export const REGIMES = [
  { id: "5x2_40h", rotulo: "5x2 40h" },
  { id: "5x2_42h", rotulo: "5x2 42h" },
  { id: "6x1", rotulo: "6x1" },
  { id: "12x36", rotulo: "12x36" },
];
export const STATUS = {
  rascunho: { rotulo: "Rascunho", tom: "neutro" },
  agendada: { rotulo: "Agendada", tom: "info" },
  ativa: { rotulo: "Ativa", tom: "ok" },
  encerrada: { rotulo: "Encerrada", tom: "neutro" },
};

export const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const minutosDe = (txt) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(txt ?? "");
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
export const duracao = (m) => {
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} h ${String(m % 60).padStart(2, "0")} min` : `${h} h`;
};

// "2027-07-25" → "25/07/2027"
export const dataBR = (iso) => (iso ? iso.split("-").reverse().join("/") : "");
export const nomeDoMes = (mes) => {
  const [a, m] = mes.split("-").map(Number);
  const nome = new Date(Date.UTC(a, m - 1, 1)).toLocaleDateString("pt-BR", { month: "long", timeZone: "UTC" });
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)} ${a}`;
};

// Dias do mês "AAAA-MM": { n, data, dow (0 = domingo), tipo: W | S | D }.
export const diasDoMes = (mes) => {
  const [a, m] = mes.split("-").map(Number);
  const total = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return Array.from({ length: total }, (_, k) => {
    const n = k + 1;
    const dow = new Date(Date.UTC(a, m - 1, n)).getUTCDay();
    return { n, data: `${mes}-${String(n).padStart(2, "0")}`, dow, tipo: dow === 0 ? "D" : dow === 6 ? "S" : "W" };
  });
};

// Tipo do código de turno (semana, sábado, domingo) a partir do próprio código: "1", "S1", "D2".
export const tipoDoCodigo = (codigo) => (codigo.startsWith("S") ? "sabado" : codigo.startsWith("D") ? "domingo" : "semana");
export const tipoDoDia = (dia) => (dia.tipo === "D" ? "domingo" : dia.tipo === "S" ? "sabado" : "semana");

export const ehTrabalho = (codigo, codigos) => codigo !== "" && codigo !== "F" && codigo !== "AUS" && codigos.some((c) => c.codigo === codigo);

// Grade pessoa × dia a partir da lista de células da API: { [pessoaId]: { [dia]: célula } }.
export const gradePorPessoa = (celulas) => {
  const g = {};
  for (const c of celulas) (g[c.pessoaId] ??= {})[c.dia] = c;
  return g;
};

// Turno efetivo da célula: o horário movido na visão do dia, ou o do código.
export const turnoDaCelula = (celula, codigos) => {
  if (!celula) return null;
  if (celula.horarios) return celula.horarios;
  const c = codigos.find((x) => x.codigo === celula.codigo);
  return c ? { entrada: c.entrada, saidaAlmoco: c.saidaAlmoco, volta: c.volta, saida: c.saida } : null;
};

// Texto da célula: o código, ou o horário de entrada no modo "Por hora".
export const textoDaCelula = (celula, codigos, modo) => {
  if (!celula || celula.codigo === "") return "";
  if (celula.codigo === "F") return "F";
  if (celula.codigo === "AUS") return "Aus";
  if (modo === "hora") {
    const t = turnoDaCelula(celula, codigos);
    return t ? hhmm(t.entrada) : celula.codigo;
  }
  return celula.codigo;
};

// Achados da análise por célula: { "pessoaId:dia": [achado] } (os de dia inteiro, como falta de cobertura, ficam em `porDia`).
export const achadosPorCelula = (achados) => {
  const celulas = {};
  const porDia = {};
  for (const a of achados) {
    if (a.pessoaId && a.dia) (celulas[`${a.pessoaId}:${a.dia}`] ??= []).push(a);
    else if (a.pessoaId && a.dias) for (const d of a.dias) (celulas[`${a.pessoaId}:${d}`] ??= []).push(a);
    else if (a.dia) (porDia[a.dia] ??= []).push(a);
  }
  return { celulas, porDia };
};

export const ROTULO_ACHADO = {
  descanso: "Descanso entre turnos menor que 11 h",
  farmaceutico: "Hora sem farmacêutico",
  intervalo: "Intervalo fora do permitido",
  falta: "Falta de gente em horário de movimento",
  folgaFixa: "Folga fixa fora do dia combinado",
  domingoSeguido: "Domingo seguido sem folga",
  domingosDesbalanceados: "Domingos desbalanceados",
  domingoFeminino: "Domingo seguido sem folga quinzenal (CLT art. 386)",
  horarioRepetido: "Mesmo horário repetido vários dias",
  repouso: "Menos folgas do que o repouso da semana",
};
export const TIPOS_ERRO = ["descanso", "farmaceutico", "intervalo"];
export const TIPOS_AVISO = ["falta", "folgaFixa", "domingoSeguido", "domingosDesbalanceados", "domingoFeminino", "horarioRepetido", "repouso"];

export const contarPorTipo = (achados) => {
  const r = {};
  for (const a of achados) r[a.tipo] = (r[a.tipo] ?? 0) + 1;
  return r;
};

// Nota → faixa visual.
export const faixaDaNota = (n) => (n >= 90 ? { tom: "ok", texto: "Muito boa" } : n >= 75 ? { tom: "neutro", texto: "Boa, com pontos de atenção" } : { tom: "aviso", texto: "Precisa de ajustes" });

// Folgas: âmbar quando a pessoa tem 2 ou mais folgas a menos que o colega com mais folgas.
export const comMenosFolgas = (folgasPorPessoa) => {
  const v = Object.values(folgasPorPessoa);
  const max = v.length ? Math.max(...v) : 0;
  return new Set(Object.entries(folgasPorPessoa).filter(([, n]) => max - n >= 2).map(([id]) => id));
};

// Semanas do mês de segunda a domingo: a primeira e a última podem ser parciais. Cada uma: { n, inicio, fim, colunas, completa }.
export const semanasDoMes = (dias) => {
  const semanas = [];
  for (const d of dias) {
    const atual = semanas[semanas.length - 1];
    if (!atual || d.dow === 1) semanas.push({ n: semanas.length + 1, inicio: d.n, fim: d.n, colunas: 1, completa: false });
    else {
      atual.fim = d.n;
      atual.colunas += 1;
    }
  }
  for (const w of semanas) w.completa = w.colunas === 7;
  return semanas;
};

// Última coluna de cada semana (o domingo): onde a grade desenha o traço de quebra.
export const ehFimDeSemana = (dia) => dia.dow === 0;
