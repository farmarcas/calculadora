import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/database/prisma.js';
import { ConflictError } from '../../shared/errors/conflict-error.js';
import { NotFoundError } from '../../shared/errors/not-found-error.js';
import type { CelulaDaEscala, CodigoDaEscala, EscalaCompleta, PessoaDaEscala } from './entrada.js';
import type { Cargo, Turno } from './motor/tipos.js';
import type { LinhaParametro } from './parametros.js';

const dia = (d: Date) => d.toISOString().slice(0, 10);
const naoEncontrada = () => new NotFoundError('Escala não encontrada', 'ESCALA_NAO_ENCONTRADA');

export type NovaPessoa = {
  funcionarioId: string;
  ordem: number;
  cargo: Cargo;
  regime: string;
  folgaFixaDow: number | null;
  ultimoDomingoFolga: string | null;
  equilibrarDomingos: boolean;
  ausencias: {
    tipo: string;
    inicio: string;
    fim: string;
    motivo: string | null;
    contaNaCobertura: boolean;
  }[];
};

export const escalasRepository = (geId: string) => {
  const ativa = { geId, deletedAt: null } as const;

  const carregar = async (id: string): Promise<EscalaCompleta> => {
    const e = await prisma.escala.findFirst({
      where: { id, ...ativa },
      include: {
        codigos: true,
        pessoas: {
          orderBy: { ordem: 'asc' },
          include: { funcionario: true, ausencias: true, celulas: true },
        },
      },
    });
    if (!e) throw naoEncontrada();
    const pessoas: PessoaDaEscala[] = e.pessoas.map((p) => ({
      id: p.id,
      funcionarioId: p.funcionarioId,
      nome: p.funcionario.nome,
      matricula: p.funcionario.matricula,
      ordem: p.ordem,
      cargo: p.cargo as Cargo,
      regime: p.regime,
      folgaFixaDow: p.folgaFixaDow,
      ultimoDomingoFolga: p.ultimoDomingoFolga ? dia(p.ultimoDomingoFolga) : null,
      equilibrarDomingos: p.equilibrarDomingos,
      sexo: p.funcionario.sexo === 'F' || p.funcionario.sexo === 'M' ? p.funcionario.sexo : null,
      ausencias: p.ausencias.map((a) => ({
        id: a.id,
        tipo: a.tipo,
        inicio: dia(a.inicio),
        fim: dia(a.fim),
        motivo: a.motivo,
        contaNaCobertura: a.contaNaCobertura,
      })),
    }));
    const celulas: CelulaDaEscala[] = e.pessoas.flatMap((p) =>
      p.celulas.map((c) => ({
        pessoaId: p.id,
        dia: c.dia,
        codigo: c.codigo,
        origem: c.origem,
        horarios: (c.horarios as Turno | null) ?? null,
      })),
    );
    const codigos: CodigoDaEscala[] = e.codigos.map((c) => ({
      tipo: c.tipo as CodigoDaEscala['tipo'],
      codigo: c.codigo,
      entrada: c.entrada,
      saidaAlmoco: c.saidaAlmoco,
      volta: c.volta,
      saida: c.saida,
      estendido: c.estendido,
    }));
    return {
      id: e.id,
      lojaId: e.lojaId,
      nome: e.nome,
      mes: e.mes,
      inicio: dia(e.inicio),
      fim: dia(e.fim),
      status: e.status,
      atualizadoEm: e.updatedAt.toISOString(),
      pessoas,
      codigos,
      celulas,
    };
  };

  return {
    carregar,

    async loja(lojaId: string) {
      const l = await prisma.loja.findFirst({ where: { id: lojaId, geId, deletedAt: null } });
      if (!l) throw new NotFoundError('Loja não encontrada', 'LOJA_NAO_ENCONTRADA');
      return l;
    },

    async funcionarios(lojaId: string, ids: string[]) {
      return prisma.funcionario.findMany({
        where: { id: { in: ids }, lojaId, geId, deletedAt: null },
      });
    },

    async equipeDaLoja(lojaId: string) {
      return prisma.funcionario.findMany({
        where: { lojaId, geId, deletedAt: null },
        orderBy: [{ entrada: 'asc' }, { nome: 'asc' }],
      });
    },

    async parametros(): Promise<LinhaParametro[]> {
      const rows = await prisma.parametroEscala.findMany();
      return rows.map((r) => ({
        chave: r.chave,
        valor: r.valor,
        vigenciaInicio: dia(r.vigenciaInicio),
      }));
    },

    async criar(d: {
      lojaId: string;
      nome: string;
      mes: string;
      inicio: string;
      fim: string;
      usuario: string;
      pessoas: NovaPessoa[];
      codigos: CodigoDaEscala[];
      celulas: { ordem: number; dia: number; codigo: string }[];
    }) {
      const id = await prisma.$transaction(async (tx) => {
        const e = await tx.escala.create({
          data: {
            geId,
            lojaId: d.lojaId,
            nome: d.nome,
            mes: d.mes,
            inicio: new Date(`${d.inicio}T00:00:00Z`),
            fim: new Date(`${d.fim}T00:00:00Z`),
            criadoPor: d.usuario,
            atualizadoPor: d.usuario,
          },
        });
        await tx.escalaCodigoTurno.createMany({
          data: d.codigos.map((c) => ({ ...c, escalaId: e.id })),
        });
        const idsPorOrdem = new Map<number, string>();
        for (const p of d.pessoas) {
          const criada = await tx.escalaPessoa.create({
            data: {
              escalaId: e.id,
              funcionarioId: p.funcionarioId,
              ordem: p.ordem,
              cargo: p.cargo,
              regime: p.regime,
              folgaFixaDow: p.folgaFixaDow,
              ultimoDomingoFolga: p.ultimoDomingoFolga
                ? new Date(`${p.ultimoDomingoFolga}T00:00:00Z`)
                : null,
              equilibrarDomingos: p.equilibrarDomingos,
              ausencias: {
                create: p.ausencias.map((a) => ({
                  tipo: a.tipo,
                  inicio: new Date(`${a.inicio}T00:00:00Z`),
                  fim: new Date(`${a.fim}T00:00:00Z`),
                  motivo: a.motivo,
                  contaNaCobertura: a.contaNaCobertura,
                })),
              },
            },
          });
          idsPorOrdem.set(p.ordem, criada.id);
        }
        await tx.escalaCelula.createMany({
          data: d.celulas.map((c) => ({
            escalaPessoaId: idsPorOrdem.get(c.ordem)!,
            dia: c.dia,
            codigo: c.codigo,
            origem: 'gerada',
          })),
        });
        return e.id;
      });
      return carregar(id);
    },

    async listar(f: { lojaId?: string; status?: string; q?: string; lojasPermitidas?: string[] }) {
      const rows = await prisma.escala.findMany({
        where: {
          ...ativa,
          ...(f.lojaId ? { lojaId: f.lojaId } : {}),
          ...(f.lojasPermitidas ? { lojaId: f.lojaId ? f.lojaId : { in: f.lojasPermitidas } } : {}),
          ...(f.status ? { status: f.status } : {}),
          ...(f.q ? { nome: { contains: f.q, mode: 'insensitive' as const } } : {}),
        },
        include: { loja: { select: { codigo: true, nome: true } } },
        orderBy: { updatedAt: 'desc' },
        take: 200,
      });
      return rows.map((r) => ({
        id: r.id,
        nome: r.nome,
        lojaId: r.lojaId,
        lojaCodigo: r.loja.codigo,
        lojaNome: r.loja.nome,
        mes: r.mes,
        inicio: dia(r.inicio),
        fim: dia(r.fim),
        status: r.status,
        atualizadoEm: r.updatedAt.toISOString(),
        atualizadoPor: r.atualizadoPor,
      }));
    },

    async lojaDaEscala(id: string) {
      const e = await prisma.escala.findFirst({
        where: { id, ...ativa },
        select: { lojaId: true },
      });
      if (!e) throw naoEncontrada();
      return e.lojaId;
    },

    async vendasDaLoja(lojaId: string) {
      const c = await prisma.carga.findFirst({
        where: { lojaId, loja: { geId }, tipo: 'BASE', ativa: true },
        include: { vendas: true },
      });
      return (c?.vendas ?? []).map((v) => ({
        data: dia(v.data),
        hora: v.hora,
        venda: v.venda,
        margem: v.cmv === null ? null : v.venda - v.cmv,
        clientes: v.clientes,
        unidades: v.unidades,
      }));
    },

    async gravarCelulas(
      escalaId: string,
      usuario: string,
      mudancas: {
        pessoaId: string;
        dia: number;
        codigo: string;
        origem: string;
        horarios?: Turno | null;
      }[],
      ajuste?: {
        pessoaId: string;
        escopo: string;
        antes: { dia: number; antes: string; depois: string }[];
      },
    ) {
      await prisma.$transaction(async (tx) => {
        for (const m of mudancas) {
          const horarios = m.horarios
            ? (m.horarios as unknown as Prisma.InputJsonValue)
            : Prisma.JsonNull;
          await tx.escalaCelula.upsert({
            where: { escalaPessoaId_dia: { escalaPessoaId: m.pessoaId, dia: m.dia } },
            create: {
              escalaPessoaId: m.pessoaId,
              dia: m.dia,
              codigo: m.codigo,
              origem: m.origem,
              horarios,
            },
            update: { codigo: m.codigo, origem: m.origem, horarios },
          });
        }
        if (ajuste)
          await tx.escalaAjuste.create({
            data: {
              escalaId,
              escalaPessoaId: ajuste.pessoaId,
              escopo: ajuste.escopo,
              mudancas: ajuste.antes as unknown as Prisma.InputJsonValue,
              feitoPor: usuario,
            },
          });
        await tx.escala.update({ where: { id: escalaId }, data: { atualizadoPor: usuario } });
      });
    },

    async ultimoAjuste(escalaId: string) {
      return prisma.escalaAjuste.findFirst({
        where: { escalaId, desfeito: false },
        orderBy: { feitoEm: 'desc' },
      });
    },
    async ajustesAtivos(escalaId: string) {
      return prisma.escalaAjuste.findMany({
        where: { escalaId, desfeito: false },
        orderBy: { feitoEm: 'desc' },
      });
    },
    async marcarDesfeitos(ids: string[]) {
      await prisma.escalaAjuste.updateMany({
        where: { id: { in: ids } },
        data: { desfeito: true },
      });
    },

    async status(id: string, status: string, usuario: string) {
      await prisma.escala.update({ where: { id }, data: { status, atualizadoPor: usuario } });
    },

    async salvarCodigo(escalaId: string, c: CodigoDaEscala, codigoAntigo?: string) {
      const alvo = codigoAntigo ?? c.codigo;
      const existe = await prisma.escalaCodigoTurno.findUnique({
        where: { escalaId_codigo: { escalaId, codigo: alvo } },
      });
      if (codigoAntigo && !existe)
        throw new NotFoundError('Turno não encontrado', 'TURNO_NAO_ENCONTRADO');
      if (!codigoAntigo && existe)
        throw new ConflictError('Já existe um turno com este código', 'TURNO_JA_EXISTE');
      if (codigoAntigo)
        await prisma.escalaCodigoTurno.update({
          where: { escalaId_codigo: { escalaId, codigo: alvo } },
          data: {
            tipo: c.tipo,
            entrada: c.entrada,
            saidaAlmoco: c.saidaAlmoco,
            volta: c.volta,
            saida: c.saida,
            estendido: c.estendido,
          },
        });
      else await prisma.escalaCodigoTurno.create({ data: { ...c, escalaId } });
    },
    async turnoEmUso(escalaId: string, codigo: string) {
      return prisma.escalaCelula.count({ where: { codigo, pessoa: { escalaId } } });
    },
    async excluirCodigo(escalaId: string, codigo: string) {
      await prisma.escalaCodigoTurno.deleteMany({ where: { escalaId, codigo } });
    },

    async excluir(id: string) {
      await prisma.escala.update({ where: { id }, data: { deletedAt: new Date() } });
    },
  };
};

export type EscalasRepository = ReturnType<typeof escalasRepository>;
