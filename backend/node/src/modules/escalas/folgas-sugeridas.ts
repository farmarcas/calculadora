import type { Cargo } from './motor/tipos.js';

// Folga fixa sugerida: dentro de cada cargo, as folgas vão para os dias de segunda a sexta com menos venda, girando entre eles.
// Sábado e domingo não recebem folga fixa. `vendaPorDow`: índice 0 = domingo.
export const sugerirFolgasFixas = (
  pessoas: { id: string; cargo: Cargo }[],
  vendaPorDow: number[],
): Record<string, number> => {
  const diasUteis = [1, 2, 3, 4, 5].sort(
    (a, b) => (vendaPorDow[a] ?? 0) - (vendaPorDow[b] ?? 0) || a - b,
  );
  const r: Record<string, number> = {};
  const porCargo: Partial<Record<Cargo, number>> = {};
  for (const p of pessoas) {
    const k = porCargo[p.cargo] ?? 0;
    porCargo[p.cargo] = k + 1;
    r[p.id] = diasUteis[k % diasUteis.length]!;
  }
  return r;
};
