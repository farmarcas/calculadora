import { Router, type Response } from 'express';
import type { z } from 'zod';
import { auditorDoGe } from '../../shared/auditoria/auditoria.js';
import { geDe } from '../../shared/middlewares/ge.js';
import { exigirPerfil, type Perfil } from '../../shared/middlewares/perfil.js';
import { readValidated, validate } from '../../shared/middlewares/validate.js';
import { escalasRepository } from './escalas.repository.js';
import * as S from './escalas.schemas.js';
import { makeEscalasService } from './escalas.service.js';

const escrita = exigirPerfil('TENANT_ADMIN', 'SCHEDULE_MANAGER');
const perfilDe = (res: Response) => res.locals.perfil as Perfil;
const usuarioDe = (res: Response) =>
  (res.locals.sessaoRadar as { nome?: string } | undefined)?.nome ?? perfilDe(res);
const v = <T extends z.ZodType>(res: Response) => readValidated<z.infer<T>>(res);

export const escalasRouter = () => {
  // Um serviço por chamada, preso ao GE de quem chama.
  const s = (res: Response) =>
    makeEscalasService(escalasRepository(geDe(res)), auditorDoGe(geDe(res)));
  const r = Router();

  r.get('/escalas', validate(S.listarReq), async (_req, res) => {
    const { query } = v<typeof S.listarReq>(res);
    const lojas = res.locals.lojasPermitidas as string[] | undefined;
    res.json({ itens: await s(res).listar({ ...query, lojasPermitidas: lojas }) });
  });

  r.get('/escalas/sugestao-folgas', validate(S.sugestaoFolgasReq), async (_req, res) => {
    const { query } = v<typeof S.sugestaoFolgasReq>(res);
    res.json(await s(res).sugestaoFolgas(query.lojaId));
  });

  r.post('/escalas', escrita, validate(S.criarReq), async (_req, res) => {
    const { body } = v<typeof S.criarReq>(res);
    res.status(201).json(await s(res).criar(body, usuarioDe(res), perfilDe(res)));
  });

  r.get('/escalas/:id', validate(S.idReq), async (_req, res) => {
    res.json(await s(res).obter(v<typeof S.idReq>(res).params.id));
  });

  r.delete('/escalas/:id', escrita, validate(S.idReq), async (_req, res) => {
    await s(res).excluir(v<typeof S.idReq>(res).params.id, perfilDe(res));
    res.status(204).end();
  });

  r.post('/escalas/:id/analisar', validate(S.analisarReq), async (_req, res) => {
    const { params, body } = v<typeof S.analisarReq>(res);
    res.json(await s(res).analisar(params.id, body.celulas, body.codigos));
  });

  r.patch('/escalas/:id/celulas', escrita, validate(S.celulaReq), async (_req, res) => {
    const { params, body } = v<typeof S.celulaReq>(res);
    res.json(await s(res).ajustar(params.id, body, usuarioDe(res)));
  });

  r.put(
    '/escalas/:id/pessoas/:pessoaId/dias/:dia/horarios',
    escrita,
    validate(S.horariosReq),
    async (_req, res) => {
      const { params, body } = v<typeof S.horariosReq>(res);
      res.json(await s(res).horarios(params.id, params.pessoaId, params.dia, body, usuarioDe(res)));
    },
  );

  r.post('/escalas/:id/corrigir', validate(S.corrigirReq), async (_req, res) => {
    const { params, body } = v<typeof S.corrigirReq>(res);
    res.json(await s(res).corrigir(params.id, body.pessoaId, body.dia));
  });

  r.post('/escalas/:id/desfazer', escrita, validate(S.idReq), async (_req, res) => {
    res.json(await s(res).desfazer(v<typeof S.idReq>(res).params.id, false, usuarioDe(res)));
  });
  r.post('/escalas/:id/limpar-ajustes', escrita, validate(S.idReq), async (_req, res) => {
    res.json(await s(res).desfazer(v<typeof S.idReq>(res).params.id, true, usuarioDe(res)));
  });

  r.post('/escalas/:id/codigos-turno', escrita, validate(S.codigoCriarReq), async (_req, res) => {
    const { params, body } = v<typeof S.codigoCriarReq>(res);
    res.status(201).json(await s(res).salvarCodigo(params.id, body));
  });
  r.patch(
    '/escalas/:id/codigos-turno/:codigo',
    escrita,
    validate(S.codigoAlterarReq),
    async (_req, res) => {
      const { params, body } = v<typeof S.codigoAlterarReq>(res);
      res.json(await s(res).salvarCodigo(params.id, body, params.codigo));
    },
  );
  r.delete(
    '/escalas/:id/codigos-turno/:codigo',
    escrita,
    validate(S.codigoExcluirReq),
    async (_req, res) => {
      const { params } = v<typeof S.codigoExcluirReq>(res);
      res.json(await s(res).excluirCodigo(params.id, params.codigo));
    },
  );

  r.post('/escalas/:id/duplicar', escrita, validate(S.idReq), async (_req, res) => {
    res
      .status(201)
      .json(await s(res).duplicar(v<typeof S.idReq>(res).params.id, usuarioDe(res), perfilDe(res)));
  });
  r.post('/escalas/:id/agendar', escrita, validate(S.idReq), async (_req, res) => {
    res.json(await s(res).agendar(v<typeof S.idReq>(res).params.id, usuarioDe(res)));
  });
  r.post('/escalas/:id/desagendar', escrita, validate(S.idReq), async (_req, res) => {
    res.json(await s(res).desagendar(v<typeof S.idReq>(res).params.id, usuarioDe(res)));
  });
  r.post('/escalas/:id/publicar', escrita, validate(S.idReq), async (_req, res) => {
    res.json(await s(res).publicar(v<typeof S.idReq>(res).params.id, usuarioDe(res)));
  });

  r.get('/escalas/:id/dia/:data', validate(S.diaReq), async (_req, res) => {
    const { params } = v<typeof S.diaReq>(res);
    res.json(await s(res).dia(params.id, params.data));
  });

  // Etapas futuras: o caminho já existe, a resposta explica.
  const emBreve = (nome: string) =>
    r.all(`/escalas/:id/${nome}`, (_req, res) => {
      res.status(501).json({
        error: {
          code: 'EM_BREVE',
          message: 'Esta parte chega na próxima etapa da Escala Inteligente.',
          details: [],
        },
      });
    });
  ['feriados', 'tarefas', 'banco-horas', 'acompanhamento'].forEach(emBreve);

  return r;
};
