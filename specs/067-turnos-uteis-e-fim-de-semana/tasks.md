# Tasks: Turnos separados para dias úteis e fim de semana

**Input**: `specs/067-turnos-uteis-e-fim-de-semana/` (spec, plan, research, data-model, contracts, quickstart)

**Formato**: `- [x] T### [P] [US#] descrição com caminho`. Backend em `backend/node/src/modules/`, tela em `frontend/react/src/features/cadastro-loja/`. Cada tarefa de código começa pelo teste que falha.

## Phase 1: Regra de dados no backend (base de tudo)

- [x] T001 [US1,US3] Teste em `regras/turnos.test.ts`: `turnosDoFimDeSemana(t)` devolve `turnosFimDeSemana` ou, se ausente/vazio, `turnos`; tipo `TurnosLoja` com o campo opcional
- [x] T002 [US2] Teste em `regras/requisitos.test.ts`: fatia com `grupo` só vale nos dias do grupo (0–4 úteis, 5–6 fim de semana); fatia sem `grupo` vale em todos os dias
- [x] T003 [US2] Implementar T001/T002 em `regras/turnos.ts` e `regras/requisitos.ts` (`Fatia.grupo`, `emHora` filtra pelo dia, `exigenciasDaLoja` gera fatias dos dois grupos)
- [x] T004 [US2] Teste e ajuste de `coberturaDeTurnos`/`avisosDeTurnos`/`validarTurnos` para olhar a lista do grupo de cada dia e prefixar erros do fim de semana com "Fim de semana:"

## Phase 2: Gravar e ler (API)

- [x] T005 [US1] Teste e ajuste em `cadastros/cadastros.schemas.ts` e `cadastros/painel.ts`: aceitar `turnosFimDeSemana` (e `null`), validar cada lista, gravar sem tocar na outra, devolver os dois campos já resolvidos; teste de integração de editar um grupo sem mexer no outro
- [x] T006 [US3] Teste: loja com JSON antigo (sem o campo novo) lê com os mesmos turnos nos dois grupos e a exigência/escala dá o mesmo resultado de antes

## Phase 3: Escala e simulações usam o grupo certo

- [x] T007 [P] [US2] `escala/diagnostico.ts`, `escala/quadro-turnos.ts`, `escala/escala.service.ts`, `escala/escala.repository.ts`: passar os dois grupos adiante e usar o do dia; testes de cobertura por grupo
- [x] T008 [P] [US2] `simulacoes/simulacoes.service.ts` e `simulacoes/cobertura-simulacao.ts`: mesma coisa; teste de que simulação já gravada (fatias sem grupo) segue igual

## Phase 4: Tela (Custos e turnos)

- [x] T009 [US1] Teste em `turnos.test.js`/`equipe`-estilo para `configuracao.js`: estado com `turnos` e `turnosFimDeSemana`; rascunho antigo abre com cópia; **teste que falhava no relato**: editar dias úteis não altera fim de semana e vice-versa
- [x] T010 [US1] `configuracao.js`, `AbaRegras.jsx` (envio e erros por grupo) e `turnos.js` (`errosDosTurnos` por grupo)
- [x] T011 [US1] `MinimoPessoas.jsx`: o seletor Dias úteis / Sábado e domingo escolhe a lista editada pela tabela, gráfico, "+ Adicionar turno" e "Sugerir turnos"; texto claro de qual grupo está aberto

## Phase 5: Verificação e entrega

- [x] T012 Rodar `docker compose exec -T web npx vitest run` e os testes do api; corrigir o que quebrar
- [ ] T013 Conferir no navegador (não feito: o ambiente no ar roda o código da outra pasta) (http://localhost:3000) o roteiro do `quickstart.md`
- [x] T014 Atualizar `frontend/FRONTEND.MD`/`backend/BACKEND.md` se citarem "turnos iguais todos os dias"; sincronizar templates se necessário (`sh scripts/sync-templates.sh`)
- [x] T015 Commit na branch (com `Co-Authored-By`), push só da branch e entregar link de comparação, título e corpo do PR

## Dependências

T001–T003 → T004 → T005 e T006 → T007 e T008 (paralelos) → T009 → T010 → T011 → T012 → T013 → T014 → T015.

## MVP

Fases 1 a 4: dois grupos independentes na tela, gravados, e usados pelos cálculos.

## Ajustes pedidos depois da primeira entrega

- [x] A1 O grupo "Sábado e domingo" passa a se chamar "Fim de semana" na tela e nas mensagens de erro
- [x] A2 O filtro "Faturamento médio por hora" fica na mesma linha do seletor de grupo (Dias úteis / Fim de semana) e só mostra os tipos do grupo
- [x] A3 As faixas do gráfico de turnos podem ser arrastadas: o corpo desloca o turno e as bordas mudam início e fim, de 1 em 1 hora, dentro do horário da loja (antes só dava para mover o limite entre turnos que se encostam)
