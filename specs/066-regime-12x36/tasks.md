# Tasks: Regime 12x36 por colaborador

**Input**: `specs/066-regime-12x36/` (plan, spec, research, data-model, contracts, quickstart)
**Tests**: incluídos (o projeto exige teste da regra de negócio e o critério SC-004 pede que nada do Padrão mude).
**Formato**: `[ID] [P?] [Story] Descrição com caminho`. Caminhos relativos a `backend/node/src/modules/` (BE) e `frontend/react/src/features/` (FE).

## Phase 1: Setup

- [ ] T001 Confirmar ambiente no ar (`docker compose ps` saudável) e rodar a base de testes atual (`npm test`, `npm run test:integration`, `npx vitest run` no front) para ter o ponto de comparação do Padrão

## Phase 2: Foundational (bloqueia todas as histórias)

- [ ] T002 [P] Criar BE `regras/doze36.ts` com constantes (12 h por turno, 36 h de descanso, 4 dias, 42 h de média), `ehDoze36(regime)` (ignora caixa, espaços, "X" e "×"), `normalizarRegime(regime)` (devolve "12x36" ou o texto original) e `semanaB(turnos)` (mesmos horários nos dias que a A não usa)
- [ ] T003 [P] Criar BE `regras/doze36.test.ts`: reconhecimento de variações, normalização, semana B para {seg,qua,sex,dom} e {ter,qui,sáb}, padrão inválido
- [ ] T004 Adicionar ao tipo da pessoa (`Pessoa` em `regras/capacidade.ts`, `PessoaSim`/quadro e `HorarioPessoa` em `escala/semana-com-folgas.ts`) o campo opcional `regime`, sem mudar nenhum comportamento ainda

**Checkpoint**: núcleo pronto; Padrão idêntico (testes antigos verdes).

## Phase 3: User Story 1 — Marcar 12x36 e sem erro falso (P1) 🎯 MVP

**Teste independente**: marcar dois farmacêuticos como 12x36 com turnos de 12 h em dias alternados; nenhum aviso de jornada/dias/teto/interjornada para eles; aviso de 36 h ao dar turnos em dias seguidos.

- [ ] T005 [P] [US1] Atualizar BE `cadastros/cadastros.schemas.ts` (campo `regime`, máx. 30) para normalizar "12 x 36", "12X36", "12×36" em "12x36", e `cadastros/processar.ts` (~linha 283) para normalizar na importação; demais valores entram como vieram
- [ ] T006 [P] [US1] Testes de normalização na API de funcionários e na importação (unitário e integração) em `cadastros/`
- [ ] T007 [US1] Em BE `simulacoes/simulacoes.service.ts` e `simulacoes/simulacoes.routes.ts` (`funcionariosDaLoja`): carregar `regime` do cadastro para o quadro e a equipe da simulação; quadro antigo sem `regime` vale Padrão
- [ ] T008 [US1] Em BE `simulacoes/avaliar.ts`: quem é 12x36 pula jornada-diária, dias, jornada-semanal e interjornada de 11 h; recebe achados `regra: "doze36"` (turno > 12 h, descanso < 36 h incluindo a virada da semana A para a B, mais de 4 dias); intervalo e saída/entrada continuam valendo para todos
- [ ] T009 [US1] Testes em BE `simulacoes/avaliar.test.ts` para os três avisos do 12x36, ausência de avisos falsos e Padrão inalterado
- [ ] T010 [P] [US1] FE `cadastro-loja/FormFuncionario.jsx`: seletor "Regime" (Padrão | 12x36) gravando "12x36"; FE `cadastro-loja/AbaEquipe.jsx`: etiqueta "12x36" na lista
- [ ] T011 [P] [US1] FE `simulacao/escala/LinhaDaPessoa.jsx` e `escala-regras.js`: etiqueta "12x36", barra de até 12 h sem erro de 8 h, avisos vindos do servidor; teste em `escala-regras.test.js`
- [ ] T012 [US1] Rodar o roteiro 1 e 2 do `quickstart.md` no navegador e anotar o resultado

