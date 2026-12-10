import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { postLoja, reqGe } from '../../shared/testing/ge.js';
import { prisma } from '../../shared/database/prisma.js';
import { GE_INICIAL_ID } from '../../shared/ge.js';

const admin = { 'X-Perfil': 'TENANT_ADMIN', 'X-GE': GE_INICIAL_ID };
const operador = { 'X-Perfil': 'PLATFORM_OPERATOR', 'X-GE': GE_INICIAL_ID };

const planilha = async (
  lojas: string[][],
  funcs: string[][],
  cabL = ['Cód_Loja', 'Nome_Loja'],
  cabF = ['ID_Colaborador', 'Nome_Colaborador', 'Cod_Loja', 'Funcao'],
) => {
  const wb = new ExcelJS.Workbook();
  wb.addWorksheet('Filiais').addRows([cabL, ...lojas]);
  wb.addWorksheet('Quadro').addRows([cabF, ...funcs]);
  return Buffer.from(await wb.xlsx.writeBuffer());
};

describe('cadastros (rotas)', () => {
  beforeEach(async () => {
    await prisma.batida.deleteMany();
    await prisma.importacaoPonto.deleteMany();
    await prisma.simulacao.deleteMany();
    await prisma.carga.deleteMany();
    await prisma.funcionario.deleteMany();
    await prisma.loja.deleteMany();
    await prisma.importacaoCadastro.deleteMany();
  });
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('baixa a planilha modelo', async () => {
    const res = await reqGe()
      .get('/api/v1/planilha-modelo')
      .buffer()
      .parse((r, cb) => {
        const c: Buffer[] = [];
        r.on('data', (d: Buffer) => c.push(d));
        r.on('end', () => cb(null, Buffer.concat(c)));
      });
    expect(res.status).toBe(200);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(res.body as ArrayBuffer);
    expect(wb.worksheets.map((w) => w.name)).toEqual(['Lojas', 'Funcionários', 'Como preencher']);
  });

  it('importa planilha fora do modelo: sugere, confirma e não duplica ao reenviar', async () => {
    const arq = await planilha(
      [['001', 'Centro']],
      [
        ['F1', 'Ana', '001', 'Balconista'],
        ['F2', 'Bia', '999', 'Caixa'],
      ],
    );

    const prev = await reqGe()
      .post('/api/v1/importacoes/cadastro')
      .set(operador)
      .attach('arquivo', arq, 'x.xlsx');
    expect(prev.status).toBe(201);
    expect(prev.body.mapeamento.lojas.aba).toBe('Filiais');
    expect(prev.body.mapeamento.funcionarios.colunas.loja).toBe(2);

    const ok = await reqGe()
      .post(`/api/v1/importacoes/cadastro/${prev.body.id}/confirmar`)
      .set(operador)
      .send({ mapeamento: prev.body.mapeamento });
    expect(ok.status).toBe(200);
    expect(ok.body.lojas.novos).toBe(1);
    expect(ok.body.funcionarios.novos).toBe(1);
    expect(ok.body.erros[0].motivo).toContain('loja 999 não existe');

    const prev2 = await reqGe()
      .post('/api/v1/importacoes/cadastro')
      .set(operador)
      .attach('arquivo', arq, 'x.xlsx');
    const again = await reqGe()
      .post(`/api/v1/importacoes/cadastro/${prev2.body.id}/confirmar`)
      .set(operador)
      .send({ mapeamento: prev2.body.mapeamento });
    expect(again.body.lojas).toEqual({ novos: 0, atualizados: 1 });
    expect(await prisma.loja.count()).toBe(1);
    expect(await prisma.funcionario.count()).toBe(1);
    expect((await prisma.funcionario.findFirstOrThrow()).funcaoEscala).toBe('Atendimento');
  });

  it('bloqueia escrita para quem só consulta', async () => {
    const res = await reqGe().post('/api/v1/lojas').send({ codigo: '1', nome: 'Loja' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('SEM_PERMISSAO');
  });

  it('cria, lista, edita e remove loja; recusa código repetido e loja com funcionários', async () => {
    const c = await postLoja({ codigo: '010', nome: 'Loja Dez' });
    expect(c.status).toBe(201);
    expect((await postLoja({ codigo: '010', nome: 'Outra' })).status).toBe(409);
    const f = await reqGe()
      .post('/api/v1/funcionarios')
      .set(admin)
      .send({ matricula: 'M1', nome: 'Carla', lojaId: c.body.id, funcaoEscala: 'Caixa' });
    expect(f.status).toBe(201);
    expect((await reqGe().delete(`/api/v1/lojas/${c.body.id}`).set(operador)).status).toBe(409);
    expect(
      (await reqGe().patch(`/api/v1/lojas/${c.body.id}`).set(admin).send({ nome: 'Dez Novo' })).body
        .nome,
    ).toBe('Dez Novo');
    expect((await reqGe().get('/api/v1/funcionarios?lojaId=' + c.body.id)).body.meta.total).toBe(1);
    expect((await reqGe().delete(`/api/v1/funcionarios/${f.body.id}`).set(admin)).status).toBe(204);
    expect((await reqGe().delete(`/api/v1/lojas/${c.body.id}`).set(operador)).status).toBe(204);
  });

  it('a listagem de lojas traz quantos funcionários ativos cada loja tem, sem depender da página de funcionários', async () => {
    const a = await postLoja({ codigo: '012', nome: 'Loja Doze' });
    const b = await postLoja({ codigo: '013', nome: 'Loja Treze' });
    const novo = (matricula: string, lojaId: string) =>
      reqGe()
        .post('/api/v1/funcionarios')
        .set(admin)
        .send({ matricula, nome: `Pessoa ${matricula}`, lojaId });
    await novo('C1', a.body.id);
    await novo('C2', a.body.id);
    const removido = await novo('C3', a.body.id);
    await novo('C4', b.body.id);
    // remover não conta
    await reqGe().delete(`/api/v1/funcionarios/${removido.body.id}`).set(admin);
    const lojas = (await reqGe().get('/api/v1/lojas?pageSize=50').set(admin)).body.data;
    const conta = (codigo: string) =>
      lojas.find((l: { codigo: string }) => l.codigo === codigo).funcionarios;
    expect(conta('012')).toBe(2);
    expect(conta('013')).toBe(1);
  });

  it('horário fixo do funcionário: padrão falso, grava, edita e volta na listagem', async () => {
    const c = await postLoja({ codigo: '011', nome: 'Loja Onze' });
    const f = await reqGe()
      .post('/api/v1/funcionarios')
      .set(admin)
      .send({ matricula: 'HF1', nome: 'Dani', lojaId: c.body.id, funcaoEscala: 'Farmacêutico' });
    expect(f.status).toBe(201);
    expect(f.body.horarioFixo).toBe(false);
    const p = await reqGe()
      .patch(`/api/v1/funcionarios/${f.body.id}`)
      .set(admin)
      .send({ horarioFixo: true });
    expect(p.body.horarioFixo).toBe(true);
    const lista = await reqGe().get('/api/v1/funcionarios?lojaId=' + c.body.id);
    expect(lista.body.data[0].horarioFixo).toBe(true);
    expect(
      (
        await reqGe()
          .patch(`/api/v1/funcionarios/${f.body.id}`)
          .set(admin)
          .send({ horarioFixo: 'sim' })
      ).status,
    ).toBe(400);
  });

  it('sexo do funcionário: dono grava e edita; gestor e consulta não recebem nem gravam o campo', async () => {
    const gestor = { 'X-Perfil': 'SCHEDULE_MANAGER', 'X-GE': GE_INICIAL_ID };
    const consulta = { 'X-Perfil': 'SCHEDULE_VIEWER', 'X-GE': GE_INICIAL_ID };
    const c = await postLoja({ codigo: '015', nome: 'Loja Quinze' });
    const base = { matricula: 'SX1', nome: 'Ana', lojaId: c.body.id, funcaoEscala: 'Caixa' };
    // dono grava na criação, edita e limpa
    const f = await reqGe()
      .post('/api/v1/funcionarios')
      .set(admin)
      .send({ ...base, sexo: 'F' });
    expect(f.status).toBe(201);
    expect(f.body.sexo).toBe('F');
    expect(
      (await reqGe().patch(`/api/v1/funcionarios/${f.body.id}`).set(admin).send({ sexo: 'M' })).body
        .sexo,
    ).toBe('M');
    // valor fora de F/M é recusado
    expect(
      (await reqGe().patch(`/api/v1/funcionarios/${f.body.id}`).set(admin).send({ sexo: 'X' }))
        .status,
    ).toBe(400);
    // gestor: não grava (403), e a resposta de uma edição comum não traz o campo
    for (const body of [{ sexo: 'F' }, { sexo: null }])
      expect(
        (await reqGe().patch(`/api/v1/funcionarios/${f.body.id}`).set(gestor).send(body)).status,
      ).toBe(403);
    expect(
      (
        await reqGe()
          .post('/api/v1/funcionarios')
          .set(gestor)
          .send({ ...base, matricula: 'SX2', sexo: 'F' })
      ).status,
    ).toBe(403);
    const editado = await reqGe()
      .patch(`/api/v1/funcionarios/${f.body.id}`)
      .set(gestor)
      .send({ cargo: 'Caixa sênior' });
    expect(editado.status).toBe(200);
    expect('sexo' in editado.body).toBe(false);
    const criadoPeloGestor = await reqGe()
      .post('/api/v1/funcionarios')
      .set(gestor)
      .send({ ...base, matricula: 'SX3' });
    expect('sexo' in criadoPeloGestor.body).toBe(false);
    // listagem: dono e operador veem; gestor e consulta não
    const ver = async (h: Record<string, string>) =>
      (await reqGe().get(`/api/v1/funcionarios?lojaId=${c.body.id}&busca=Ana`).set(h)).body.data[0];
    expect((await ver(admin)).sexo).toBe('M');
    expect((await ver(operador)).sexo).toBe('M');
    for (const h of [gestor, consulta]) expect('sexo' in (await ver(h))).toBe(false);
    // o gestor não apagou nem mudou o valor guardado
    expect((await prisma.funcionario.findUnique({ where: { id: f.body.id } }))?.sexo).toBe('M');
    // dono limpa com null: volta a "não informado"
    const limpo = await reqGe()
      .patch(`/api/v1/funcionarios/${f.body.id}`)
      .set(admin)
      .send({ sexo: null });
    expect(limpo.body.sexo).toBeUndefined();
    expect((await prisma.funcionario.findUnique({ where: { id: f.body.id } }))?.sexo).toBeNull();
    // a auditoria não guarda o valor do sexo
    const aud = await prisma.auditoria.findMany({ where: { alvoId: f.body.id } });
    expect(JSON.stringify(aud)).not.toMatch(/"sexo"/);
  });

  it('loja nova nasce com a convenção coletiva (8h24 por dia) permitida; dá para desligar por loja', async () => {
    const c = await postLoja({ codigo: '014', nome: 'Loja Catorze' });
    expect(c.status).toBe(201);
    const nasceu = await prisma.loja.findUnique({ where: { id: c.body.id } });
    expect(nasceu?.convencao8h24).toBe(true);
    const off = await reqGe()
      .put(`/api/v1/lojas/${c.body.id}/configuracao`)
      .set({ 'X-Perfil': 'TENANT_ADMIN', 'X-GE': GE_INICIAL_ID })
      .send({ convencao8h24: false });
    expect(off.status).toBe(200);
    expect((await prisma.loja.findUnique({ where: { id: c.body.id } }))?.convencao8h24).toBe(false);
  });

  describe('horário da loja por dia da semana', () => {
    const dia = (abre: string, fecha: string) => ({ aberta: true, abre, fecha });
    const semanaCompleta = {
      versao: 2,
      dias: [
        dia('08:00', '22:00'),
        dia('08:00', '22:00'),
        dia('08:00', '22:00'),
        dia('08:00', '22:00'),
        dia('08:00', '22:00'),
        dia('08:00', '20:00'),
        { aberta: false },
      ],
    };

    it('guarda os sete dias como informados e devolve o mesmo ao reabrir', async () => {
      const c = await postLoja({ codigo: '010', nome: 'Semana', horarios: semanaCompleta });
      expect(c.status).toBe(201);
      expect(c.body.horarios.dias).toHaveLength(7);
      expect(c.body.horarios.dias[5]).toEqual({ aberta: true, abre: '08:00', fecha: '20:00' });
      expect(c.body.horarios.dias[6]).toEqual({ aberta: false });
      const lida = (await reqGe().get('/api/v1/lojas').set(admin)).body.data.find(
        (l: { codigo: string }) => l.codigo === '010',
      );
      expect(lida.horarios).toEqual(c.body.horarios);
    });

    it('loja 24 horas: sete dias de 00:00 a 24:00, e um dia pode ser ajustado depois', async () => {
      const h24 = { aberta: true, h24: true };
      const c = await postLoja({
        codigo: '024',
        nome: 'Vinte e quatro',
        horarios: { versao: 2, dias: Array.from({ length: 7 }, () => h24) },
      });
      expect(c.status).toBe(201);
      expect(
        c.body.horarios.dias.every(
          (d: { h24: boolean; abre: string; fecha: string }) =>
            d.h24 && d.abre === '00:00' && d.fecha === '24:00',
        ),
      ).toBe(true);
      const dias = [...c.body.horarios.dias];
      dias[6] = { aberta: false };
      const e = await reqGe()
        .patch(`/api/v1/lojas/${c.body.id}`)
        .set(admin)
        .send({ horarios: { versao: 2, dias } });
      expect(e.body.horarios.dias[6]).toEqual({ aberta: false });
      expect(e.body.horarios.dias[0].h24).toBe(true);
    });

    it('o formato antigo continua aceito e sai como o novo; loja antiga lida do banco também', async () => {
      const c = await postLoja({
        codigo: '011',
        nome: 'Antiga',
        horarios: {
          semana: { abre: '08:00', fecha: '22:00' },
          domingo: { abre: '09:00', fecha: '13:00' },
        },
      });
      expect(c.status).toBe(201);
      expect(c.body.horarios.dias.map((d: { aberta: boolean }) => d.aberta)).toEqual([
        true,
        true,
        true,
        true,
        true,
        false,
        true,
      ]);
      // gravada direto no banco no formato antigo (como as lojas de antes desta mudança)
      await prisma.loja.update({
        where: { id: c.body.id },
        data: { horarios: { semana: { abre: '07:00', fecha: '19:00' } } },
      });
      const lida = (await reqGe().get('/api/v1/lojas').set(admin)).body.data.find(
        (l: { codigo: string }) => l.codigo === '011',
      );
      expect(lida.horarios.dias[0]).toEqual({ aberta: true, abre: '07:00', fecha: '19:00' });
      expect(lida.horarios.dias[6]).toEqual({ aberta: false });
    });

    it('importa a planilha do modelo novo: domingo fechado, loja 24h e planilha antiga', async () => {
      const wb = new ExcelJS.Workbook();
      wb.addWorksheet('Lojas').addRows([
        [
          'Código da loja',
          'Nome da loja',
          'Loja 24 horas (Sim/Não)',
          'Abre segunda',
          'Fecha segunda',
          'Abre sábado',
          'Fecha sábado',
          'Abre domingo',
          'Fecha domingo',
        ],
        [
          '020',
          'Com domingo fechado',
          'Não',
          '08:00',
          '22:00',
          '08:00',
          '20:00',
          'Fechada',
          'Fechada',
        ],
        ['021', 'Vinte e quatro', 'Sim', '', '', '', '', '', ''],
        ['022', 'Horário ruim', 'Não', 'cedo', '22:00', '', '', '', ''],
      ]);
      const arq = Buffer.from(await wb.xlsx.writeBuffer());
      const prev = await reqGe()
        .post('/api/v1/importacoes/cadastro')
        .set(operador)
        .attach('arquivo', arq, 'lojas.xlsx');
      expect(prev.status).toBe(201);
      expect(prev.body.mapeamento.lojas.colunas).toMatchObject({
        loja_24h: 2,
        abre_seg: 3,
        abre_dom: 7,
      });
      const ok = await reqGe()
        .post(`/api/v1/importacoes/cadastro/${prev.body.id}/confirmar`)
        .set(operador)
        .send({ mapeamento: prev.body.mapeamento });
      expect(ok.body.lojas).toEqual({ novos: 2, atualizados: 0 });
      expect(ok.body.erros[0].motivo).toContain('Horário de segunda inválido');

      const lojas = (await reqGe().get('/api/v1/lojas?pageSize=50').set(admin)).body.data;
      const l20 = lojas.find((l: { codigo: string }) => l.codigo === '020');
      expect(l20.horariosResumo).toBe(
        'Seg 08:00–22:00 · Ter a sex fechada · Sáb 08:00–20:00 · Dom fechada',
      );
      expect(lojas.find((l: { codigo: string }) => l.codigo === '021').horariosResumo).toBe(
        'Todos os dias 24h',
      );

      // Reimportar sem horário não apaga o que a loja já tem
      const sem = new ExcelJS.Workbook();
      sem.addWorksheet('Lojas').addRows([
        ['Código da loja', 'Nome da loja'],
        ['020', 'Renomeada'],
      ]);
      const p2 = await reqGe()
        .post('/api/v1/importacoes/cadastro')
        .set(operador)
        .attach('arquivo', Buffer.from(await sem.xlsx.writeBuffer()), 'l2.xlsx');
      await reqGe()
        .post(`/api/v1/importacoes/cadastro/${p2.body.id}/confirmar`)
        .set(operador)
        .send({ mapeamento: p2.body.mapeamento });
      const depois = (await reqGe().get('/api/v1/lojas?pageSize=50').set(admin)).body.data.find(
        (l: { codigo: string }) => l.codigo === '020',
      );
      expect(depois.nome).toBe('Renomeada');
      expect(depois.horariosResumo).toContain('Sáb 08:00–20:00');
    });

    it('importa planilha com as colunas antigas (semana, sábado, domingo)', async () => {
      const wb = new ExcelJS.Workbook();
      wb.addWorksheet('Filiais').addRows([
        [
          'Cód_Loja',
          'Razão Social',
          'Abre semana',
          'Fecha semana',
          'Abertura Sábado',
          'Fechamento Sábado',
        ],
        ['030', 'Antiga', '08:00', '22:00', '09:00', '13:00'],
      ]);
      const prev = await reqGe()
        .post('/api/v1/importacoes/cadastro')
        .set(operador)
        .attach('arquivo', Buffer.from(await wb.xlsx.writeBuffer()), 'a.xlsx');
      await reqGe()
        .post(`/api/v1/importacoes/cadastro/${prev.body.id}/confirmar`)
        .set(operador)
        .send({ mapeamento: prev.body.mapeamento });
      const l = (await reqGe().get('/api/v1/lojas?pageSize=50').set(admin)).body.data.find(
        (x: { codigo: string }) => x.codigo === '030',
      );
      expect(l.horariosResumo).toBe('Seg a sex 08:00–22:00 · Sáb 09:00–13:00 · Dom fechada');
    });

    it('recusa fechamento antes da abertura, dia aberto sem horário e semana com dias a menos', async () => {
      const post = (horarios: object) => postLoja({ codigo: '012', nome: 'Erro', horarios });
      const ruim = {
        ...semanaCompleta,
        dias: [dia('22:00', '08:00'), ...semanaCompleta.dias.slice(1)],
      };
      const r = await post(ruim);
      expect(r.status).toBe(400);
      expect(JSON.stringify(r.body.error.details)).toContain(
        'Seg: o fechamento (08:00) precisa ser depois da abertura (22:00)',
      );
      expect(
        (await post({ versao: 2, dias: [{ aberta: true }, ...semanaCompleta.dias.slice(1)] }))
          .status,
      ).toBe(400);
      expect((await post({ versao: 2, dias: semanaCompleta.dias.slice(0, 6) })).status).toBe(400);
      expect((await post({})).status).toBe(400);
    });
  });
  describe('dados da loja: cidade, bandeira e regime tributário', () => {
    const base = { codigo: '020', nome: 'Loja Vinte' };
    const criar = (extra: object) => postLoja({ ...base, ...extra });

    it('grava e devolve cidade, UF, bandeira, CNPJ e regime', async () => {
      const c = await criar({
        cnpj: '11.222.333/0001-81',
        cidade: 'Belo Horizonte',
        uf: 'mg',
        marca: 'Super Popular',
        regimeTributario: 'presumido',
      });
      expect(c.status).toBe(201);
      expect(c.body).toMatchObject({
        cidade: 'Belo Horizonte',
        uf: 'MG',
        marca: 'Super Popular',
        regimeTributario: 'presumido',
      });
      const lido = (await reqGe().get('/api/v1/lojas')).body.data[0];
      expect(lido).toMatchObject({ cidade: 'Belo Horizonte', regimeTributario: 'presumido' });
      const limpo = await reqGe()
        .patch(`/api/v1/lojas/${c.body.id}`)
        .set(admin)
        .send({ regimeTributario: null });
      expect(limpo.body.regimeTributario).toBeNull();
    });

    it('recusa CNPJ inválido, UF inexistente e regime fora das três opções', async () => {
      expect((await criar({ cnpj: '11.222.333/0001-82' })).status).toBe(400);
      expect((await criar({ uf: 'XX' })).status).toBe(400);
      expect((await criar({ regimeTributario: 'mei' })).status).toBe(400);
    });

    it('loja antiga sem cidade nem regime continua abrindo', async () => {
      await prisma.loja.create({ data: { codigo: '021', nome: 'Antiga', geId: GE_INICIAL_ID } });
      const r = await reqGe().get('/api/v1/lojas');
      expect(r.status).toBe(200);
      expect(r.body.data[0].cidade).toBeUndefined();
      expect(r.body.data[0].regimeTributario ?? null).toBeNull();
    });

    it('importa cidade e regime da planilha', async () => {
      const buf = await planilha(
        [['030', 'Loja Trinta', 'Curitiba', 'Lucro Real']],
        [],
        ['Cód_Loja', 'Nome_Loja', 'Cidade', 'Regime tributário'],
      );
      const up = await reqGe()
        .post('/api/v1/importacoes/cadastro')
        .set(operador)
        .attach('arquivo', buf, 'cadastro.xlsx');
      expect(up.status).toBe(201);
      expect(up.body.mapeamento.lojas.colunas).toMatchObject({ cidade: 2, regime_tributario: 3 });
      const conf = await reqGe()
        .post(`/api/v1/importacoes/cadastro/${up.body.id}/confirmar`)
        .set(operador)
        .send({ mapeamento: up.body.mapeamento });
      expect(conf.status).toBe(200);
      const l = await prisma.loja.findFirst({ where: { codigo: '030' } });
      expect(l).toMatchObject({ cidade: 'Curitiba', regimeTributario: 'real' });
    });
  });
  describe('faturamento da loja (só o dono)', () => {
    const gestor = { 'X-Perfil': 'SCHEDULE_MANAGER', 'X-GE': GE_INICIAL_ID };
    const consulta = { 'X-Perfil': 'SCHEDULE_VIEWER', 'X-GE': GE_INICIAL_ID };
    const fat = {
      dias: [12000, 12000, 12000, 12000, 15000, 18000, null],
      mensal: 420000,
    };

    it('o dono grava e lê; gestor e consulta nem recebem o campo', async () => {
      const c = await postLoja({ codigo: '040', nome: 'Loja Quarenta' });
      expect(c.status).toBe(201);
      const gravou = await reqGe()
        .patch(`/api/v1/lojas/${c.body.id}`)
        .set(admin)
        .send({ faturamento: fat });
      expect(gravou.status).toBe(200);
      expect(gravou.body.faturamento).toEqual(fat);
      const dono = (await reqGe().get('/api/v1/lojas').set(admin)).body.data[0];
      expect(dono.faturamento).toEqual(fat);
      for (const perfil of [gestor, consulta]) {
        const l = (await reqGe().get('/api/v1/lojas').set(perfil)).body.data[0];
        expect(l).not.toHaveProperty('faturamento');
        expect(JSON.stringify(l)).not.toContain('420000');
      }
      const ed = await reqGe()
        .patch(`/api/v1/lojas/${c.body.id}`)
        .set(gestor)
        .send({ nome: 'Quarenta Novo' });
      expect(ed.status).toBe(200);
      expect(ed.body).not.toHaveProperty('faturamento');
    });

    it('gestor não consegue gravar faturamento (403) e nada muda', async () => {
      const c = await postLoja({ codigo: '041', nome: 'Loja Quarenta e Um' });
      const r = await reqGe()
        .patch(`/api/v1/lojas/${c.body.id}`)
        .set(gestor)
        .send({ faturamento: fat });
      expect(r.status).toBe(403);
      expect((await prisma.loja.findUnique({ where: { id: c.body.id } }))?.faturamento).toBeNull();
    });

    it('recusa valor negativo, margem acima de 100 e menos de sete dias', async () => {
      const post = (f: object) => postLoja({ codigo: '042', nome: 'Y', faturamento: f });
      expect((await post({ ...fat, dias: [-5, 1, 1, 1, 1, 1, 1] })).status).toBe(400);
      expect((await post({ ...fat, margemPct: 150 })).status).toBe(400);
      expect((await post({ ...fat, dias: [1, 2] })).status).toBe(400);
    });

    it('o faturamento da planilha só vale quando quem envia é o dono; o operador importa a loja e o valor é ignorado com aviso', async () => {
      const cab = ['Cód_Loja', 'Nome_Loja', 'Fat_Seg', 'Fat_Mensal', 'Margem_Pct'];
      const buf = await planilha([['050', 'Loja P', '10000', '300000', '25']], [], cab);
      const up = await reqGe()
        .post('/api/v1/importacoes/cadastro')
        .set(operador)
        .attach('arquivo', buf, 'f.xlsx');
      expect(up.body.mapeamento.lojas.colunas).toMatchObject({
        fat_seg: 2,
        fat_mensal: 3,
      });
      // A coluna de margem de planilhas antigas é reconhecida (não cai em outra coluna) e ignorada.
      expect(up.body.mapeamento.lojas.colunas).toMatchObject({ margem_pct: 4 });
      const ok = await reqGe()
        .post(`/api/v1/importacoes/cadastro/${up.body.id}/confirmar`)
        .set(operador)
        .send({ mapeamento: up.body.mapeamento });
      expect(ok.status).toBe(200);
      expect(ok.body.lojas).toEqual({ novos: 1, atualizados: 0 });
      expect(ok.body.avisos.join(' ')).toContain('só o dono do grupo grava');
      expect((await prisma.loja.findFirst({ where: { codigo: '050' } }))?.faturamento).toBeNull();
      // O dono, na mesma loja que já existe, grava o faturamento (a margem da planilha é ignorada).
      const up2 = await reqGe()
        .post('/api/v1/importacoes/cadastro')
        .set(admin)
        .attach('arquivo', buf, 'f.xlsx');
      expect(up2.body.mapeamento.lojas).not.toBeNull();
      const ok2 = await reqGe()
        .post(`/api/v1/importacoes/cadastro/${up2.body.id}/confirmar`)
        .set(admin)
        .send({ mapeamento: up2.body.mapeamento });
      expect(ok2.body.lojas).toEqual({ novos: 0, atualizados: 1 });
      expect((await prisma.loja.findFirst({ where: { codigo: '050' } }))?.faturamento).toEqual({
        dias: [10000, null, null, null, null, null, null],
        mensal: 300000,
      });
    });

    it('CMV médio: o dono grava e reabre; fora de 0 a 100 é recusado; a margem antiga nunca é gravada (spec 034)', async () => {
      const c = await postLoja({ codigo: '060', nome: 'Loja M' });
      expect(c.status).toBe(201);
      const lerFat = async () =>
        (await prisma.loja.findFirst({ where: { codigo: '060' } }))?.faturamento;
      const salvar = (corpo: object) =>
        reqGe().patch(`/api/v1/lojas/${c.body.id}`).set(admin).send({ faturamento: corpo });
      // loja nova nasce sem CMV médio; a margem enviada é ignorada
      expect((await salvar({ ...fat, margemPct: 28 })).status).toBe(200);
      expect(await lerFat()).not.toHaveProperty('margemPct');
      expect(await lerFat()).not.toHaveProperty('cmvPct');
      // o dono grava o CMV médio e ele volta igual
      expect((await salvar({ ...fat, cmvPct: 65 })).status).toBe(200);
      expect(await lerFat()).toMatchObject({ cmvPct: 65 });
      // salvar o faturamento sem falar do CMV não o apaga; null o limpa
      await salvar({ dias: [1, 1, 1, 1, 1, 1, 1], mensal: 5 });
      expect(await lerFat()).toMatchObject({ mensal: 5, cmvPct: 65 });
      await salvar({ dias: [1, 1, 1, 1, 1, 1, 1], mensal: 5, cmvPct: null });
      expect(await lerFat()).not.toHaveProperty('cmvPct');
      // fora da faixa
      expect((await salvar({ ...fat, cmvPct: 120 })).status).toBe(400);
      expect((await salvar({ ...fat, cmvPct: -5 })).status).toBe(400);
      // gestor não grava faturamento (nem CMV)
      const g = await reqGe()
        .patch(`/api/v1/lojas/${c.body.id}`)
        .set(gestor)
        .send({ faturamento: { ...fat, cmvPct: 10 } });
      expect(g.status).toBe(403);
    });

    it('planilha de Cadastro: a coluna CMV médio (%) preenche o campo e mantém o faturamento; a margem antiga é ignorada', async () => {
      const c = await postLoja({ codigo: '061', nome: 'Loja N' });
      await reqGe()
        .patch(`/api/v1/lojas/${c.body.id}`)
        .set(admin)
        .send({ faturamento: { dias: [3, 3, 3, 3, 3, 3, 3], mensal: 90 } });
      const importar = async (cab: string[], linha: string[]) => {
        const up = await reqGe()
          .post('/api/v1/importacoes/cadastro')
          .set(admin)
          .attach('arquivo', await planilha([linha], [], cab), 'f.xlsx');
        const ok = await reqGe()
          .post(`/api/v1/importacoes/cadastro/${up.body.id}/confirmar`)
          .set(admin)
          .send({ mapeamento: up.body.mapeamento });
        expect(ok.status).toBe(200);
        expect(ok.body.erros ?? []).toEqual([]);
      };
      const lerFat = async () =>
        (await prisma.loja.findFirst({ where: { codigo: '061' } }))?.faturamento;
      // só o CMV médio: o faturamento já guardado fica
      await importar(['Cód_Loja', 'Nome_Loja', 'CMV_Medio_Pct'], ['061', 'Loja N', '65']);
      expect(await lerFat()).toMatchObject({ dias: [3, 3, 3, 3, 3, 3, 3], mensal: 90, cmvPct: 65 });
      // faturamento novo sem a coluna de CMV: o CMV guardado fica
      await importar(
        ['Cód_Loja', 'Nome_Loja', 'Fat_Seg', 'Fat_Mensal'],
        ['061', 'Loja N', '7000', '70000'],
      );
      expect(await lerFat()).toMatchObject({ mensal: 70000, cmvPct: 65 });
      // planilha antiga com a coluna de margem (até 150): importa sem erro e a margem não é gravada
      await importar(
        ['Cód_Loja', 'Nome_Loja', 'Fat_Seg', 'Fat_Mensal', 'Margem_Pct'],
        ['061', 'Loja N', '8000', '80000', '150'],
      );
      expect(await lerFat()).toMatchObject({ mensal: 80000, cmvPct: 65 });
      expect(await lerFat()).not.toHaveProperty('margemPct');
    });
  });
  describe('importação em massa: configuração da loja e horário fixo (spec 014)', () => {
    const gestor = { 'X-Perfil': 'SCHEDULE_MANAGER', 'X-GE': GE_INICIAL_ID };
    const cabL = [
      'Código da loja',
      'Nome da loja',
      'Convenção permite 8h24 (Sim/Não)',
      'Meta de Atendimento (pessoas por hora)',
      'Meta de Farmacêutico (pessoas por hora)',
      'Salário médio de Atendimento',
      'Encargos (%)',
      'Faturamento médio mensal',
    ];
    const cabF = ['Matrícula', 'Nome', 'Código da loja de lotação', 'Horário fixo (Sim/Não)'];
    const importar = async (perfil: Record<string, string>, buf: Buffer) => {
      const up = await reqGe()
        .post('/api/v1/importacoes/cadastro')
        .set(perfil)
        .attach('arquivo', buf, 'f.xlsx');
      const ok = await reqGe()
        .post(`/api/v1/importacoes/cadastro/${up.body.id}/confirmar`)
        .set(perfil)
        .send({ mapeamento: up.body.mapeamento });
      return { up, ok };
    };
    const loja = (codigo: string) => prisma.loja.findFirst({ where: { codigo } });

    beforeEach(async () => {
      await postLoja({ codigo: '070', nome: 'Loja Setenta' });
    });

    it('o dono atualiza loja existente (configuração, custos, faturamento) e a equipe com horário fixo', async () => {
      const buf = await planilha(
        [['070', 'Loja Setenta', 'Sim', '2', '2', '2100', '66', '300000']],
        [
          ['H1', 'Ana', '070', 'Sim'],
          ['H2', 'Bia', '070', 'Não'],
        ],
        cabL,
        cabF,
      );
      const { ok } = await importar(admin, buf);
      expect(ok.status).toBe(200);
      expect(ok.body.lojas).toEqual({ novos: 0, atualizados: 1 });
      expect(ok.body.funcionarios).toEqual({ novos: 2, atualizados: 0 });
      expect(ok.body.erros).toEqual([]);
      const l = await loja('070');
      expect(l?.convencao8h24).toBe(true);
      expect(l?.minimos).toEqual({ Atendimento: 2, Farmacêutico: 2 });
      // o encargo vem do regime da loja: a coluna "Encargos (%)" da planilha (66) é ignorada e avisada
      expect(l?.custos).toEqual({ salarioMedio: { Atendimento: 2100 } });
      expect(ok.body.avisos.join(' ')).toContain('Encargos (%) foi ignorada');
      expect(l?.faturamento).toMatchObject({ mensal: 300000 });
      const fs = await prisma.funcionario.findMany({ orderBy: { matricula: 'asc' } });
      expect(fs.map((f) => [f.matricula, f.horarioFixo])).toEqual([
        ['H1', true],
        ['H2', false],
      ]);
    });

    it('coluna Sexo: o dono grava; vazio mantém; valor estranho vira aviso; o gestor tem a coluna ignorada', async () => {
      const cab = [...cabF, 'Sexo'];
      const buf = await planilha(
        [['070', 'Loja Setenta']],
        [
          ['S1', 'Ana', '070', '', 'Feminino'],
          ['S2', 'Beto', '070', '', 'MASC'],
          ['S3', 'Cris', '070', '', 'outro'],
          ['S4', 'Dani', '070', '', ''],
        ],
        cabL.slice(0, 2),
        cab,
      );
      const { ok } = await importar(admin, buf);
      expect(ok.status).toBe(200);
      expect(ok.body.erros).toEqual([]);
      expect(ok.body.funcionarios).toEqual({ novos: 4, atualizados: 0 });
      expect(ok.body.avisos.join(' ')).toContain('"outro" na coluna Sexo');
      const sexos = async () =>
        Object.fromEntries((await prisma.funcionario.findMany()).map((f) => [f.matricula, f.sexo]));
      expect(await sexos()).toEqual({ S1: 'F', S2: 'M', S3: null, S4: null });
      // reimportar com a coluna vazia não apaga; o gestor não consegue gravar sexo
      const novo = await planilha(
        [['070', 'Loja Setenta']],
        [
          ['S1', 'Ana', '070', '', ''],
          ['S3', 'Cris', '070', '', 'Feminino'],
        ],
        cabL.slice(0, 2),
        cab,
      );
      const r = await importar(gestor, novo);
      expect(r.ok.status).toBe(200);
      expect(r.ok.body.avisos.join(' ')).toContain('coluna Sexo foi ignorada');
      expect(await sexos()).toEqual({ S1: 'F', S2: 'M', S3: null, S4: null });
    });

    it('é o mesmo resultado da edição manual: mescla metas e salários, vazio nunca apaga', async () => {
      await reqGe()
        .put(`/api/v1/lojas/${(await loja('070'))!.id}/configuracao`)
        .set(admin)
        .send({ minimos: { Caixa: 1, Atendimento: 1 }, convencao8h24: true });
      await reqGe()
        .put(`/api/v1/lojas/${(await loja('070'))!.id}/custos`)
        .set(admin)
        .send({ salarioMedio: { Caixa: 1900 }, encargosPct: 50 });
      // só o salário de atendimento e a meta de atendimento; o resto vem vazio
      const buf = await planilha([['070', 'Loja Setenta', '', '3', '', '2100', '', '']], [], cabL);
      const { ok } = await importar(admin, buf);
      expect(ok.body.erros).toEqual([]);
      const l = await loja('070');
      expect(l?.convencao8h24).toBe(true);
      expect(l?.minimos).toEqual({ Caixa: 1, Atendimento: 3 });
      // os salários se mesclam; o percentual digitado do formato antigo não é guardado
      expect(l?.custos).toEqual({ salarioMedio: { Caixa: 1900, Atendimento: 2100 } });
    });

    it('salário sem encargos grava o salário: o encargo agora vem do regime da loja', async () => {
      const buf = await planilha([['070', 'Loja Setenta', '', '', '', '2100', '', '']], [], cabL);
      const { ok } = await importar(admin, buf);
      expect(ok.body.avisos.join(' ')).not.toContain('Encargos');
      expect((await loja('070'))?.custos).toEqual({ salarioMedio: { Atendimento: 2100 } });
    });

    it('colunas antigas de RAT, FAP e rescisão são ignoradas: a planilha importa sem erro e os ajustes guardados não mudam', async () => {
      const cab = [
        'Código da loja',
        'Nome da loja',
        'Salário médio de Atendimento',
        'RAT (%)',
        'FAP',
        'Provisão de rescisão (Sim/Não)',
      ];
      const id = (await loja('070'))!.id;
      await reqGe().patch(`/api/v1/lojas/${id}`).set(admin).send({ regimeTributario: 'presumido' });
      // valores válidos, inválidos e "talvez": nenhum gera erro nem aviso de ajuste
      const { ok } = await importar(
        admin,
        await planilha([['070', 'Loja Setenta', '2100', '3', '1,5', 'Sim']], [], cab),
      );
      expect(ok.body.erros).toEqual([]);
      expect((await loja('070'))?.custos).toEqual({ salarioMedio: { Atendimento: 2100 } });
      const dois = await importar(
        admin,
        await planilha([['070', 'Loja Setenta', '2500', '0,5', '9', 'talvez']], [], cab),
      );
      expect(dois.ok.body.erros).toEqual([]);
      expect(dois.ok.body.avisos.join(' ')).not.toContain('RAT');
      expect((await loja('070'))?.custos).toEqual({ salarioMedio: { Atendimento: 2500 } });
      // o total da loja é só o do regime: 62,2%
      const c = await reqGe().get(`/api/v1/lojas/${id}/custos`).set(admin);
      expect(c.body.encargos.totalPct).toBe(62.2);
    });

    it('o dono não cria loja: código inexistente vira erro com a linha da planilha', async () => {
      const buf = await planilha(
        [
          ['070', 'Loja Setenta', 'Não', '', '', '', '', ''],
          ['071', 'Loja Nova', 'Não', '', '', '', '', ''],
        ],
        [],
        cabL,
      );
      const { ok } = await importar(admin, buf);
      expect(ok.body.lojas).toEqual({ novos: 0, atualizados: 1 });
      expect(ok.body.erros).toEqual([
        { aba: 'Filiais', linha: 3, motivo: 'Loja 071 não cadastrada: só o operador cria lojas' },
      ]);
      expect(await loja('071')).toBeNull();
    });

    it('o dono não muda o CNPJ: o valor da planilha é ignorado com aviso', async () => {
      const cnpj = '11.222.333/0001-81';
      await reqGe()
        .patch(`/api/v1/lojas/${(await loja('070'))!.id}`)
        .set(operador)
        .send({ cnpj });
      const buf = await planilha(
        [['070', 'Loja Setenta', '12.345.678/0001-95']],
        [],
        ['Código da loja', 'Nome da loja', 'CNPJ'],
      );
      const { ok } = await importar(admin, buf);
      expect(ok.body.avisos.join(' ')).toContain('CNPJ da planilha foi ignorado');
      expect((await loja('070'))?.cnpj).toBe('11222333000181');
    });

    it('o gestor importa a equipe; a aba Lojas é ignorada com aviso e nada de loja muda', async () => {
      const buf = await planilha(
        [['070', 'Loja Setenta', 'Sim', '5', '', '2100', '66', '999999']],
        [['G1', 'Gil', '070', 'Sim']],
        cabL,
        cabF,
      );
      const up = await reqGe()
        .post('/api/v1/importacoes/cadastro')
        .set(gestor)
        .attach('arquivo', buf, 'f.xlsx');
      expect(up.body.mapeamento.lojas).toBeNull();
      // Mesmo com o mapeamento de lojas forçado (como se viesse do operador), o servidor ignora a aba para o gestor.
      const doOperador = (
        await reqGe()
          .post('/api/v1/importacoes/cadastro')
          .set(operador)
          .attach('arquivo', buf, 'f.xlsx')
      ).body.mapeamento;
      const ok = await reqGe()
        .post(`/api/v1/importacoes/cadastro/${up.body.id}/confirmar`)
        .set(gestor)
        .send({ mapeamento: doOperador });
      expect(ok.status).toBe(200);
      expect(ok.body.funcionarios.novos).toBe(1);
      expect(ok.body.lojas).toEqual({ novos: 0, atualizados: 0 });
      expect(ok.body.avisos.join(' ')).toContain('A aba Lojas foi ignorada');
      const l = await loja('070');
      // A loja não foi alterada: segue com o padrão (convenção permitida).
      expect(l?.convencao8h24).toBe(true);
      expect(l?.custos).toBeNull();
      expect(l?.faturamento).toBeNull();
    });

    it('volume: o dono atualiza 40 lojas e 60 funcionários com uma só planilha em poucos segundos (SC-002)', async () => {
      const codigos = Array.from({ length: 40 }, (_, i) => String(100 + i));
      for (const c of codigos) await postLoja({ codigo: c, nome: `Loja ${c}` });
      const lojas = codigos.map((c, i) => [
        c,
        `Loja ${c}`,
        i % 2 ? 'Sim' : 'Não',
        '2',
        '1',
        '2100',
        '66',
        '250000',
      ]);
      const funcs = Array.from({ length: 60 }, (_, i) => [
        `V${i}`,
        `Pessoa ${i}`,
        codigos[i % 40]!,
        i % 3 ? 'Não' : 'Sim',
      ]);
      const inicio = Date.now();
      const { ok } = await importar(admin, await planilha(lojas, funcs, cabL, cabF));
      const segundos = (Date.now() - inicio) / 1000;
      expect(ok.status).toBe(200);
      expect(ok.body.erros).toEqual([]);
      expect(ok.body.lojas).toEqual({ novos: 0, atualizados: 40 });
      expect(ok.body.funcionarios).toEqual({ novos: 60, atualizados: 0 });
      expect(segundos).toBeLessThan(20);
      expect((await loja('101'))?.convencao8h24).toBe(true);
      expect((await loja('100'))?.convencao8h24).toBe(false);
      expect(await prisma.funcionario.count({ where: { horarioFixo: true } })).toBe(20);
    });

    it('planilha antiga, sem as colunas novas, importa como antes e não apaga a configuração', async () => {
      const id = (await loja('070'))!.id;
      await reqGe()
        .put(`/api/v1/lojas/${id}/configuracao`)
        .set(admin)
        .send({ minimos: { Caixa: 2 } });
      const buf = await planilha([['070', 'Loja Setenta']], [['A1', 'Ana', '070', 'Caixa']]);
      const { ok } = await importar(admin, buf);
      expect(ok.status).toBe(200);
      expect(ok.body.erros).toEqual([]);
      expect((await loja('070'))?.minimos).toEqual({ Caixa: 2 });
    });
  });

  describe('equipe da loja: carga mensal, horário, CPF', () => {
    const consulta = { 'X-Perfil': 'SCHEDULE_VIEWER', 'X-GE': GE_INICIAL_ID };
    let lojaId: string;
    beforeEach(async () => {
      lojaId = (await postLoja({ codigo: '060', nome: 'Loja Sessenta' })).body.id;
    });
    const novo = (extra: object = {}) =>
      reqGe()
        .post('/api/v1/funcionarios')
        .set(admin)
        .send({ matricula: 'M1', nome: 'Ana Souza', lojaId, funcaoEscala: 'Caixa', ...extra });

    it('guarda carga mensal, horário e dias; a semanal sai da mensal', async () => {
      const r = await novo({
        cargaMensalH: 220,
        entrada: '08:00',
        saida: '17:30',
        dias: [4, 0, 1, 2, 3, 3],
        cpf: '529.982.247-25',
        cargo: 'Caixa',
      });
      expect(r.status).toBe(201);
      expect(r.body).toMatchObject({
        cargaMensalH: 220,
        cargaSemanalH: 44,
        entrada: '08:00',
        saida: '17:30',
        dias: [0, 1, 2, 3, 4],
      });
      const lista = (await reqGe().get(`/api/v1/funcionarios?lojaId=${lojaId}`).set(admin)).body
        .data;
      expect(lista[0]).toMatchObject({ cpf: '529.982.247-25', entrada: '08:00' });
    });

    it('intervalo: guarda, devolve, edita, limpa e recusa os erros em português', async () => {
      const r = await novo({
        entrada: '08:00',
        saida: '17:00',
        iniIntervalo: '12:00',
        fimIntervalo: '13:00',
        dias: [0, 1],
      });
      expect(r.status).toBe(201);
      expect(r.body).toMatchObject({ iniIntervalo: '12:00', fimIntervalo: '13:00' });
      const lista = (await reqGe().get(`/api/v1/funcionarios?lojaId=${lojaId}`).set(admin)).body
        .data;
      expect(lista[0]).toMatchObject({ iniIntervalo: '12:00', fimIntervalo: '13:00' });
      const id = r.body.id;
      const edita = (corpo: object) =>
        reqGe().patch(`/api/v1/funcionarios/${id}`).set(admin).send(corpo);
      expect((await edita({ iniIntervalo: '12:30', fimIntervalo: '13:30' })).body).toMatchObject({
        iniIntervalo: '12:30',
        fimIntervalo: '13:30',
      });
      // só um dos dois
      const so = await edita({ fimIntervalo: null });
      expect(so.status).toBe(400);
      expect(so.body.error.message).toContain('início e o fim do intervalo');
      // fim antes do início, e fora do turno (a saída que fica é a de 17:00)
      expect(
        (await edita({ iniIntervalo: '13:00', fimIntervalo: '12:00' })).body.error.message,
      ).toContain('depois do início');
      expect(
        (await edita({ iniIntervalo: '16:30', fimIntervalo: '17:30' })).body.error.message,
      ).toContain('dentro do horário');
      // encurtar o turno para antes do intervalo também é recusado
      expect((await edita({ saida: '12:15' })).status).toBe(400);
      // limpar os dois
      const limpo = await edita({ iniIntervalo: null, fimIntervalo: null });
      expect(limpo.status).toBe(200);
      expect(limpo.body.iniIntervalo).toBeUndefined();
    });

    it('intervalo sem entrada e saída é recusado', async () => {
      const r = await novo({ iniIntervalo: '12:00', fimIntervalo: '13:00' });
      expect(r.status).toBe(400);
      expect(r.body.error.message).toContain('entrada e a saída');
    });

    it('quem só tem carga semanal mostra a mensal equivalente', async () => {
      const r = await novo({ cargaSemanalH: 42 });
      expect(r.body.cargaMensalH).toBe(210);
    });

    it('recusa CPF inválido e repetido na mesma loja; permite o mesmo CPF em outra loja', async () => {
      expect((await novo({ cpf: '529.982.247-26' })).status).toBe(400);
      expect((await novo({ cpf: '529.982.247-25' })).status).toBe(201);
      const dup = await novo({ matricula: 'M2', cpf: '52998224725' });
      expect(dup.status).toBe(409);
      expect(dup.body.error.code).toBe('CPF_DUPLICADO');
      const outra = (await postLoja({ codigo: '061', nome: 'Loja Outra' })).body.id;
      const ok = await reqGe()
        .post('/api/v1/funcionarios')
        .set(admin)
        .send({ matricula: 'M3', nome: 'Bia Lima', lojaId: outra, cpf: '529.982.247-25' });
      expect(ok.status).toBe(201);
    });

    it('recusa saída igual à entrada, entrada sem saída e horário fora do formato', async () => {
      expect((await novo({ entrada: '08:00', saida: '08:00' })).status).toBe(400);
      expect((await novo({ entrada: '08:00' })).status).toBe(400);
      expect((await novo({ entrada: '8h', saida: '17:00' })).status).toBe(400);
    });

    it('edita só o horário e remove (exclusão lógica); sai da lista', async () => {
      const f = await novo({ entrada: '08:00', saida: '17:00', dias: [0, 1] });
      const ed = await reqGe()
        .patch(`/api/v1/funcionarios/${f.body.id}`)
        .set(admin)
        .send({ saida: '18:00' });
      expect(ed.body).toMatchObject({ entrada: '08:00', saida: '18:00' });
      expect(
        (
          await reqGe()
            .patch(`/api/v1/funcionarios/${f.body.id}`)
            .set(admin)
            .send({ saida: '08:00' })
        ).status,
      ).toBe(400);
      expect((await reqGe().delete(`/api/v1/funcionarios/${f.body.id}`).set(admin)).status).toBe(
        204,
      );
      expect((await reqGe().get(`/api/v1/funcionarios?lojaId=${lojaId}`)).body.meta.total).toBe(0);
      expect(
        await prisma.funcionario.count({ where: { id: f.body.id, deletedAt: { not: null } } }),
      ).toBe(1);
    });

    it('busca por nome ou cargo; consulta vê o CPF mascarado', async () => {
      await novo({ cargo: 'Farmacêutica Responsável', cpf: '529.982.247-25' });
      const porCargo = await reqGe()
        .get(`/api/v1/funcionarios?lojaId=${lojaId}&busca=responsavel`)
        .set(admin);
      expect(porCargo.body.meta.total).toBe(0);
      const porCargo2 = await reqGe()
        .get(`/api/v1/funcionarios?lojaId=${lojaId}&busca=Respons`)
        .set(admin);
      expect(porCargo2.body.meta.total).toBe(1);
      const vista = (await reqGe().get(`/api/v1/funcionarios?lojaId=${lojaId}`).set(consulta)).body
        .data[0];
      expect(vista.cpf).toBe('***.982.247-**');
      const gestor = (
        await reqGe()
          .get(`/api/v1/funcionarios?lojaId=${lojaId}`)
          .set({ 'X-Perfil': 'SCHEDULE_MANAGER', 'X-GE': GE_INICIAL_ID })
      ).body.data[0];
      expect(gestor.cpf).toBe('529.982.247-25');
    });
  });
  describe('lista de lojas: situação do cadastro, filtros e busca por CNPJ (spec 017)', () => {
    const gestor = { 'X-Perfil': 'SCHEDULE_MANAGER', 'X-GE': GE_INICIAL_ID };
    const semanaToda = {
      versao: 2,
      dias: [0, 1, 2, 3, 4, 5]
        .map(() => ({ aberta: true, abre: '08:00', fecha: '20:00' }))
        .concat([{ aberta: false } as never]),
    };
    const fatCompleto = {
      dias: [1000, 1000, 1000, 1000, 1000, 1000, null],
      mensal: null,
      margemPct: 30,
    };
    const dadosOk = { cidade: 'Sumaré', uf: 'SP', regimeTributario: 'real', horarios: semanaToda };

    // Loja completa: dados, horário, faturamento dos dias abertos, margem, salário do farmacêutico e um farmacêutico.
    const completa = async (codigo: string, nome: string, extra: Record<string, unknown> = {}) => {
      const c = await postLoja({ codigo, nome, ...dadosOk, ...extra });
      expect(c.status).toBe(201);
      await reqGe()
        .patch(`/api/v1/lojas/${c.body.id}`)
        .set(admin)
        .send({ faturamento: fatCompleto });
      await reqGe()
        .put(`/api/v1/lojas/${c.body.id}/custos`)
        .set(admin)
        .send({ salarioMedio: { Farmacêutico: 9000 } });
      await reqGe()
        .post('/api/v1/funcionarios')
        .set(admin)
        .send({
          matricula: `F-${codigo}`,
          nome: `Farma ${codigo}`,
          lojaId: c.body.id,
          funcaoEscala: 'Farmacêutico',
        });
      return c.body as { id: string; cnpj: string };
    };
    const lista = (q = '', h: Record<string, string> = admin) =>
      reqGe().get(`/api/v1/lojas${q}`).set(h);

    it('cada loja vem com a situação e o motivo em texto', async () => {
      await completa('001', 'Centro');
      await postLoja({ codigo: '002', nome: 'Sem nada' });
      const r = (await lista()).body;
      const por = Object.fromEntries(r.data.map((l: { codigo: string }) => [l.codigo, l]));
      expect(por['001'].situacao).toEqual({ status: 'completo', motivo: null, quantidade: 0 });
      expect(por['002'].situacao.status).toBe('revisar');
      expect(por['002'].situacao.motivo).toMatch(/Faltam dados da loja/);
    });

    it('filtra por situação e por UF, junto com a busca, e o total respeita os filtros', async () => {
      await completa('001', 'Centro');
      await completa('002', 'Norte', { uf: 'MG' });
      await postLoja({ codigo: '003', nome: 'Centro Velho', ...dadosOk, uf: 'SP' }); // sem equipe e sem faturamento
      const so = async (q: string) => {
        const r = (await lista(q)).body;
        return { codigos: r.data.map((l: { codigo: string }) => l.codigo), total: r.meta.total };
      };
      expect(await so('?situacao=completo')).toEqual({ codigos: ['001', '002'], total: 2 });
      expect(await so('?situacao=revisar')).toEqual({ codigos: ['003'], total: 1 });
      expect(await so('?uf=MG')).toEqual({ codigos: ['002'], total: 1 });
      expect(await so('?uf=SP&situacao=completo')).toEqual({ codigos: ['001'], total: 1 });
      expect(await so('?busca=centro')).toEqual({ codigos: ['001', '003'], total: 2 });
      expect(await so('?busca=centro&situacao=revisar')).toEqual({ codigos: ['003'], total: 1 });
      expect((await lista('?uf=XX')).body.data).toEqual([]);
    });

    it('sem salário médio a loja fica em Revisar (a margem é opcional), e a lista nunca traz os custos', async () => {
      const c = await postLoja({ codigo: '010', nome: 'Sem custos', ...dadosOk });
      await reqGe()
        .patch(`/api/v1/lojas/${c.body.id}`)
        .set(admin)
        .send({ faturamento: fatCompleto });
      await reqGe().post('/api/v1/funcionarios').set(admin).send({
        matricula: 'F-010',
        nome: 'Farma 010',
        lojaId: c.body.id,
        funcaoEscala: 'Farmacêutico',
      });
      const sem = (await lista('?busca=010')).body.data[0];
      expect(sem.situacao).toEqual({
        status: 'revisar',
        motivo: 'Falta o salário médio de Farmacêutico',
        quantidade: 1,
      });
      await reqGe()
        .patch(`/api/v1/lojas/${c.body.id}`)
        .set(admin)
        .send({ faturamento: { ...fatCompleto, margemPct: null } });
      expect((await lista('?busca=010')).body.data[0].situacao.motivo).toBe(
        'Falta o salário médio de Farmacêutico',
      );
      await reqGe()
        .put(`/api/v1/lojas/${c.body.id}/custos`)
        .set(admin)
        .send({ salarioMedio: { Farmacêutico: 9000 } });
      for (const h of [admin, gestor]) {
        const l = (await lista('?busca=010', h)).body.data[0];
        expect('custos' in l).toBe(false);
        expect(JSON.stringify(l)).not.toContain('salarioMedio');
      }
    });

    it('o painel da loja traz todas as pendências e a equipe, sem valores; a lista traz só a quantidade', async () => {
      const c = await postLoja({ codigo: '011', nome: 'Pendências', ...dadosOk });
      const painel = (await reqGe().get(`/api/v1/lojas/${c.body.id}/painel`).set(admin)).body;
      const ids = painel.situacao.pendencias.map((p: { id: string }) => p.id);
      expect(ids).toEqual(['farmaceutico', 'faturamentoDia', 'salario:Farmacêutico']);
      expect(painel.situacao.quantidade).toBe(3);
      expect(painel.equipe).toEqual({ farmaceuticos: 0, funcoesNaEquipe: [] });
      expect(JSON.stringify(painel.situacao.pendencias)).not.toMatch(/R\$|\d{4}/);
      const linha = (await lista('?busca=011')).body.data[0];
      expect(linha.situacao).toEqual({
        status: 'revisar',
        motivo: 'Falta cadastrar um farmacêutico na equipe',
        quantidade: 3,
      });
      expect('pendencias' in linha.situacao).toBe(false);
    });

    it('busca pelo CNPJ, com ou sem pontuação, e pelo código', async () => {
      const a = await completa('001', 'Centro');
      await completa('002', 'Norte');
      const f = a.cnpj;
      const pontuado = `${f.slice(0, 2)}.${f.slice(2, 5)}.${f.slice(5, 8)}/${f.slice(8, 12)}-${f.slice(12)}`;
      for (const q of [f, pontuado, f.slice(0, 8)])
        expect((await lista(`?busca=${encodeURIComponent(q)}`)).body.data[0].codigo).toBe('001');
      expect(
        (await lista('?busca=002')).body.data.map((l: { codigo: string }) => l.codigo),
      ).toEqual(['002']);
    });

    it('pagina em cima do resultado filtrado, na ordem do código', async () => {
      for (const c of ['001', '002', '003', '004', '005']) await completa(c, `Loja ${c}`);
      const p2 = (await lista('?pageSize=2&page=2')).body;
      expect(p2.data.map((l: { codigo: string }) => l.codigo)).toEqual(['003', '004']);
      expect(p2.meta).toEqual({ page: 2, pageSize: 2, total: 5 });
    });

    it('gestor também vê a situação, mas o motivo e a lista não trazem valores em reais', async () => {
      await completa('001', 'Centro');
      const l = (await lista('', gestor)).body.data[0];
      expect(l.situacao.status).toBe('completo');
      expect(l).not.toHaveProperty('faturamento');
      await reqGe()
        .patch(`/api/v1/lojas/${l.id}`)
        .set(admin)
        .send({ faturamento: { ...fatCompleto, mensal: 900000 } });
      const rev = (await lista('', gestor)).body.data[0];
      expect(rev.situacao.motivo).toBe(
        'O faturamento mensal informado difere mais de 10% da soma dos dias',
      );
      expect(JSON.stringify(rev)).not.toMatch(/900000/);
    });

    it('lojas de outro grupo nunca entram nos filtros nem no total', async () => {
      await completa('001', 'Centro');
      const { criarGe, limparGes } = await import('../../shared/testing/ge.js');
      const outro = await criarGe('G-SIT', 'Outro grupo');
      await postLoja({ codigo: '001', nome: 'Centro do outro', ...dadosOk }, outro.id);
      const meu = (await lista('?busca=centro')).body;
      expect(meu.data).toHaveLength(1);
      expect(meu.data[0].nome).toBe('Centro');
      expect(meu.meta.total).toBe(1);
      await prisma.loja.deleteMany({ where: { geId: outro.id } });
      await limparGes();
    });
  });
});
