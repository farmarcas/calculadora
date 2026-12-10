import type { Auditor } from '../../shared/auditoria/auditoria.js';
import { AppError } from '../../shared/errors/app-error.js';
import { ConflictError } from '../../shared/errors/conflict-error.js';
import { NotFoundError } from '../../shared/errors/not-found-error.js';
import { ValidationError } from '../../shared/errors/validation-error.js';
import { normalizarHorarios } from '../cadastros/horarios.js';
import { resumirVendas, vendasPorDiaEHora } from '../escala/vendas.js';
import type { EscalasRepository } from './escalas.repository.js';
import { diasDoMes, ultimoDiaDoMes } from './datas.js';
import {
  entradaDaEscala,
  type CodigoDaEscala,
  type ContextoDaLoja,
  type EscalaCompleta,
} from './entrada.js';
import { sugerirFolgasFixas } from './folgas-sugeridas.js';
import { gerar, type EntradaGeracao } from './gerador/gerar.js';
import { analisar, type Analise } from './motor/analisar.js';
import { horasAbertas, presenteNaHora } from './motor/base.js';
import { notaDoDia } from './motor/cobertura.js';
import { corrigir } from './motor/corrigir.js';
import type { Cargo, Entrada, Funcionamento, Turno } from './motor/tipos.js';
import { montarConfig } from './parametros.js';
import { CODIGOS_PADRAO, CURVA_PADRAO } from './turnos-padrao.js';

const CARGOS: Cargo[] = ['Atendente', 'Farmacêutico', 'Líder'];
const minutosDe = (hhmm: string | undefined, padrao: number) =>
  hhmm ? Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5)) : padrao;

const sexoDe = (v: string | null | undefined): 'F' | 'M' | null =>
  v === 'F' || v === 'M' ? v : null;

type FuncLike = { cargo: string | null; funcaoEscala: string | null };
export const cargoDoFuncionario = (f: FuncLike): Cargo => {
  const t = (f.cargo ?? '').toLowerCase();
  if (f.funcaoEscala === 'Farmacêutico' || t.includes('farmac')) return 'Farmacêutico';
  if (/l[ií]der|gerente|encarregad/.test(t)) return 'Líder';
  return 'Atendente';
};

// Horário de funcionamento da loja nos três tipos de dia do motor (semana, sábado, domingo).
export const funcionamentoDaLoja = (horarios: unknown): Funcionamento => {
  const h = normalizarHorarios(horarios);
  const faixa = (idx: number) => {
    const d = h?.dias[idx];
    if (!d?.aberta) return null;
    return d.h24
      ? { abre: 0, fecha: 1440 }
      : { abre: minutosDe(d.abre, 420), fecha: minutosDe(d.fecha, 1380) };
  };
  if (!h) return { W: { abre: 420, fecha: 1380 }, S: { abre: 420, fecha: 1380 }, D: null };
  const util = [1, 2, 3, 4, 0].map(faixa).find((f) => f !== null) ?? null;
  return { W: util, S: faixa(5), D: faixa(6) };
};

export const curvaDaLoja = (vendas: Parameters<typeof resumirVendas>[0]): number[] => {
  const r = resumirVendas(vendas);
  if (!r) return CURVA_PADRAO;
  const curva = new Array<number>(24).fill(0);
  for (const h of r.horas)
    if (h.hora >= 0 && h.hora < 24) curva[h.hora] = Math.round(h.participacao * 1000) / 10;
  return curva;
};

export const vendaPorDow = (vendas: Parameters<typeof vendasPorDiaEHora>[0]): number[] => {
  const r = vendasPorDiaEHora(vendas);
  const saida = new Array<number>(7).fill(0);
  if (!r) return saida;
  r.venda.forEach((horas, idxSegunda) => {
    saida[(idxSegunda + 1) % 7] = horas.reduce((s, v) => s + v, 0);
  });
  return saida;
};

const diasEntre = (inicio: string, fim: string, mes: string) =>
  diasDoMes(mes)
    .filter((d) => d.data >= inicio && d.data <= fim)
    .map((d) => d.n);

