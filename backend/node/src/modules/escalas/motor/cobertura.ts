import { degrau, horasAbertas, presenteNaHora } from './base.js';
import type { Achado, Cargo, Entrada } from './tipos.js';

const CARGOS: Cargo[] = ['Atendente', 'Farmacêutico', 'Líder'];

// Nota do dia (0 a 100): em cada hora aberta, quanto da necessidade do cargo está presente, ponderado pela curva de vendas.
export const notaDoDia = (e: Entrada, quem: number[], diaN: number): number => {
  const dia = e.dias[diaN - 1];
  if (!dia) return 100;
  const horas = horasAbertas(e, dia.tipo);
  let precisa = 0;
  let cobre = 0;
  for (const cargo of CARGOS) {
    const doCargo = quem.filter((i) => e.pessoas[i]?.cargo === cargo);
    if (!doCargo.length) continue;
    const regra = e.cfg.necessidade[cargo];
    const degraus = dia.tipo === 'D' ? regra.domingo : regra.semana;
    for (const h of horas) {
      const w = e.curva[h] ?? 0;
      const nd = degrau(degraus, w);
      if (!nd) continue;
      const presentes = doCargo.filter((i) => {
        const t = e.turnos[e.grade[i]?.[diaN - 1] ?? ''];
        return t ? presenteNaHora(t, h) : false;
      }).length;
      precisa += w * nd;
      cobre += w * Math.min(presentes, nd);
    }
  }
  return precisa ? Math.round((100 * cobre) / precisa) : 100;
};

export const cobertura = (e: Entrada, quem: number[]): { notas: number[]; achados: Achado[] } => {
  const notas = e.dias.map((d) => notaDoDia(e, quem, d.n));
  const achados: Achado[] = [];
  notas.forEach((n, k) => {
    if (n < e.cfg.coberturaLimitePct)
      achados.push({
        tipo: 'falta',
        gravidade: 'aviso',
        dia: k + 1,
        detalhe: `Cobertura de ${n}% neste dia.`,
        contaNaNota: false,
      });
  });
  return { notas, achados };
};
