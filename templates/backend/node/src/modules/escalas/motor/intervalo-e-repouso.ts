import { duracao, ehTrabalho, faseVigente } from './base.js';
import type { Achado, Entrada, Turno } from './tipos.js';

// Problema do turno em si (FR-023, CLT art. 71): intervalo curto demais ou longo demais, ou jornada diária acima do limite.
export const problemaDoTurno = (t: Turno, cfg: Entrada['cfg']): string | null => {
  const pausa = t.volta - t.saidaAlmoco;
  const trabalhado = t.saida - t.entrada - pausa;
  const { acima6hMin, ate6hMin, maxMin, minimoConvencaoMin } = cfg.intervalo;
  if (trabalhado > cfg.jornadaDiariaMaxMin)
    return `Jornada de ${duracao(trabalhado)}; o limite do dia é ${duracao(cfg.jornadaDiariaMaxMin)}.`;
  if (trabalhado > 360) {
    const minimo = minimoConvencaoMin ?? acima6hMin;
    if (pausa < minimo) return `Intervalo de ${pausa} min; acima de 6 h o mínimo é ${minimo} min.`;
    if (pausa > maxMin) return `Intervalo de ${pausa} min; o máximo é ${maxMin} min.`;
  } else if (trabalhado > 240 && pausa < ate6hMin) {
    return `Turno de 4 a 6 h precisa de intervalo de ${ate6hMin} min.`;
  }
  return null;
};

export const intervalo = (e: Entrada, quem: number[]): Achado[] => {
  const r: Achado[] = [];
  const ruins = new Map<string, string>();
  for (const [codigo, t] of Object.entries(e.turnos)) {
    const p = problemaDoTurno(t, e.cfg);
    if (p) ruins.set(codigo, p);
  }
  if (!ruins.size) return r;
  for (const i of quem)
    for (const d of e.dias) {
      const c = e.grade[i]?.[d.n - 1] ?? '';
      const p = ruins.get(c);
      if (p) r.push({ tipo: 'intervalo', gravidade: 'erro', pessoa: i, dia: d.n, detalhe: p });
    }
  return r;
};

// Repouso semanal (FR-022): em cada semana de segunda a domingo inteira, a pessoa precisa de pelo menos os dias de folga da fase vigente.
export const repouso = (e: Entrada, quem: number[]): Achado[] => {
  const r: Achado[] = [];
  const semanas = new Map<string, number[]>();
  for (const d of e.dias) {
    const ini = d.n - ((d.dow + 6) % 7);
    const chave = String(ini);
    semanas.set(chave, [...(semanas.get(chave) ?? []), d.n]);
  }
  for (const dias of semanas.values()) {
    if (dias.length < 7) continue;
    const exigidos = faseVigente(e.cfg, e.dias[dias[0]! - 1]!.data)?.repousosPorSemana ?? 1;
    for (const i of quem) {
      const folgas = dias.filter((n) => !ehTrabalho(e.grade[i]?.[n - 1], e.turnos)).length;
      if (folgas < exigidos)
        r.push({
          tipo: 'repouso',
          gravidade: 'aviso',
          pessoa: i,
          dias,
          detalhe: `${folgas} folga(s) na semana; o previsto é ${exigidos}.`,
        });
    }
  }
  return r;
};
