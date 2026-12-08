# Tasks: Simulação mostra o exigido por hora e deixa editar os turnos

**Input**: `specs/068-simulacao-exigido-e-editar-turnos/` (spec, plan, research, quickstart)

**Formato**: `- [x] T### [P] [US#] descrição com caminho`. Tela em `frontend/react/src/features/simulacao/`. Tarefa de código começa pelo teste que falha.

## Phase 1: US1 — Caixa "pessoas/exigido" (P1)

- [x] T001 [US1] Teste em `escala/escala-regras.test.js` (criar se não houver): `celulasDaFuncao` dá `texto` "2/2", "3/2", "1/2" (alerta, `ok` falso), só "2" quando exigido 0; e a descrição falada ("1 de 2 pessoas, abaixo do mínimo")
- [x] T002 [US1] Implementar em `escala/escala-regras.js` (`texto` e função da descrição) e usar em `escala/LinhaDaFuncao.jsx` (título e `aria-label`)
- [x] T003 [US1] `escala/EscalaMobile.jsx`: mesma caixa na faixa de cobertura do celular

## Phase 2: US2 — Lápis e janela de turnos (P1)

- [x] T004 [US2] Teste em `escala/escala-regras.test.js` para a regra pura "quem vê o lápis" (simulação editável e perfil dono/gestor) e para o corpo enviado (só o que mudou, via `configuracaoParaApi`)
- [x] T005 [US2] Criar `escala/ModalTurnosDaLoja.jsx`: carrega horários e faturamento por hora (`GET /lojas/:id/painel`) e a configuração (`GET /lojas/:id/diagnostico` + `baseDaConfiguracao`), edita com `MinimoPessoas` em rascunho local, valida com `errosDosTurnosDaLoja`, salva com `PUT /lojas/:id/configuracao`, mostra erro em texto simples, cancelar não grava
- [x] T006 [US2] `escala/LinhaDaFuncao.jsx`: botão de lápis no fim da linha (nome acessível "Editar turnos"), só com `onEditarTurnos`
- [x] T007 [US2] `escala/EscalaPorHora.jsx` (e `EscalaMobile.jsx` se couber): abrir/fechar a janela, passar `onEditarTurnos` só quando permitido; `SimulacaoPage.jsx` e `useSimulacao.js`: `recarregar()` após salvar e fechar a janela

## Phase 3: Verificação e entrega

- [x] T008 Rodar `docker compose exec -T web npx vitest run` e `vite build`; corrigir o que quebrar
- [x] T009 Conferir no navegador (porta 3100 da branch): caixas "2/2" e "1/2", lápis, salvar, ver o alerta mudar e o cadastro igual
- [x] T010 Atualizar `frontend/FRONTEND.MD`/README se citarem a caixa da escala; commit na mesma branch (com `Co-Authored-By`) e push só da branch

## Dependências

T001 → T002 → T003; T004 → T005 → T006 → T007; ambos os grupos → T008 → T009 → T010.

## MVP

Fase 1 sozinha já entrega "pessoas/exigido"; a Fase 2 entrega o lápis.
