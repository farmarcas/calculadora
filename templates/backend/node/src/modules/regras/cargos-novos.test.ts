import { describe, expect, it } from 'vitest';
import { verificarRegra } from './capacidade.js';
import { FUNCOES_PADRAO_MINIMO, regraPara } from './perfis.js';
import { exigenciasDaLoja } from './turnos.js';

// Spec 069: Administrativo, Apoio e Outros entram no cálculo como linhas próprias, sem somar em Atendimento/Caixa.
const dias = [0, 1, 2, 3, 4, 5].map((dia) => ({ dia, abre: 8, fecha: 22 }));
const farm = [44, 44].map((cargaH) => ({ funcao: 'Farmacêutico', cargaH }));

describe('cargos novos no cálculo (spec 069)', () => {
  const linhas = verificarRegra(regraPara('atual', false), dias, { Farmacêutico: 1 }, [
    ...farm,
    { funcao: 'Atendimento', cargaH: 44 },
    { funcao: 'Administrativo', cargaH: 44 },
    { funcao: 'Apoio', cargaH: 40 },
    { funcao: 'Outros', cargaH: 20 },
  ]);
  const de = (f: string) => linhas.find((l) => l.funcao === f);

  it('cada cargo novo vira sua própria linha', () => {
    for (const f of ['Farmacêutico', 'Atendimento', 'Administrativo', 'Apoio', 'Outros'])
      expect(de(f), f).toBeDefined();
  });

  it('não são obrigatórios e não somam na capacidade de Atendimento', () => {
    expect(de('Administrativo')).toMatchObject({ obrigatorio: false, capacidadeH: 44 });
    expect(de('Apoio')).toMatchObject({ obrigatorio: false, capacidadeH: 40 });
    expect(de('Outros')).toMatchObject({ obrigatorio: false, capacidadeH: 20 });
    expect(de('Atendimento')).toMatchObject({ capacidadeH: 44 });
  });

  it('sem meta, nenhum deles gera falta', () => {
    for (const f of ['Administrativo', 'Apoio', 'Outros']) expect(de(f)!.falta).toBe(false);
  });

  it('mínimo padrão é 0, e a meta do dono é respeitada', () => {
    for (const f of ['Administrativo', 'Apoio', 'Outros']) expect(FUNCOES_PADRAO_MINIMO[f]).toBe(0);
    const m = exigenciasDaLoja({ ...FUNCOES_PADRAO_MINIMO, Administrativo: 1 }, null);
    expect(m).toMatchObject({ Farmacêutico: 1, Administrativo: 1, Apoio: 0, Outros: 0 });
  });
});
