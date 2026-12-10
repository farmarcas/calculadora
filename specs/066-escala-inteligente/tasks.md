# Tasks: Escala Inteligente

**Input**: `spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/api.md`, protótipo em `docs/escala-inteligente/prototipo/`
**Formato**: `- [ ] T### [P] [US#] descrição com caminho`. `[P]` = pode andar em paralelo (arquivos diferentes).
**Pastas**: API `backend/node/src/modules/escalas/` · tela `frontend/react/src/features/escala-inteligente/`
**MVP**: Fases 1 a 4 (histórias 1 e 2 e o que elas exigem). Cada fase termina com testes passando e o ambiente de pé.

## Fase 1: Base (banco e parâmetros)

- [x] T001 Modelar no `backend/node/prisma/schema.prisma` as tabelas do `data-model.md` (escalas, pessoas, ausências, códigos de turno, células, ajustes, parâmetros) e gerar a migration
- [ ] T002 Semente: `parametros_escala` (fases da EC 141/2026 marcadas "a validar pelo jurídico" e constantes do protótipo) e a loja 9139 com a equipe de 12 pessoas do protótipo
- [x] T003 [P] `modulos/escalas/parametros.ts`: ler o parâmetro vigente por data (um mês que cruza 16/12 devolve cada fase no seu período) + teste
- [x] T004 [P] `modulos/escalas/cargos.ts`: unificar funções em Atendente, Farmacêutico, Líder em um só lugar + teste

## Fase 2: Motor de regras (funções puras, um teste por regra)

- [x] T005 [P] [US1] `motor/descanso.ts`: descanso entre turnos menor que o mínimo = erro (padrão 11 h) + teste
- [x] T006 [P] [US1] `motor/cobertura.ts`: nota do dia por hora, necessidade por cargo e curva de vendas; aviso abaixo do limite (config) + teste
- [x] T007 [P] [US1] `motor/farmaceutico.ts`: hora de funcionamento sem farmacêutico = erro (FR-021) + teste
- [x] T008 [P] [US2] `motor/folga-fixa.ts`, `motor/domingos.ts` (domingo seguido e desbalanceados), `motor/repeticao.ts` (mesmo horário 10 dias) + testes
- [x] T009 [P] [US1] `motor/intervalo.ts`: intervalo dentro da jornada (FR-023), reduzido só com parâmetro de convenção + teste
- [x] T010 [US1] `motor/nota.ts` e `motor/analisar.ts`: junta as regras, nota por cargo e loja (3 por erro até 15; 1 por aviso até 10), total de folgas e domingos por pessoa + teste de ponta a ponta com a escala do protótipo (1 erro: Bruno, dia 15)
- [x] T011 [US3] `motor/corrigir.ts`: "corrigir em um clique" escolhe o turno de melhor nota que respeita o descanso + teste

## Fase 3: Gerador e API (história 1)

- [x] T012 [US1] `gerador/`: dia fixo de folga pela venda, domingos em rodízio, rodízio dos turnos 1→4 por semana, reparo do descanso e da cobertura; deterministico + teste
- [x] T013 [US1] `escalas.schemas.ts`, `escalas.repository.ts`, `escalas.service.ts`: criar escala (sugerida ou em branco), buscar completa, acesso por loja, auditoria
- [x] T014 [US1] `escalas.routes.ts` e registro em `app.ts`: `POST/GET /escalas`, `GET /escalas/:id`, `POST /escalas/:id/analisar`, `GET /escalas/sugestao-folgas`
- [x] T015 [US1] Teste de rota com banco: criar sugerida, analisar, acesso negado em outra loja
- [x] T016 [US1] Reservar `/feriados`, `/tarefas`, `/banco-horas`, `/acompanhamento` respondendo 501 com texto simples

## Fase 4: Telas 2 e 3 (histórias 1 e 2)