export const respostaDaAnalise = (e: EscalaCompleta, entrada: Entrada, ctx: ContextoDaLoja) => {
  const idDe = (i: number | undefined) => (i === undefined ? undefined : e.pessoas[i]?.id);
  const traduz = (a: Analise) => ({
    nota: a.nota,
    notasDia: a.notasDia,
    achados: a.achados.map((x) => ({ ...x, pessoa: undefined, pessoaId: idDe(x.pessoa) })),
  });
  const todos = entrada.pessoas.map((_, i) => i);
  const geral = analisar(entrada, todos);
  const porCargo: Record<string, ReturnType<typeof traduz> & { pessoas: number }> = {};
  for (const cargo of CARGOS) {
    const idx = todos.filter((i) => entrada.pessoas[i]?.cargo === cargo);
    if (idx.length) porCargo[cargo] = { ...traduz(analisar(entrada, idx)), pessoas: idx.length };
  }
  const porId = (r: Record<number, number>) =>
    Object.fromEntries(Object.entries(r).map(([i, v]) => [e.pessoas[Number(i)]?.id ?? i, v]));
  return {
    geral: traduz(geral),
    porCargo,
    folgasPorPessoa: porId(geral.folgasPorPessoa),
    domingosPorPessoa: porId(geral.domingosPorPessoa),
    regras: {
      interjornadaMin: ctx.cfg.interjornadaMin,
      coberturaLimitePct: ctx.cfg.coberturaLimitePct,
      farmaceutico: ctx.cfg.farmaceutico.nivel,
    },
  };
};

