// Cargos que entram no cálculo da escala (spec 069), nesta ordem. Esta é a lista única: o resto do servidor importa daqui.
// Administrativo, Apoio e Outros contam horas e folha, mas não somam na cobertura de Atendimento/Caixa (cada cargo é uma linha).
export const FUNCOES_NO_CALCULO = [
  'Farmacêutico',
  'Atendimento',
  'Caixa',
  'Administrativo',
  'Apoio',
  'Outros',
] as const;

export type FuncaoNoCalculo = (typeof FUNCOES_NO_CALCULO)[number];

// Chave de coluna da planilha de configuração (sem acento, minúscula) e nome de cada cargo.
export const FUNCOES_CONFIG: readonly (readonly [string, FuncaoNoCalculo])[] =
  FUNCOES_NO_CALCULO.map(
    (f) => [f.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), f] as const,
  );

export const funcaoNoCalculo = (funcao: string | null | undefined): string | null =>
  funcao && (FUNCOES_NO_CALCULO as readonly string[]).includes(funcao) ? funcao : null;

// Só as funções que contam: tira de um mapa por função (mínimos, salários) as chaves antigas como Perfumaria.
export const soNoCalculo = <T>(mapa: Record<string, T> | null | undefined): Record<string, T> =>
  Object.fromEntries(Object.entries(mapa ?? {}).filter(([f]) => funcaoNoCalculo(f) !== null));

// Para validar entradas: descarta só a chave antiga (Perfumaria) em vez de recusar a gravação de um dado salvo antes
// da mudança; qualquer outra função desconhecida continua sendo recusada.
const FUNCOES_ANTIGAS = ['Perfumaria'];
export const descartarFuncoesFora = (v: unknown) =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).filter(([f]) => !FUNCOES_ANTIGAS.includes(f)))
    : v;
