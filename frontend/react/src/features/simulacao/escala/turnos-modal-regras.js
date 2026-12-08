import { configuracaoParaApi } from "../../cadastro-loja/configuracao.js";
import { cuidaDoGrupo } from "../../../api/perfis.js";

// O lápis dos turnos aparece só em simulação ainda editável e para quem pode gravar a configuração da loja (dono e gestor).
export const podeEditarTurnosDaLoja = (editavel, perfil) => !!editavel && cuidaDoGrupo(perfil);

const CHAVES = ["turnos", "turnosFimDeSemana", "modoMinimo"];
const igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

// O corpo da gravação com só o que mudou entre o que a loja tem e o que a janela editou (nulo se nada mudou).
export const corpoDaConfiguracao = (base, rascunho) => {
  const parte = Object.fromEntries(CHAVES.filter((k) => !igual(base[k], rascunho[k])).map((k) => [k, rascunho[k]]));
  return Object.keys(parte).length ? configuracaoParaApi(parte, rascunho) : null;
};
