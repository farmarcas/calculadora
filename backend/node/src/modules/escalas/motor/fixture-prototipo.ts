// Dados do protótipo (Escala.dc.html): Julho de 2027, loja 9139, 12 pessoas. Só para testes.
import { configPadrao } from './config.js';
import type { Cargo, Dia, Entrada, Pessoa, Turno } from './tipos.js';

const t = (a: number[]): Turno => ({
  entrada: a[0]!,
  saidaAlmoco: a[1]!,
  volta: a[2]!,
  saida: a[3]!,
});
export const turnosPrototipo: Record<string, Turno> = {
  '1': t([410, 760, 820, 910]),
  '2': t([600, 850, 910, 1100]),
  '3': t([880, 1040, 1100, 1380]),
  '4': t([480, 720, 780, 980]),
  S1: t([420, 660, 720, 960]),
  S2: t([660, 900, 960, 1200]),
  S3: t([900, 1140, 1200, 1380]),
  D1: t([420, 660, 720, 900]),
  D2: t([780, 1020, 1080, 1320]),
};

const CURVE = [2, 4, 5, 7, 8, 8, 6, 6, 7, 7, 8, 10, 9, 7, 4, 2];
export const curvaPrototipo = Array.from({ length: 24 }, (_, h) =>
  h >= 7 && h <= 22 ? CURVE[h - 7]! : 0,
);

export const diasJulho2027 = (): Dia[] =>
  Array.from({ length: 28 }, (_, k) => {
    const n = k + 1;
    const dow = (3 + n) % 7;
    return {
      n,
      data: `2027-07-${String(n).padStart(2, '0')}`,
      dow,
      tipo: dow === 0 ? 'D' : dow === 6 ? 'S' : 'W',
    };
  });

const P: [string, Cargo, number][] = [
  ['ana', 'Atendente', 1],
  ['bruno', 'Atendente', 2],
  ['carla', 'Atendente', 3],
  ['diego', 'Atendente', 4],
  ['paulo', 'Atendente', 2],
  ['rita', 'Atendente', 3],
  ['sonia', 'Atendente', 1],
  ['fernanda', 'Farmacêutico', 1],
  ['henrique', 'Farmacêutico', 3],
  ['marcos', 'Líder', 2],
  ['luciana', 'Líder', 4],
  ['rafael', 'Líder', 1],
];
export const pessoasPrototipo: Pessoa[] = P.map(([id, cargo, off]) => ({
  id,
  cargo,
  folgaFixaDow: off,
}));

const linhas = (s: string[]) => s.map((r) => r.split(' '));
export const ORIG = linhas([
  '1 1 S1 D1 F 1 1 F 1 S1 F F 1 1 1 1 S1 F F 2 2 2 2 S2 F F 2 2',
  '2 2 S2 F 2 F 2 2 2 S2 F 3 F 3 3 3 S3 D2 3 F 3 3 F S3 F 2 F 2',
  '3 3 S3 D2 F 3 F 3 3 S3 D2 F 2 F 2 2 S2 D1 F 1 F 1 1 S1 F 1 1 F',
  'F 2 S2 F 3 3 3 F 3 S3 D2 3 F 3 F 3 S3 F 3 3 3 F 3 S3 D2 3 F 3',
  '1 1 S1 F 4 F 4 4 4 S1 D1 1 F 1 1 F S1 F 2 F 2 2 2 S2 F 3 F 3',
  '2 2 S2 D2 F 2 F 2 2 S2 F 2 2 F 2 2 S2 D2 F 2 F 2 2 S2 F 3 3 F',
  '3 3 S3 F F 3 3 3 3 S3 F F 2 2 2 2 S2 F F 2 2 2 2 S2 D2 F 2 2',
  '1 1 S1 D2 F 2 2 F 2 S2 F F 2 2 2 2 S2 D2 F 2 2 F 2 S2 F F 1 1',
  '3 3 S3 F 3 3 F 3 3 S3 D2 F 3 F 3 3 S3 F 3 3 F 3 3 S3 D2 F 3 F',
  '1 1 S1 F 1 F 1 1 1 S1 F 1 F 1 1 1 S1 F 4 F 4 4 4 S1 F 4 F 4',
  'F 2 S2 F 2 2 2 F 2 S2 F 3 3 3 F 3 S3 F 3 3 3 F 3 S3 F 2 2 2',
  '3 3 S3 F F 2 2 2 2 S2 F F 2 2 2 2 S2 F F 3 3 3 3 S3 F F 3 3',
]);
export const CUR = linhas([
  '1 1 S1 D1 F 1 1 F 1 S1 F F 1 1 1 1 S1 F 2 2 2 2 2 S2 F F 2 2',
  '2 2 S2 F 2 F 2 2 2 S2 F 3 F 3 4 3 S3 D2 3 F 3 3 F S3 F 2 F 2',
  '3 3 S3 D2 F 3 F 3 3 S3 D2 F 2 F 2 2 S2 D1 F 1 F 1 1 S1 F 1 1 F',
  'F 2 S2 F 3 3 3 F 3 S3 F AUS AUS AUS F 3 S3 F 3 3 3 2 3 S3 D2 3 F 3',
  '1 1 S1 F 4 F 4 4 4 S1 D1 1 F 1 1 F S1 F 2 F 2 2 2 S2 F 3 F 3',
  '2 2 S2 D2 F 2 F 2 2 S2 F 2 2 F 2 2 S2 D2 F 2 F 2 2 S2 F 3 3 F',
  '3 3 S3 F F 3 3 3 3 S3 F F 2 2 2 2 S2 F F 2 2 2 2 S2 D2 F 2 2',
  '1 1 S1 D2 F 2 2 F 2 S2 F F 2 2 2 2 S2 D2 F 2 2 F 2 S2 F F 1 1',
  '3 3 S3 F 3 3 F 3 3 S3 D2 F 3 F 3 3 S3 F 3 3 F 3 3 S3 D2 F 3 F',
  '1 1 S1 F 1 F 1 1 1 S1 F 1 F 1 1 1 S1 F 4 F 4 4 4 S1 F 4 F 4',
  'F 2 S2 F 2 2 2 F 2 S2 F 3 3 3 F 3 S3 F 3 3 3 F 3 S3 F 2 2 2',
  '3 3 S3 F F 2 2 2 2 S2 F F 2 2 2 2 S2 F F 3 3 3 3 S3 F F 3 3',
]);

export const entradaPrototipo = (grade: string[][] = CUR): Entrada => ({
  dias: diasJulho2027(),
  pessoas: pessoasPrototipo,
  grade: grade.map((l) => [...l]),
  turnos: turnosPrototipo,
  curva: curvaPrototipo,
  funcionamento: {
    W: { abre: 420, fecha: 1380 },
    S: { abre: 420, fecha: 1380 },
    D: { abre: 420, fecha: 1320 },
  },
  cfg: configPadrao,
});
