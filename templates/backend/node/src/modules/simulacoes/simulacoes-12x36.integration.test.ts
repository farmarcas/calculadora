import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { GE_INICIAL_ID } from '../../shared/ge.js';
import { postLoja, reqGe } from '../../shared/testing/ge.js';
import { prisma } from '../../shared/database/prisma.js';

// Spec 066: regime 12x36 de ponta a ponta (cadastro → simulação). A semana B é derivada pelo servidor.
const admin = { 'X-Perfil': 'TENANT_ADMIN', 'X-GE': GE_INICIAL_ID };

describe('regime 12x36 (rotas)', () => {
  let lojaId: string;
  beforeEach(async () => {
    await prisma.auditoria.deleteMany();
    await prisma.simulacao.deleteMany();
    await prisma.carga.deleteMany();
    await prisma.funcionario.deleteMany();
    await prisma.loja.deleteMany();
    const l = await postLoja({
      codigo: '001',
      nome: 'Centro',
      horarios: { semana: { abre: '07:00', fecha: '19:00' } },
    });
    lojaId = l.body.id;
  });
  afterAll(async () => {
    await prisma.$disconnect();
  });

  const pessoa = (matricula: string, nome: string, dias: number[], regime?: string) =>
    reqGe()
      .post('/api/v1/funcionarios')
      .set(admin)
      .send({
        matricula,
        nome,
        lojaId,
        funcaoEscala: 'Farmacêutico',
        cargo: 'Farmacêutico',
        entrada: '07:00',
        saida: '19:00',
        dias,
        cargaMensalH: 220,
        ...(regime ? { regime } : {}),
      });

  it('normaliza "12 x 36" no cadastro e devolve o regime', async () => {
    const r = await pessoa('F1', 'Ana', [0, 2, 4], '12 x 36');
    expect(r.status).toBe(201);
    expect(r.body.regime).toBe('12x36');
    expect((await pessoa('F2', 'Bia', [0, 1], '6x1')).body.regime).toBe('6x1');
  });

  it('simulação com 12x36: carrega o regime no quadro, devolve o ciclo A/B e não dá erro falso de jornada', async () => {
    await pessoa('F1', 'Ana', [0, 2, 4], '12x36');
    await pessoa('F2', 'Bia', [1, 3], '12x36');
    const r = await reqGe()
      .post(`/api/v1/lojas/${lojaId}/simulacoes`)
      .set(admin)
      .send({ nome: '12x36', regra: 'r42' });
    expect(r.status).toBe(201);
    expect(r.body.quadro.map((p: { regime?: string }) => p.regime)).toEqual(['12x36', '12x36']);
    expect(r.body.avaliacao.ciclo.semanas).toEqual(['A', 'B']);
    const regras = [...r.body.avaliacao.erros, ...r.body.avaliacao.avisos].map(
      (a: { regra: string }) => a.regra,
    );
    for (const x of ['jornada-diaria', 'jornada-semanal', 'interjornada', 'folgas'])
      expect(regras).not.toContain(x);
  });

  it('sem ninguém em 12x36 a resposta não traz ciclo', async () => {
    await pessoa('F1', 'Ana', [0, 1, 2, 3, 4]);
    const r = await reqGe()
      .post(`/api/v1/lojas/${lojaId}/simulacoes`)
      .set(admin)
      .send({ nome: 'Padrão', regra: 'r42' });
    expect(r.status).toBe(201);
    expect(r.body.avaliacao.ciclo).toBeUndefined();
  });
});
