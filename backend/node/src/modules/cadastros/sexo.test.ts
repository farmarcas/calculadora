import { describe, expect, it } from 'vitest';
import { funcionarioSchema } from './cadastros.schemas.js';
import { interpretarSexo, ocultarSexo, veSexo } from './sexo.js';

const base = { matricula: 'M1', nome: 'Ana Souza', lojaId: '5b0e2f3a-6f1d-4c1b-9a3e-2f8f3c1d7a10' };

describe('sexo do funcionário', () => {
  it('o schema aceita F, M e null (limpa) e recusa o resto', () => {
    for (const ok of ['F', 'M', null, undefined])
      expect(funcionarioSchema.safeParse({ ...base, sexo: ok }).success, String(ok)).toBe(true);
    for (const ruim of ['X', 'f', 'Feminino', '', 1, true])
      expect(funcionarioSchema.safeParse({ ...base, sexo: ruim }).success, String(ruim)).toBe(
        false,
      );
  });

  it('só o dono e o operador veem o sexo', () => {
    expect(veSexo('TENANT_ADMIN')).toBe(true);
    expect(veSexo('PLATFORM_OPERATOR')).toBe(true);
    for (const p of ['SCHEDULE_MANAGER', 'SCHEDULE_VIEWER', '']) expect(veSexo(p)).toBe(false);
  });

  it('ocultarSexo tira o campo dos demais perfis e preserva o resto', () => {
    const f = { nome: 'Ana', sexo: 'F' };
    expect(ocultarSexo(f, 'TENANT_ADMIN')).toEqual(f);
    expect(ocultarSexo(f, 'PLATFORM_OPERATOR')).toEqual(f);
    const oculto = ocultarSexo(f, 'SCHEDULE_MANAGER');
    expect(oculto).toEqual({ nome: 'Ana' });
    expect('sexo' in oculto).toBe(false);
  });

  it('a planilha entende sinônimos sem diferenciar maiúsculas e acentos', () => {
    for (const t of ['F', 'f', 'Feminino', 'FEMININO', 'Fem', 'fem.', 'Mulher', ' feminina '])
      expect(interpretarSexo(t), t).toBe('F');
    for (const t of ['M', 'Masculino', 'MASC', 'masc.', 'Homem', 'masculina'])
      expect(interpretarSexo(t), t).toBe('M');
  });

  it('vazio é não informado e valor desconhecido é nulo (vira aviso)', () => {
    expect(interpretarSexo('')).toBeUndefined();
    expect(interpretarSexo('   ')).toBeUndefined();
    for (const t of ['X', 'outro', 'não informado', 'Fe']) expect(interpretarSexo(t), t).toBeNull();
  });
});