**Checkpoint**: história 1 entregável sozinha.

## Phase 4: User Story 2 — Cobertura e capacidade (P2)

**Teste independente**: um só farmacêutico 12x36 deixa dias sem cobertura; dupla em dias opostos cobre os 7 dias nas 12 h; alternador A/B troca os dias.

- [ ] T013 [US2] Em BE `regras/capacidade.ts` (~linhas 114 e 168): capacidade de pessoa 12x36 = 42 h (do módulo) em vez de `Math.min(cargaH, teto, dias*maxDia)`; teste em `regras/capacidade.test.ts`
- [ ] T014 [US2] Em BE `simulacoes/avaliar.ts`: quando há alguém 12x36, calcular cobertura das semanas A e B e usar o menor por dia/hora; devolver `avaliacao.ciclo` (`semanas`, `cobertura.A/B`, `turnos.B`) só nesse caso; teste em `avaliar.test.ts`
- [ ] T015 [P] [US2] Em BE `escala/diagnostico.ts`, `escala/cobertura.ts` e `escala/cenarios.ts`: cobertura e faltas pela pior das duas semanas quando a loja tem 12x36; testes nos arquivos `.test.ts` correspondentes
- [ ] T016 [US2] FE `simulacao/escala/EscalaPorHora.jsx`: alternador "Semana A / Semana B" (B somente leitura, derivada); `PUT /simulacoes/:id` continua enviando só a semana A
- [ ] T017 [US2] Teste de integração da rota de simulação com 12x36 (contrato em `contracts/api.md`) em `simulacoes/*.integration.test.ts`
- [ ] T018 [US2] Rodar o roteiro 3 do `quickstart.md`

**Checkpoint**: história 2 funcionando; 1 continua verde.

## Phase 5: User Story 3 — Custo sem hora extra (P2)

**Teste independente**: folha e peso da folha idênticos com a pessoa Padrão ou 12x36; nenhuma hora extra por causa do turno de 12 h.

- [ ] T019 [P] [US3] Em BE `regras/hora-extra.ts` e `simulacoes/resultado.ts`: quem é 12x36 não entra no grupo que faz hora extra; folha segue pelo salário médio; testes em `hora-extra`/`resultado.test.ts`
- [ ] T020 [P] [US3] Em BE `escala/semana-com-folgas.ts`: `ajustarJornada`, `esticarTurnos` e `aplicarFolgas` tratam 12x36 como fixo; trocar a regra 44h/42h/40h não mexe no turno; teste em `semana-com-folgas.test.ts`
- [ ] T021 [US3] Rodar os roteiros 4 e 5 do `quickstart.md`

## Phase 6: Polish

- [ ] T022 Rodar `prettier --write`, `eslint`, build, `sh scripts/sync-templates.sh` e `sh scripts/check-repo.sh`; commitar a cópia em `templates/backend/node`
- [ ] T023 Rodar tudo (`npm test`, `npm run test:integration`, front `vitest`) e comparar com T001: nenhum teste antigo alterado (SC-004)
- [ ] T024 Reiniciar a API (`docker compose restart api`) e rodar o `quickstart.md` completo; atualizar `local/ver-tudo`

## Dependências e ordem

- Setup → Foundational → US1 (MVP) → US2 → US3 → Polish.
- US2 usa o `regime` carregado em T007 e o ramo de T008; US3 é independente de US2 (pode andar em paralelo após US1).
- Paralelos: T002/T003; T005/T006/T010/T011; T015; T019/T020.

## Estratégia

Entregar US1 sozinha primeiro (já tira o erro falso), validar com a pessoa na tela, depois US2 e US3. Commits por fatia na branch `feat/regime-12x36`, sem PR até a pessoa pedir.
