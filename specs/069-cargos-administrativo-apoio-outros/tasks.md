# Tasks: Administrativo, Apoio e Outros entram no cálculo (spec 069)

Regra geral: nos arquivos que outras sessões também mexem (`capacidade.ts`, `avaliar.ts`, `semana-com-folgas.ts`, `turnos.ts`), mudar só a referência à lista de cargos. Testes antes do código (Vitest).

## Fase 1 — Base única de cargos (servidor)
- [x] T001 Teste: `funcoes.test.ts` — seis cargos aceitos, ordem fixa, `Perfumaria` descartada, `soNoCalculo` mantém Apoio.
- [x] T002 Ampliar `FUNCOES_NO_CALCULO` em `cadastros/funcoes.ts` e fazer `planilhas/campos.ts` (`FUNCOES_ESCALA`), `simulacoes/simulacoes.schemas.ts` e `cadastros/configuracao.ts` usarem essa lista (sem cópia).
- [x] T003 `regras/perfis.ts`: `FUNCOES_PADRAO_MINIMO` com Administrativo, Apoio e Outros = 0.
- [x] T004 Teste de não regressão: loja só com os 3 cargos gera os mesmos números (diagnóstico e simulação) — fixar os resultados atuais antes de mexer no resto.

## Fase 2 — Banco
- [x] T005 Migration `<data>_cargos_no_calculo`: `funcao_escala` nulo/desconhecido/Perfumaria → `Outros`; cargo "Outros Cargos (Fora do Cálculo)" → "Outros". Atualizar comentário do `schema.prisma`.
- [x] T006 Teste de integração da migration (nulo, Apoio, Perfumaria, cargo conhecido ficam como esperado). Aplicar no Compose local (sem reset).

## Fase 3 — Cadastro e importação (US1, US2)
- [x] T007 Testes `processar.test.ts`: seis cargos, sinônimos, desconhecido→Outros com aviso, vazio→sem cargo.
- [x] T008 `processar.ts` (`deduzirFuncao`) + aviso informativo na revisão da importação.
- [x] T009 `planilhas/modelo.ts` e colunas de meta/salário em `campos.ts` para os três novos; texto de instrução atualizado.
- [x] T010 `cadastros.schemas.ts`/`cadastros.repository.ts`: validar seis cargos; contagem por loja inclui todos.
- [x] T011 Teste de integração: cadastrar e importar com cada cargo; pendência só para quem está sem cargo.

## Fase 4 — Cálculo (US3)
- [x] T012 Testes: `turnos.ts`/`capacidade`/`custo` com os cargos novos (linha própria, não somam em Atendimento, salário na folha).
- [x] T013 `regras/turnos.ts`, `escala/escala.schemas.ts`, `custos/*`, `escala/diagnostico.ts`: ampliar enums, tirar descarte de Apoio, nomes de cargo em textos ("administrativo", "apoio").
- [x] T014 Conferir que `resultado.ts`, `escala.repository.ts` e `simulacoes.routes.ts` já aceitam os seis (via lista única) e que vaga manual aceita os seis.

## Fase 5 — Tela
- [x] T015 Teste `equipe.test.js`: seletor com seis cargos, sem "Fora do Cálculo"; cargo mostrado pelo nome.
- [x] T016 Criar `frontend/react/src/features/cargos.js` (lista, ordem, nome singular, token de cor) e trocar as listas duplicadas: `equipe.js`, `turnos.js`, `formato.js`, `EscalaPorHora.jsx`, `semana-regras.js`, `LinhaDaFuncao.jsx`, `LinhaDaSemana.jsx`, `EscalaDaSemana.jsx`, `tabela-regras.js`, `montar.js`, `linha-regras.js`, `TabelaDeTurnos.jsx`.
- [x] T017 `FormFuncionario.jsx`/`AbaEquipe.jsx`: seis opções, remover rótulo "Fora do Cálculo".
- [x] T018 Cores e etiquetas novas em `styles/alquimia.css`.
- [x] T019 Escala: linha de cargo novo só aparece se há gente ou meta; teste das regras puras (ordem, linha vazia oculta).
- [x] T020 Diagnóstico: pendência "sem função de escala" só para sem cargo; campos de meta/salário para os seis na configuração.

## Fase 6 — Fechamento
- [x] T021 Rodar toda a suíte (servidor e tela) e a checagem de tipos/lint.
- [x] T022 Conferência no navegador (Compose): seletor de cargo com os seis (conferido na tela), cadastro de Administrativo e diagnóstico (conferido pela API: linha própria, sem falta, fora do cálculo = 0). Não conferidos visualmente: importação de planilha pela tela e cores na escala por hora/semana (cobertos por testes).
- [x] T023 Atualizar a branch com a `main` mais recente (rebase), rodar a suíte de novo; checar conflito com `feat/regime-12x36` e spec 067/068 só por leitura.
- [x] T024 Commits, push só da branch `feat/cargos-no-calculo`, entregar link de comparação, título e corpo do PR.

Ordem: 1 → 2 → 3 e 4 (podem andar juntas após 1–2) → 5 → 6. MVP: fases 1–3 (cadastrar e importar já contando); 4–5 completam o resto.
