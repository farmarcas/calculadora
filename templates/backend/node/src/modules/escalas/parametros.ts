// Lê as regras com data de vigência (FR-022) e monta a configuração do motor para uma data.
import { configPadrao } from './motor/config.js';
import type { ConfigMotor } from './motor/tipos.js';

export interface LinhaParametro {
  chave: string;
  valor: unknown;
  vigenciaInicio: string;
}

// Em cada chave vale a versão de vigência mais recente que já começou na data de referência.
export const vigentePorChave = (linhas: LinhaParametro[], dataRef: string) => {
  const r = new Map<string, LinhaParametro>();
  for (const l of linhas) {
    if (l.vigenciaInicio > dataRef) continue;
    const atual = r.get(l.chave);
    if (!atual || atual.vigenciaInicio <= l.vigenciaInicio) r.set(l.chave, l);
  }
  return r;
};

const obj = (v: unknown) => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

export const montarConfig = (linhas: LinhaParametro[], dataRef: string): ConfigMotor => {
  const v = vigentePorChave(linhas, dataRef);
  const d = (k: string) => obj(v.get(k)?.valor);
  const intervalo = d('intervalo');
  const domingo = d('domingo');
  const qualidade = d('qualidade');
  const fases = v.get('fases')?.valor;
  return {
    ...configPadrao,
    interjornadaMin: Number(d('descanso')['interjornadaMin'] ?? configPadrao.interjornadaMin),
    intervalo: { ...configPadrao.intervalo, ...(intervalo as Partial<ConfigMotor['intervalo']>) },
    jornadaDiariaMaxMin: Number(
      intervalo['jornadaDiariaMaxMin'] ?? configPadrao.jornadaDiariaMaxMin,
    ),
    fases: Array.isArray(fases) ? (fases as ConfigMotor['fases']) : configPadrao.fases,
    domingosSeguidosMax: Number(domingo['domingosSeguidosMax'] ?? configPadrao.domingosSeguidosMax),
    domingosDesbalanceadosDiff: Number(
      domingo['domingosDesbalanceadosDiff'] ?? configPadrao.domingosDesbalanceadosDiff,
    ),
    repeticaoDias: Number(qualidade['repeticaoDias'] ?? configPadrao.repeticaoDias),
    coberturaLimitePct: Number(qualidade['coberturaLimitePct'] ?? configPadrao.coberturaLimitePct),
    penalidades: { ...configPadrao.penalidades, ...obj(qualidade['penalidades']) },
    necessidade: { ...configPadrao.necessidade, ...obj(v.get('necessidade')?.valor) },
    farmaceutico: { nivel: d('farmaceutico')['nivel'] === 'aviso' ? 'aviso' : 'erro' },
    domingoFeminino: {
      nivel: d('domingoFeminino')['nivel'] === 'erro' ? 'erro' : 'aviso',
      domingosSeguidosMax: Number(
        d('domingoFeminino')['domingosSeguidosMax'] ??
          configPadrao.domingoFeminino.domingosSeguidosMax,
      ),
    },
  } as ConfigMotor;
};
