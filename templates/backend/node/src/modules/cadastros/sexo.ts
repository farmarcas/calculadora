import { normalizar } from '../planilhas/normalizar.js';

// Sexo é dado pessoal, usado só na regra de folga aos domingos da Escala Inteligente.
// Só o dono do grupo e o operador da plataforma veem e gravam; para os demais perfis o campo nem existe.
export const veSexo = (perfil: string) =>
  perfil === 'TENANT_ADMIN' || perfil === 'PLATFORM_OPERATOR';

export const ocultarSexo = <T extends { sexo?: unknown }>(f: T, perfil: string): T => {
  if (veSexo(perfil)) return f;
  const { sexo: _omitido, ...resto } = f;
  return resto as T;
};

const FEMININO = new Set(['f', 'fem', 'feminino', 'feminina', 'mulher']);
const MASCULINO = new Set(['m', 'masc', 'masculino', 'masculina', 'homem']);

// Texto da planilha → 'F' | 'M'. Vazio = não informado (undefined); valor que não se entende = null.
export const interpretarSexo = (texto: string): 'F' | 'M' | null | undefined => {
  const t = normalizar(texto);
  if (!t) return undefined;
  if (FEMININO.has(t)) return 'F';
  if (MASCULINO.has(t)) return 'M';
  return null;
};