- [x] T017 [P] [US1] Item "Escala Inteligente" em `shell/menu.js` e rota de tela; atualizar `menu.test.js`
- [x] T018 [P] [US1] `componentes/`: chip de status, célula da grade (código, F, Aus, erro, aviso, ajustado), nota, caixa de erro, sempre com ícone e texto
- [x] T019 [US2] `assistente/`: passos 1 e 2 (mês e nome; equipe com remover, voltar e ordenar por arrastar e por botões subir/descer; bloqueia continuar sem ninguém)
- [x] T020 [US2] `assistente/`: passo 3 (dia fixo, coluna Sugerido, "Usar todas", gráfico de venda por dia, último domingo, "Equilibrar domingos", quantos trabalham em cada domingo)
- [x] T021 [US2] `assistente/`: passo 4 (ausências com "Conta na cobertura?") e botões "Gerar escala sugerida" e "Começar em branco"
- [x] T022 [US1] `mes/`: topo (nome, status, Publicar, Imprimir, Ajuda), abas por cargo com contagem e seletor "Cargos na grade"
- [x] T023 [US1] `mes/`: faixa de qualidade (notas e 6 cartões com olho que destaca as células) 
- [x] T024 [US1] `mes/`: grade mensal (28 a 31 dias, domingo e feriado, por código ou por hora, nota por dia, Trabalhando, Folgas/ausências, primeira coluna fixa, Total de folgas com âmbar) + legenda
- [x] T025 [US1] Publicar bloqueado com erro de descanso ou de farmacêutico (botão e aviso; a publicação completa fica para a etapa futura)
- [ ] T026 [US1] Teste da lógica pura da tela (destaques, total de folgas, sugestão de folga) e checagem de teclado, foco e contraste nas telas 2 e 3

## Fase 5: Ajustes e visão do dia (história 3)

- [x] T027 [US3] API: `PATCH /escalas/:id/celulas` (pontual e semanal, sem sobrescrever ausência), histórico, `POST /corrigir`, `/desfazer`, `/limpar-ajustes` + testes
- [x] T028 [US3] `mes/`: painel lateral da célula (escolher turno ou folga, escopo, prévia do efeito, caixa vermelha com "Corrigir em um clique"), modos Semanal/Pontual, Desfazer, Limpar ajustes, ajustes em negrito e sublinhados
- [x] T029 [US3] API: códigos de turno (listar, criar, editar, excluir; excluir em uso responde 409) + teste; `mes/`: três tabelas de horários editáveis
- [x] T030 [US3] API `GET /escalas/:id/dia/:data` e `PUT .../horarios` (passos de 10 min, valida descanso com o dia anterior e o seguinte) + teste
- [x] T031 [US3] `dia/`: setas de data, gráfico (curva, presentes, nota do dia), linha do tempo por pessoa, arrastar em passos de 10 min com ponteiro, setas do teclado e botões −10/+10, "Comparar com o original", dica dispensável
- [ ] T032 [US3] Celular (390 px): grade vira lista por pessoa com rolagem horizontal dos dias; painel da célula acima da lista; alvos de 44 px

## Fase 6: Lista e ciclo de vida (história 5, parte da 4)

- [x] T033 [US5] API: listar com busca e status, duplicar ("Cópia de …"), agendar, desagendar, exportar CSV/Excel + teste
- [x] T034 [US5] `lista/`: tabela, chips, ações (Desagendar só em Agendada), busca, filtro, exportar, estados vazio, carregando e erro
- [ ] T035 [US4] Impressão básica em A4 paisagem da grade (a conferência completa vem depois)

## Fase 7: Fechamento

- [x] T036 [P] Atualizar `frontend/FRONTEND.MD` e `backend/BACKEND.md` com o módulo e a regra "regras só por parâmetro com vigência"
- [ ] T037 Rodar `docker compose exec -T api npx vitest run`, `docker compose exec -T web npx vitest run`, build da tela; conferir o `quickstart.md` de ponta a ponta nos 2 tamanhos
- [ ] T038 Checklist de acessibilidade das 4 telas e registro das pendências jurídicas que ainda travam publicar

## Dependências

Fase 1 → 2 → 3 → 4. Fase 5 depende de 2 e 4. Fase 6 pode andar junto com a 5. T017 e T018 podem começar já na Fase 2. Fora desta entrega: feriados, tarefas (cadastro), banco de horas, acompanhamento, conferir e publicar completo.

## Fase 8: Domingo da mulher (CLT art. 386), 10/12/2026

- [x] T039 Coluna `sexo` em `funcionarios` (migration `20261210120000_funcionario_sexo`) e parâmetro `domingoFeminino` com vigência
- [x] T040 Motor: regra `domingoFeminino` (alerta por padrão), a regra geral de domingo seguido não vale para elas, domingos desbalanceados por grupo; parâmetro lido por `montarConfig`; testes
- [x] T041 Gerador: rodízio de domingo 1x1 para mulheres, 2x1 para os demais; testes
- [x] T042 API da escala não devolve o sexo; teste de integração do alerta
- [x] T043 Tela da escala: cartão "Domingo seguido sem folga quinzenal" na faixa de qualidade
- [ ] T044 Cadastro: campo Sexo no formulário e na lista da equipe, na planilha de importação e na API (dono e operador), sem analytics (em andamento por outro passo)
