// Códigos de turno que uma escala nova recebe (os do protótipo). Horários em minutos; a pessoa pode editar na escala.
export interface CodigoPadrao {
  tipo: 'semana' | 'sabado' | 'domingo';
  codigo: string;
  entrada: number;
  saidaAlmoco: number;
  volta: number;
  saida: number;
  estendido: boolean;
}

const c = (
  tipo: CodigoPadrao['tipo'],
  codigo: string,
  a: number,
  b: number,
  v: number,
  s: number,
): CodigoPadrao => ({
  tipo,
  codigo,
  entrada: a,
  saidaAlmoco: b,
  volta: v,
  saida: s,
  estendido: false,
});

export const CODIGOS_PADRAO: CodigoPadrao[] = [
  c('semana', '1', 410, 760, 820, 910),
  c('semana', '2', 600, 850, 910, 1100),
  c('semana', '3', 880, 1040, 1100, 1380),
  c('semana', '4', 480, 720, 780, 980),
  c('sabado', 'S1', 420, 660, 720, 960),
  c('sabado', 'S2', 660, 900, 960, 1200),
  c('sabado', 'S3', 900, 1140, 1200, 1380),
  c('domingo', 'D1', 420, 660, 720, 900),
  c('domingo', 'D2', 780, 1020, 1080, 1320),
];

export const CURVA_PADRAO = Array.from({ length: 24 }, (_, h) =>
  h >= 7 && h <= 22 ? [2, 4, 5, 7, 8, 8, 6, 6, 7, 7, 8, 10, 9, 7, 4, 2][h - 7]! : 0,
);
