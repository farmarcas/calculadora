// Tipos do motor de regras da Escala Inteligente (spec 066). Tudo em minutos; dias da semana com 0 = domingo.
export type Cargo = 'Atendente' | 'Farmacêutico' | 'Líder';
export type TipoDia = 'W' | 'S' | 'D';

// Quatro horários do turno: entrada, saída para o almoço, volta e saída.
export interface Turno {
  entrada: number;
  saidaAlmoco: number;
  volta: number;
  saida: number;
}

export interface Dia {
  n: number;
  data: string;
  dow: number;
  tipo: TipoDia;
}

export interface Pessoa {
  id: string;
  cargo: Cargo;
  // Dia da semana da folga fixa (0 = domingo); nulo = sem folga fixa.
  folgaFixaDow: number | null;
  // F = mulher (a CLT, art. 386, pede revezamento quinzenal aos domingos); M ou nulo = a regra não se aplica.
  sexo?: 'F' | 'M' | null;
}

export type Degrau = [pesoMin: number, quantidade: number];

// Fase legal com data de vigência (FR-022): o que vale para cada semana vem daqui, nunca fixo no código.
export interface Fase {
  desde: string;
  repousosPorSemana: number;
  jornadaSemanalMin: number;
}

export interface ConfigMotor {
  interjornadaMin: number;
  intervalo: {
    acima6hMin: number;
    ate6hMin: number;
    maxMin: number;
    minimoConvencaoMin: number | null;
  };
  jornadaDiariaMaxMin: number;
  fases: Fase[];
  domingosSeguidosMax: number;
  domingosDesbalanceadosDiff: number;
  repeticaoDias: number;
  coberturaLimitePct: number;
  penalidades: { erro: number; tetoErro: number; aviso: number; tetoAviso: number };
  necessidade: Record<Cargo, { semana: Degrau[]; domingo: Degrau[] }>;
  farmaceutico: { nivel: 'erro' | 'aviso' };
  // Mulheres: pelo menos um domingo de folga a cada `domingosSeguidosMax` (padrão 2, ou seja, folga quinzenal). Alerta por padrão.
  domingoFeminino: { nivel: 'erro' | 'aviso'; domingosSeguidosMax: number };
}

export type Funcionamento = Record<TipoDia, { abre: number; fecha: number } | null>;

export interface Entrada {
  dias: Dia[];
  pessoas: Pessoa[];
  // Uma linha por pessoa, uma coluna por dia: código do turno, 'F' (folga) ou 'AUS' (ausência).
  grade: string[][];
  turnos: Record<string, Turno>;
  // Peso de cada hora do dia (0 a 23), em % do dia.
  curva: number[];
  funcionamento: Funcionamento;
  cfg: ConfigMotor;
}

export type TipoAchado =
  | 'descanso'
  | 'farmaceutico'
  | 'intervalo'
  | 'falta'
  | 'folgaFixa'
  | 'domingoSeguido'
  | 'domingosDesbalanceados'
  | 'domingoFeminino'
  | 'horarioRepetido'
  | 'repouso';

export interface Achado {
  tipo: TipoAchado;
  gravidade: 'erro' | 'aviso';
  pessoa?: number;
  // Dia (1 a N) quando é de um dia só; `dias` quando envolve vários.
  dia?: number;
  dias?: number[];
  detalhe?: string;
  // Falso quando o achado não conta na penalidade da nota (ex.: dias seguidos de um mesmo horário repetido).
  contaNaNota?: boolean;
}
