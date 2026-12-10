import { cobertura } from './cobertura.js';
import { descanso } from './descanso.js';
import { farmaceutico } from './farmaceutico.js';
import { intervalo, repouso } from './intervalo-e-repouso.js';
import {
  domingoFeminino,
  domingoSeguido,
  domingosDesbalanceados,
  domingosTrabalhados,
  folgaFixa,
  horarioRepetido,
} from './regras-da-pessoa.js';
import type { Achado, Entrada } from './tipos.js';

export interface Analise {
  achados: Achado[];
  notasDia: number[];
  nota: number;
  folgasPorPessoa: Record<number, number>;
  domingosPorPessoa: Record<number, number>;
}

// Nota do grupo: média das notas do dia menos penalidade por erro e por aviso (com teto).
export const notaDoGrupo = (e: Entrada, notasDia: number[], achados: Achado[]) => {
  const p = e.cfg.penalidades;
  const media = notasDia.reduce((s, n) => s + n, 0) / (notasDia.length || 1);
  const erros = achados.filter((a) => a.gravidade === 'erro').length;
  const avisos = achados.filter((a) => a.gravidade === 'aviso' && a.contaNaNota !== false).length;
  return Math.max(
    0,
    Math.round(
      media - Math.min(p.tetoErro, p.erro * erros) - Math.min(p.tetoAviso, p.aviso * avisos),
    ),
  );
};

// Analisa a escala para um grupo de pessoas (índices); o farmacêutico é sempre avaliado na loja inteira.
export const analisar = (e: Entrada, quem: number[] = e.pessoas.map((_, i) => i)): Analise => {
  // O farmacêutico é da loja inteira: aparece na visão da loja e na aba do cargo Farmacêutico.
  const incluiFarmaceutico =
    quem.length === e.pessoas.length || quem.some((i) => e.pessoas[i]?.cargo === 'Farmacêutico');
  const cob = cobertura(e, quem);
  const achados: Achado[] = [
    ...descanso(e, quem),
    ...intervalo(e, quem),
    ...(incluiFarmaceutico ? farmaceutico(e) : []),
    ...cob.achados,
    ...folgaFixa(e, quem),
    ...domingoSeguido(e, quem),
    ...domingoFeminino(e, quem),
    ...domingosDesbalanceados(e, quem),
    ...horarioRepetido(e, quem),
    ...repouso(e, quem),
  ];
  const folgasPorPessoa: Record<number, number> = {};
  const domingosPorPessoa: Record<number, number> = {};
  for (const i of quem) {
    folgasPorPessoa[i] = e.dias.filter((d) => e.grade[i]?.[d.n - 1] === 'F').length;
    domingosPorPessoa[i] = domingosTrabalhados(e, i);
  }
  return {
    achados,
    notasDia: cob.notas,
    nota: notaDoGrupo(e, cob.notas, achados),
    folgasPorPessoa,
    domingosPorPessoa,
  };
};
