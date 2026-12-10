// Converte a escala guardada no banco na entrada do motor (e de volta, para a tela).
import { diasDoMes } from './datas.js';
import type { Cargo, ConfigMotor, Entrada, Funcionamento, Turno } from './motor/tipos.js';

export interface PessoaDaEscala {
  id: string;
  funcionarioId: string;
  nome: string;
  matricula: string;
  ordem: number;
  cargo: Cargo;
  regime: string;
  folgaFixaDow: number | null;
  ultimoDomingoFolga: string | null;
  equilibrarDomingos: boolean;
  // Não sai na resposta da API (dado pessoal); só alimenta o motor.
  sexo: 'F' | 'M' | null;
  ausencias: {
    id: string;
    tipo: string;
    inicio: string;
    fim: string;
    motivo: string | null;
    contaNaCobertura: boolean;
  }[];
}

export interface CodigoDaEscala {
  tipo: 'semana' | 'sabado' | 'domingo';
  codigo: string;
  entrada: number;
  saidaAlmoco: number;
  volta: number;
  saida: number;
  estendido: boolean;
}

export interface CelulaDaEscala {
  pessoaId: string;
  dia: number;
  codigo: string;
  origem: string;
  horarios: Turno | null;
}

export interface EscalaCompleta {
  id: string;
  lojaId: string;
  nome: string;
  mes: string;
  inicio: string;
  fim: string;
  status: string;
  atualizadoEm: string;
  pessoas: PessoaDaEscala[];
  codigos: CodigoDaEscala[];
  celulas: CelulaDaEscala[];
}

export interface ContextoDaLoja {
  funcionamento: Funcionamento;
  curva: number[];
  vendaPorDow: number[];
  cfg: ConfigMotor;
}

// Célula com horário movido na visão do dia ganha um código só dela (`1~7`), que o motor lê como um turno comum.
const codigoProprio = (base: string, pessoa: number, dia: number) => `${base}~${pessoa}-${dia}`;

export const entradaDaEscala = (e: EscalaCompleta, ctx: ContextoDaLoja): Entrada => {
  const turnos: Record<string, Turno> = {};
  for (const c of e.codigos)
    turnos[c.codigo] = {
      entrada: c.entrada,
      saidaAlmoco: c.saidaAlmoco,
      volta: c.volta,
      saida: c.saida,
    };
  const dias = diasDoMes(e.mes);
  const grade = e.pessoas.map((p, i) =>
    dias.map((d) => {
      const c = e.celulas.find((x) => x.pessoaId === p.id && x.dia === d.n);
      if (!c) return '';
      if (c.horarios) {
        const k = codigoProprio(c.codigo, i, d.n);
        turnos[k] = c.horarios;
        return k;
      }
      return c.codigo;
    }),
  );
  return {
    dias,
    pessoas: e.pessoas.map((p) => ({
      id: p.id,
      cargo: p.cargo,
      folgaFixaDow: p.folgaFixaDow,
      sexo: p.sexo,
    })),
    grade,
    turnos,
    curva: ctx.curva,
    funcionamento: ctx.funcionamento,
    cfg: ctx.cfg,
  };
};