export const makeEscalasService = (repo: EscalasRepository, auditar: Auditor) => {
  const contexto = async (
    lojaId: string,
    mes: string,
    loja?: { horarios: unknown },
  ): Promise<ContextoDaLoja> => {
    const l = loja ?? (await repo.loja(lojaId));
    const vendas = await repo.vendasDaLoja(lojaId);
    return {
      funcionamento: funcionamentoDaLoja(l.horarios),
      curva: curvaDaLoja(vendas),
      vendaPorDow: vendaPorDow(vendas),
      cfg: montarConfig(await repo.parametros(), `${mes}-01`),
    };
  };

  const completa = async (id: string) => {
    const e = await repo.carregar(id);
    const ctx = await contexto(e.lojaId, e.mes);
    return { e, ctx, entrada: entradaDaEscala(e, ctx) };
  };

  const resposta = async (id: string) => {
    const { e, ctx, entrada } = await completa(id);
    // O sexo é dado pessoal e só alimenta o motor: não sai na resposta.
    const publica = { ...e, pessoas: e.pessoas.map(({ sexo: _sexo, ...p }) => p) };
    return {
      escala: publica,
      analise: respostaDaAnalise(e, entrada, ctx),
      funcionamento: ctx.funcionamento,
      curva: ctx.curva,
    };
  };

  const indiceDa = (e: EscalaCompleta, pessoaId: string) => {
    const i = e.pessoas.findIndex((p) => p.id === pessoaId);
    if (i < 0) throw new NotFoundError('Pessoa não está nesta escala', 'PESSOA_NAO_ENCONTRADA');
    return i;
  };
  const codigoValido = (e: EscalaCompleta, codigo: string) => {
    if (!['F', 'AUS'].includes(codigo) && !e.codigos.some((c) => c.codigo === codigo))
      throw new ValidationError(`O turno ${codigo} não existe nesta escala`);
  };
  const soRascunho = (e: EscalaCompleta) => {
    if (!['rascunho', 'agendada'].includes(e.status))
      throw new ConflictError(
        'Esta escala já está ativa ou encerrada e não pode ser alterada',
        'ESCALA_FECHADA',
      );
  };

  return {
    async criar(
      corpo: import('zod').infer<typeof import('./escalas.schemas.js').criarReq>['body'],
      usuario: string,
      perfil: string,
    ) {
      const loja = await repo.loja(corpo.lojaId);
      const funcs = await repo.funcionarios(
        corpo.lojaId,
        corpo.pessoas.map((p) => p.funcionarioId),
      );
      if (funcs.length !== new Set(corpo.pessoas.map((p) => p.funcionarioId)).size)
        throw new ValidationError('Há pessoas que não pertencem a esta loja');
      const porId = new Map(funcs.map((f) => [f.id, f]));
      const dias = diasDoMes(corpo.mes);
      const inicio = corpo.inicio ?? `${corpo.mes}-01`;
      const fim = ultimoDiaDoMes(corpo.mes);
      const ctx = await contexto(corpo.lojaId, corpo.mes, loja);
      const pessoas = corpo.pessoas.map((p, ordem) => ({
        funcionarioId: p.funcionarioId,
        ordem,
        cargo: p.cargo ?? cargoDoFuncionario(porId.get(p.funcionarioId)!),
        regime: p.regime,
        folgaFixaDow: p.folgaFixaDow,
        ultimoDomingoFolga: p.ultimoDomingoFolga,
        equilibrarDomingos: p.equilibrarDomingos,
        ausencias: p.ausencias.map((a) => ({ ...a, motivo: a.motivo ?? null })),
      }));
      let celulas: { ordem: number; dia: number; codigo: string }[] = [];
      if (corpo.modo === 'sugerida') {
        const turnos: Record<string, Turno> = {};
        for (const c of CODIGOS_PADRAO) turnos[c.codigo] = c;
        const entrada: EntradaGeracao = {
          dias,
          turnos,
          curva: ctx.curva,
          funcionamento: ctx.funcionamento,
          cfg: ctx.cfg,
          vendaPorDow: ctx.vendaPorDow,
          pessoas: pessoas.map((p, i) => ({
            id: String(i),
            cargo: p.cargo,
            folgaFixaDow: p.folgaFixaDow,
            ultimoDomingoFolga: p.ultimoDomingoFolga,
            equilibrarDomingos: p.equilibrarDomingos,
            sexo: sexoDe(porId.get(p.funcionarioId)?.sexo),
            ausencias: p.ausencias.flatMap((a) => diasEntre(a.inicio, a.fim, corpo.mes)),
          })),
        };
        const grade = gerar(entrada);
        celulas = grade.flatMap((linha, ordem) =>
          linha.map((codigo, k) => ({ ordem, dia: k + 1, codigo })),
        );
      }
      const criada = await repo.criar({
        lojaId: corpo.lojaId,
        nome: corpo.nome,
        mes: corpo.mes,
        inicio,
        fim,
        usuario,
        pessoas,
        codigos: CODIGOS_PADRAO,
        celulas,
      });
      await auditar({
        acao: 'escala.criar',
        perfil,
        alvoTipo: 'escala',
        alvoId: criada.id,
        detalhe: { mes: corpo.mes, modo: corpo.modo },
      });
      return resposta(criada.id);
    },

    listar: (f: Parameters<EscalasRepository['listar']>[0]) => repo.listar(f),
    obter: resposta,
    lojaDaEscala: repo.lojaDaEscala,

    async analisar(
      id: string,
      candidatas?: { pessoaId: string; dia: number; codigo: string }[],
      codigos?: {
        codigo: string;
        entrada: number;
        saidaAlmoco: number;
        volta: number;
        saida: number;
      }[],
    ) {
      const { e, ctx, entrada } = await completa(id);
      for (const c of codigos ?? []) {
        const { codigo, ...t } = c;
        entrada.turnos[codigo] = t;
      }
      for (const c of candidatas ?? []) {
        const i = indiceDa(e, c.pessoaId);
        codigoValido(e, c.codigo);
        if (entrada.grade[i]?.[c.dia - 1] !== undefined) entrada.grade[i]![c.dia - 1] = c.codigo;
      }
      return { analise: respostaDaAnalise(e, entrada, ctx) };
    },

    // Ajuste de uma célula: só neste dia (pontual) ou em todas as semanas (semanal, sem passar por cima de ausência).
    async ajustar(
      id: string,
      c: { pessoaId: string; dia: number; codigo: string; escopo: 'pontual' | 'semanal' },
      usuario: string,
    ) {
      const e = await repo.carregar(id);
      soRascunho(e);
      const i = indiceDa(e, c.pessoaId);
      codigoValido(e, c.codigo);
      const dias = diasDoMes(e.mes);
      const alvo = dias.find((d) => d.n === c.dia);
      if (!alvo) throw new ValidationError('Dia fora do mês da escala');
      const existente = (dia: number) =>
        e.celulas.find((x) => x.pessoaId === c.pessoaId && x.dia === dia);
      const afetados =
        c.escopo === 'semanal'
          ? dias
              .filter(
                (d) => d.dow === alvo.dow && (d.n === c.dia || existente(d.n)?.codigo !== 'AUS'),
              )
              .map((d) => d.n)
          : [c.dia];
      const antes = afetados.map((dia) => ({
        dia,
        antes: existente(dia)?.codigo ?? '',
        depois: c.codigo,
        antesHorarios: existente(dia)?.horarios ?? null,
      }));
      await repo.gravarCelulas(
        id,
        usuario,
        afetados.map((dia) => ({
          pessoaId: c.pessoaId,
          dia,
          codigo: c.codigo,
          origem: c.escopo,
          horarios: null,
        })),
        { pessoaId: c.pessoaId, escopo: c.escopo, antes },
      );
      void i;
      return resposta(id);
    },

    async horarios(id: string, pessoaId: string, dia: number, t: Turno, usuario: string) {
      const e = await repo.carregar(id);
      soRascunho(e);
      indiceDa(e, pessoaId);
      const atual = e.celulas.find((x) => x.pessoaId === pessoaId && x.dia === dia);
      if (!atual || ['F', 'AUS', ''].includes(atual.codigo))
        throw new ValidationError('Só dá para mover o horário de um dia de trabalho');
      await repo.gravarCelulas(
        id,
        usuario,
        [{ pessoaId, dia, codigo: atual.codigo, origem: 'pontual', horarios: t }],
        {
          pessoaId,
          escopo: 'pontual',
          antes: [
            {
              dia,
              antes: atual.codigo,
              depois: atual.codigo,
              antesHorarios: atual.horarios,
            } as never,
          ],
        },
      );
      return resposta(id);
    },

    async corrigir(id: string, pessoaId: string, dia: number) {
      const { e, entrada } = await completa(id);
      const i = indiceDa(e, pessoaId);
      return { sugestao: corrigir(entrada, i, dia) };
    },

    // Desfaz o último ajuste, ou todos (limpar ajustes).
    async desfazer(id: string, todos: boolean, usuario: string) {
      const e = await repo.carregar(id);
      soRascunho(e);
      const ajustes = todos
        ? await repo.ajustesAtivos(id)
        : [await repo.ultimoAjuste(id)].filter((a) => a !== null);
      if (!ajustes.length) throw new ConflictError('Não há ajustes para desfazer', 'SEM_AJUSTES');
      for (const a of ajustes) {
        const mud = a.mudancas as { dia: number; antes: string; antesHorarios?: Turno | null }[];
        await repo.gravarCelulas(
          id,
          usuario,
          mud.map((m) => ({
            pessoaId: a.escalaPessoaId,
            dia: m.dia,
            codigo: m.antes,
            origem: 'gerada',
            horarios: m.antesHorarios ?? null,
          })),
        );
      }
      await repo.marcarDesfeitos(ajustes.map((a) => a.id));
      return resposta(id);
    },

    async salvarCodigo(
      id: string,
      c: Omit<CodigoDaEscala, 'estendido'> & { estendido?: boolean },
      antigo?: string,
    ) {
      const e = await repo.carregar(id);
      soRascunho(e);
      if (antigo && c.codigo !== antigo)
        throw new ValidationError('O código de um turno não muda; crie um novo e exclua o antigo');
      await repo.salvarCodigo(id, { ...c, estendido: c.estendido ?? false }, antigo);
      return resposta(id);
    },
    async excluirCodigo(id: string, codigo: string) {
      const e = await repo.carregar(id);
      soRascunho(e);
      if ((await repo.turnoEmUso(id, codigo)) > 0)
        throw new ConflictError(
          'Este turno está em uso na grade; troque os dias dele antes de excluir',
          'TURNO_EM_USO',
        );
      await repo.excluirCodigo(id, codigo);
      return resposta(id);
    },

    async agendar(id: string, usuario: string) {
      const e = await repo.carregar(id);
      if (e.status !== 'rascunho')
        throw new ConflictError('Só uma escala em rascunho pode ser agendada', 'STATUS_INVALIDO');
      await repo.status(id, 'agendada', usuario);
      return resposta(id);
    },
    async desagendar(id: string, usuario: string) {
      const e = await repo.carregar(id);
      if (e.status !== 'agendada')
        throw new ConflictError('Só uma escala agendada pode ser desagendada', 'STATUS_INVALIDO');
      await repo.status(id, 'rascunho', usuario);
      return resposta(id);
    },
    // Publicar bloqueia com a lista de erros (descanso curto, hora sem farmacêutico, intervalo).
    async publicar(id: string, usuario: string, hoje = new Date().toISOString().slice(0, 10)) {
      const { e, ctx, entrada } = await completa(id);
      if (e.status !== 'rascunho')
        throw new ConflictError('Só uma escala em rascunho pode ser publicada', 'STATUS_INVALIDO');
      const erros = respostaDaAnalise(e, entrada, ctx).geral.achados.filter(
        (a) => a.gravidade === 'erro',
      );
      if (erros.length)
        throw new AppError(
          `A escala tem ${erros.length} erro(s) que precisam ser corrigidos antes de publicar.`,
          422,
          'ESCALA_COM_ERROS',
          erros,
        );
      await repo.status(id, e.inicio > hoje ? 'agendada' : 'ativa', usuario);
      return resposta(id);
    },
    async duplicar(id: string, usuario: string, perfil: string) {
      const { e } = await completa(id);
      const ordemDe = new Map(e.pessoas.map((p, i) => [p.id, i]));
      const criada = await repo.criar({
        lojaId: e.lojaId,
        nome: `Cópia de ${e.nome}`.slice(0, 80),
        mes: e.mes,
        inicio: e.inicio,
        fim: e.fim,
        usuario,
        pessoas: e.pessoas.map((p, ordem) => ({
          funcionarioId: p.funcionarioId,
          ordem,
          cargo: p.cargo,
          regime: p.regime,
          folgaFixaDow: p.folgaFixaDow,
          ultimoDomingoFolga: p.ultimoDomingoFolga,
          equilibrarDomingos: p.equilibrarDomingos,
          ausencias: p.ausencias,
        })),
        codigos: e.codigos,
        celulas: e.celulas.map((c) => ({
          ordem: ordemDe.get(c.pessoaId)!,
          dia: c.dia,
          codigo: c.codigo,
        })),
      });
      await auditar({
        acao: 'escala.duplicar',
        perfil,
        alvoTipo: 'escala',
        alvoId: criada.id,
        detalhe: { origem: id },
      });
      return resposta(criada.id);
    },
    async excluir(id: string, perfil: string) {
      await repo.carregar(id);
      await repo.excluir(id);
      await auditar({ acao: 'escala.excluir', perfil, alvoTipo: 'escala', alvoId: id });
    },

    async dia(id: string, data: string) {
      const { e, ctx, entrada } = await completa(id);
      const d = entrada.dias.find((x) => x.data === data);
      if (!d) throw new ValidationError('Esta data não está no mês da escala');
      const horas = horasAbertas(entrada, d.tipo);
      const todos = entrada.pessoas.map((_, i) => i);
      const pessoas = e.pessoas.map((p, i) => {
        const codigo = entrada.grade[i]?.[d.n - 1] ?? '';
        const t = entrada.turnos[codigo] ?? null;
        return {
          pessoaId: p.id,
          nome: p.nome,
          cargo: p.cargo,
          codigo: e.celulas.find((c) => c.pessoaId === p.id && c.dia === d.n)?.codigo ?? '',
          turno: t,
        };
      });
      const presentes = horas.map((h) => ({
        hora: h,
        pessoas: pessoas.filter((p) => p.turno && presenteNaHora(p.turno, h)).length,
        venda: ctx.curva[h] ?? 0,
      }));
      return { data, dow: d.dow, horas: presentes, nota: notaDoDia(entrada, todos, d.n), pessoas };
    },

    async sugestaoFolgas(lojaId: string) {
      const loja = await repo.loja(lojaId);
      const ctx = await contexto(lojaId, new Date().toISOString().slice(0, 7), loja);
      const equipe = (await repo.equipeDaLoja(lojaId)).map((f) => ({
        id: f.id,
        nome: f.nome,
        matricula: f.matricula,
        cargo: cargoDoFuncionario(f),
        entrada: f.entrada,
        regime: f.regime,
      }));
      return {
        vendaPorDow: ctx.vendaPorDow,
        equipe,
        folgaSugerida: sugerirFolgasFixas(equipe, ctx.vendaPorDow),
      };
    },
  };
};

export type EscalasService = ReturnType<typeof makeEscalasService>;
