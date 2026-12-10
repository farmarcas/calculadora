import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GE_INICIAL_ID } from '../../shared/ge.js';
import { prisma } from '../../shared/database/prisma.js';
import { criarGe, limparGes, postLoja, reqGe } from '../../shared/testing/ge.js';

const admin = { 'X-Perfil': 'TENANT_ADMIN', 'X-GE': GE_INICIAL_ID };
const consulta = { 'X-Perfil': 'SCHEDULE_VIEWER', 'X-GE': GE_INICIAL_ID };

const limpar = async () => {
  await prisma.escalaAjuste.deleteMany();
  await prisma.escalaCelula.deleteMany();
  await prisma.escalaAusencia.deleteMany();
  await prisma.escalaPessoa.deleteMany();
  await prisma.escalaCodigoTurno.deleteMany();
  await prisma.escala.deleteMany();
  // O que outros arquivos de teste podem ter deixado preso à loja.
  await prisma.batida.deleteMany();
  await prisma.importacaoPonto.deleteMany();
  await prisma.simulacao.deleteMany();
  await prisma.carga.deleteMany();
  await prisma.funcionario.deleteMany();
  await prisma.loja.deleteMany();
};

describe('escalas (rotas)', () => {
  let lojaId: string;
  let ids: string[] = [];

  const novoFunc = async (matricula: string, nome: string, funcaoEscala: string) => {
    const r = await reqGe()
      .post('/api/v1/funcionarios')
      .set(admin)
      .send({ matricula, nome, lojaId, funcaoEscala });
    expect(r.status).toBe(201);
    return r.body.id as string;
  };
  const criar = async (extra: Record<string, unknown> = {}) =>
    reqGe()
      .post('/api/v1/escalas')
      .set(admin)
      .send({
        lojaId,
        nome: 'Julho 2027',
        mes: '2027-07',
        pessoas: ids.map((funcionarioId, i) => ({ funcionarioId, folgaFixaDow: (i % 4) + 1 })),
        ...extra,
      });

  beforeEach(async () => {
    await limpar();
    lojaId = (
      await postLoja({
        codigo: '9139',
        nome: 'Farmácia 9139',
        horarios: {
          semana: { abre: '07:00', fecha: '23:00' },
          sabado: { abre: '07:00', fecha: '23:00' },
          domingo: { abre: '07:00', fecha: '22:00' },
        },
      })
    ).body.id;
    ids = [
      await novoFunc('1', 'Ana', 'Atendimento'),
      await novoFunc('2', 'Bruno', 'Atendimento'),
      await novoFunc('3', 'Carla', 'Caixa'),
      await novoFunc('4', 'Fernanda', 'Farmacêutico'),
    ];
  });
  afterEach(limpar);
  afterAll(async () => {
    await limpar();
    await prisma.$disconnect();
  });

  it('cria a escala sugerida, devolve a grade e a análise', async () => {
    const r = await criar();
    expect(r.status).toBe(201);
    expect(r.body.escala.status).toBe('rascunho');
    expect(r.body.escala.pessoas).toHaveLength(4);
    expect(r.body.escala.pessoas.map((p: { cargo: string }) => p.cargo)).toEqual([
      'Atendente',
      'Atendente',
      'Atendente',
      'Farmacêutico',
    ]);
    expect(r.body.escala.celulas).toHaveLength(4 * 31);
    expect(r.body.escala.codigos.length).toBeGreaterThanOrEqual(9);
    expect(r.body.analise.geral.notasDia).toHaveLength(31);
    expect(r.body.analise.porCargo['Atendente'].pessoas).toBe(3);
  });

  it('em branco não cria células', async () => {
    const r = await criar({ modo: 'em_branco' });
    expect(r.status).toBe(201);
    expect(r.body.escala.celulas).toHaveLength(0);
  });

  it('quem só consulta não cria nem ajusta', async () => {
    const r = await reqGe()
      .post('/api/v1/escalas')
      .set(consulta)
      .send({ lojaId, nome: 'X', mes: '2027-07', pessoas: [{ funcionarioId: ids[0] }] });
    expect(r.status).toBe(403);
  });

  it('rejeita pessoa de outra loja', async () => {
    const outra = (await postLoja({ codigo: '5', nome: 'Outra' })).body.id;
    const estranho = (
      await reqGe()
        .post('/api/v1/funcionarios')
        .set(admin)
        .send({ matricula: '9', nome: 'Zé', lojaId: outra })
    ).body.id;
    const r = await criar({ pessoas: [{ funcionarioId: estranho }] });
    expect(r.status).toBe(400);
  });

  it('ajuste pontual e semanal, com histórico e desfazer', async () => {
    const e = (await criar()).body.escala;
    const pessoa = e.pessoas[0].id;
    const antes = e.celulas.find(
      (c: { pessoaId: string; dia: number }) => c.pessoaId === pessoa && c.dia === 6,
    ).codigo;
    const p = await reqGe()
      .patch(`/api/v1/escalas/${e.id}/celulas`)
      .set(admin)
      .send({ pessoaId: pessoa, dia: 6, codigo: 'F', escopo: 'pontual' });
    expect(p.status).toBe(200);
    const cel = (r: typeof p, dia: number) =>
      r.body.escala.celulas.find(
        (c: { pessoaId: string; dia: number }) => c.pessoaId === pessoa && c.dia === dia,
      );
    expect(cel(p, 6)).toMatchObject({ codigo: 'F', origem: 'pontual' });
    // semanal: dia 6/07/2027 é terça; as outras terças viram F
    const s = await reqGe()
      .patch(`/api/v1/escalas/${e.id}/celulas`)
      .set(admin)
      .send({ pessoaId: pessoa, dia: 13, codigo: 'F', escopo: 'semanal' });
    expect([13, 20, 27].every((d) => cel(s, d).codigo === 'F')).toBe(true);
    const d1 = await reqGe().post(`/api/v1/escalas/${e.id}/desfazer`).set(admin);
    expect(d1.status).toBe(200);
    expect(cel(d1, 20).origem).not.toBe('semanal');
    const limpo = await reqGe().post(`/api/v1/escalas/${e.id}/limpar-ajustes`).set(admin);
    expect(limpo.status).toBe(200);
    expect(cel(limpo, 6).codigo).toBe(antes);
    const vazio = await reqGe().post(`/api/v1/escalas/${e.id}/desfazer`).set(admin);
    expect(vazio.status).toBe(409);
  });

  it('o ajuste semanal não passa por cima de ausência', async () => {
    const e = (
      await criar({
        pessoas: ids.map((funcionarioId, i) => ({
          funcionarioId,
          ausencias: i === 0 ? [{ tipo: 'ferias', inicio: '2027-07-20', fim: '2027-07-22' }] : [],
        })),
      })
    ).body.escala;
    const pessoa = e.pessoas[0].id;
    expect(
      e.celulas.find(
        (c: { pessoaId: string; dia: number }) => c.pessoaId === pessoa && c.dia === 20,
      ).codigo,
    ).toBe('AUS');
    const r = await reqGe()
      .patch(`/api/v1/escalas/${e.id}/celulas`)
      .set(admin)
      .send({ pessoaId: pessoa, dia: 6, codigo: 'F', escopo: 'semanal' });
    expect(
      r.body.escala.celulas.find(
        (c: { pessoaId: string; dia: number }) => c.pessoaId === pessoa && c.dia === 20,
      ).codigo,
    ).toBe('AUS');
  });

  it('descanso curto vira erro e "corrigir" sugere um turno que resolve', async () => {
    const e = (await criar({ modo: 'em_branco' })).body.escala;
    const pessoa = e.pessoas[0].id;
    const aj = (dia: number, codigo: string) =>
      reqGe()
        .patch(`/api/v1/escalas/${e.id}/celulas`)
        .set(admin)
        .send({ pessoaId: pessoa, dia, codigo });
    await aj(14, '3');
    const r = await aj(15, '4');
    const erro = r.body.analise.geral.achados.find(
      (a: { tipo: string; pessoaId?: string }) => a.tipo === 'descanso',
    );
    expect(erro).toMatchObject({ gravidade: 'erro', pessoaId: pessoa, dia: 15 });
    const c = await reqGe()
      .post(`/api/v1/escalas/${e.id}/corrigir`)
      .set(admin)
      .send({ pessoaId: pessoa, dia: 15 });
    expect(c.body.sugestao.codigo).not.toBe('4');
  });

  it('publicar bloqueia com a lista de erros; só dá certo sem erro', async () => {
    const e = (await criar()).body.escala;
    const r = await reqGe().post(`/api/v1/escalas/${e.id}/publicar`).set(admin);
    // um único farmacêutico não cobre as 16 h do dia: a lei manda erro
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe('ESCALA_COM_ERROS');
    expect(r.body.error.details.length).toBeGreaterThan(0);
    expect(r.body.error.details.some((d: { tipo: string }) => d.tipo === 'farmaceutico')).toBe(
      true,
    );
  });

  it('agendar e desagendar; ajustar escala ativa é recusado', async () => {
    const e = (await criar()).body.escala;
    expect((await reqGe().post(`/api/v1/escalas/${e.id}/desagendar`).set(admin)).status).toBe(409);
    const ag = await reqGe().post(`/api/v1/escalas/${e.id}/agendar`).set(admin);
    expect(ag.body.escala.status).toBe('agendada');
    const de = await reqGe().post(`/api/v1/escalas/${e.id}/desagendar`).set(admin);
    expect(de.body.escala.status).toBe('rascunho');
    await prisma.escala.update({ where: { id: e.id }, data: { status: 'ativa' } });
    const aj = await reqGe()
      .patch(`/api/v1/escalas/${e.id}/celulas`)
      .set(admin)
      .send({ pessoaId: e.pessoas[0].id, dia: 3, codigo: 'F' });
    expect(aj.status).toBe(409);
  });

  it('tabela de horários: cria, edita e não deixa excluir turno em uso', async () => {
    const e = (await criar()).body.escala;
    const base = { tipo: 'semana', entrada: 480, saidaAlmoco: 720, volta: 780, saida: 1020 };
    const novo = await reqGe()
      .post(`/api/v1/escalas/${e.id}/codigos-turno`)
      .set(admin)
      .send({ ...base, codigo: '5' });
    expect(novo.status).toBe(201);
    expect(
      (
        await reqGe()
          .post(`/api/v1/escalas/${e.id}/codigos-turno`)
          .set(admin)
          .send({ ...base, codigo: '5' })
      ).status,
    ).toBe(409);
    const edit = await reqGe()
      .patch(`/api/v1/escalas/${e.id}/codigos-turno/5`)
      .set(admin)
      .send({ ...base, codigo: '5', saida: 1030 });
    expect(edit.body.escala.codigos.find((c: { codigo: string }) => c.codigo === '5').saida).toBe(
      1030,
    );
    expect(
      (await reqGe().delete(`/api/v1/escalas/${e.id}/codigos-turno/5`).set(admin)).status,
    ).toBe(200);
    const emUso = e.celulas.find((c: { codigo: string }) => c.codigo === '1').codigo;
    const r = await reqGe().delete(`/api/v1/escalas/${e.id}/codigos-turno/${emUso}`).set(admin);
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe('TURNO_EM_USO');
    const ruim = await reqGe()
      .post(`/api/v1/escalas/${e.id}/codigos-turno`)
      .set(admin)
      .send({ ...base, codigo: '6', saidaAlmoco: 400 });
    expect(ruim.status).toBe(400);
  });

  it('prévia de uma edição de turno: mostra o descanso curto sem gravar', async () => {
    const e = (await criar({ modo: 'em_branco' })).body.escala;
    const pessoa = e.pessoas[0].id;
    const aj = (dia: number, codigo: string) =>
      reqGe()
        .patch(`/api/v1/escalas/${e.id}/celulas`)
        .set(admin)
        .send({ pessoaId: pessoa, dia, codigo });
    await aj(14, '3');
    await aj(15, '1');
    const antes = await reqGe().post(`/api/v1/escalas/${e.id}/analisar`).set(admin).send({});
    expect(
      antes.body.analise.geral.achados.filter((a: { tipo: string }) => a.tipo === 'descanso'),
    ).toHaveLength(1);
    const previa = await reqGe()
      .post(`/api/v1/escalas/${e.id}/analisar`)
      .set(admin)
      .send({
        codigos: [{ codigo: '1', entrada: 600, saidaAlmoco: 800, volta: 860, saida: 1000 }],
      });
    expect(previa.status).toBe(200);
    expect(
      previa.body.analise.geral.achados.filter((a: { tipo: string }) => a.tipo === 'descanso'),
    ).toHaveLength(0);
    const salvo = (
      await reqGe().get(`/api/v1/escalas/${e.id}`).set(admin)
    ).body.escala.codigos.find((c: { codigo: string }) => c.codigo === '1');
    expect(salvo.entrada).toBe(410);
  });

  it('mulher que trabalha dois domingos seguidos gera alerta, sem expor o sexo na resposta', async () => {
    await prisma.funcionario.update({ where: { id: ids[0]! }, data: { sexo: 'F' } });
    const e = (await criar({ modo: 'em_branco' })).body.escala;
    expect(JSON.stringify(e)).not.toContain('sexo');
    const pessoa = e.pessoas[0].id;
    const aj = (dia: number) =>
      reqGe()
        .patch(`/api/v1/escalas/${e.id}/celulas`)
        .set(admin)
        .send({ pessoaId: pessoa, dia, codigo: 'D1' });
    await aj(4);
    const r = await aj(11);
    expect(JSON.stringify(r.body)).not.toContain('sexo');
    const alerta = r.body.analise.geral.achados.find(
      (a: { tipo: string }) => a.tipo === 'domingoFeminino',
    );
    expect(alerta).toMatchObject({ gravidade: 'aviso', pessoaId: pessoa, dia: 11 });
    // o mesmo para um homem não alerta
    await prisma.funcionario.update({ where: { id: ids[0]! }, data: { sexo: 'M' } });
    const depois = await reqGe().post(`/api/v1/escalas/${e.id}/analisar`).set(admin).send({});
    expect(
      depois.body.analise.geral.achados.some((a: { tipo: string }) => a.tipo === 'domingoFeminino'),
    ).toBe(false);
  });

  it('visão do dia: curva, presentes e nota; mover horário aparece como ajuste', async () => {
    const e = (await criar()).body.escala;
    const d = await reqGe().get(`/api/v1/escalas/${e.id}/dia/2027-07-14`).set(admin);
    expect(d.status).toBe(200);
    expect(d.body.horas.length).toBe(16);
    expect(d.body.pessoas).toHaveLength(4);
    const trabalhando = d.body.pessoas.find((p: { turno: unknown }) => p.turno);
    const m = await reqGe()
      .put(`/api/v1/escalas/${e.id}/pessoas/${trabalhando.pessoaId}/dias/14/horarios`)
      .set(admin)
      .send({ entrada: 420, saidaAlmoco: 720, volta: 780, saida: 960 });
    expect(m.status).toBe(200);
    expect(
      m.body.escala.celulas.find(
        (c: { pessoaId: string; dia: number }) =>
          c.pessoaId === trabalhando.pessoaId && c.dia === 14,
      ).horarios,
    ).toMatchObject({ entrada: 420 });
    const volta = await reqGe().post(`/api/v1/escalas/${e.id}/desfazer`).set(admin);
    expect(
      volta.body.escala.celulas.find(
        (c: { pessoaId: string; dia: number }) =>
          c.pessoaId === trabalhando.pessoaId && c.dia === 14,
      ).horarios,
    ).toBeNull();
    expect((await reqGe().get(`/api/v1/escalas/${e.id}/dia/2027-08-01`).set(admin)).status).toBe(
      400,
    );
  });

  it('lista, duplica, sugere folgas e responde 501 nas etapas futuras', async () => {
    const e = (await criar()).body.escala;
    const l = await reqGe().get(`/api/v1/escalas?lojaId=${lojaId}`).set(admin);
    expect(l.body.itens).toHaveLength(1);
    expect((await reqGe().get(`/api/v1/escalas?q=zzz`).set(admin)).body.itens).toHaveLength(0);
    const dup = await reqGe().post(`/api/v1/escalas/${e.id}/duplicar`).set(admin);
    expect(dup.status).toBe(201);
    expect(dup.body.escala.nome).toBe('Cópia de Julho 2027');
    expect(dup.body.escala.celulas).toHaveLength(e.celulas.length);
    const s = await reqGe().get(`/api/v1/escalas/sugestao-folgas?lojaId=${lojaId}`).set(admin);
    expect(s.body.equipe).toHaveLength(4);
    expect(Object.keys(s.body.folgaSugerida)).toHaveLength(4);
    expect((await reqGe().get(`/api/v1/escalas/${e.id}/feriados`).set(admin)).status).toBe(501);
  });

  it('outro grupo não enxerga a escala', async () => {
    const e = (await criar()).body.escala;
    await limparGes();
    const outro = await criarGe('999', 'Outro');
    const r = await reqGe(outro.id)
      .get(`/api/v1/escalas/${e.id}`)
      .set({ 'X-Perfil': 'TENANT_ADMIN' });
    expect(r.status).toBe(404);
    await limparGes();
  });
});
