# Implementation Plan: Administrativo, Apoio e Outros entram no cálculo da escala

**Branch**: `feat/cargos-no-calculo` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

## Respostas de negócio aprovadas
1. Os três cargos novos **não cobrem o atendimento**: aparecem como linhas próprias, contam horas e folha, mas não são somados a Atendimento/Caixa.
2. Têm **só meta opcional** (como Atendimento e Caixa). Farmacêutico segue o único com mínimo obrigatório.

## Resumo técnico
O motor (capacidade, cobertura, avaliar, diagnóstico) já trabalha por **nome de cargo** (mapas `Record<string, …>`), sem somar cargos entre si. Por isso a regra (1) já é o comportamento natural: o trabalho é, quase todo, **ampliar a lista de cargos** que hoje está escrita à mão em ~15 lugares, e consertar os pontos que tratam "qualquer coisa fora da lista" como "fora do cálculo".

## Decisões (o que escolhi e por quê)
- **Uma lista única de cargos por lado** (servidor: `cadastros/funcoes.ts`; tela: novo `frontend/react/src/features/cargos.js`), e os ~15 pontos que repetem a lista passam a importá-la. *Por quê:* hoje trocar cargo exige mexer em tudo, e é aí que as outras sessões vão esbarrar; com uma lista só, conflito futuro é de uma linha.
- **Ordem fixa**: Farmacêutico, Atendimento, Caixa, Administrativo, Apoio, Outros. *Por quê:* os três atuais não mudam de posição.
- **Migração de dados** (uma migration SQL, sem tabela nova): `funcao_escala` nulo ou desconhecido → `Outros`; `Perfumaria` → `Outros`; `Apoio` fica `Apoio`; texto antigo do cargo "Outros Cargos (Fora do Cálculo)" → "Outros". *Por quê:* quem hoje está em "Outros" é gravado como nulo, então só migrando o dado ele passa a contar. Efeito a avisar: colaborador importado sem cargo nenhum também vira Outros; a pendência "sem função de escala" continua existindo para quem ficar sem cargo depois (planilha com cargo em branco).
- **Planilha**: cargo reconhecido por nome ou sinônimo (administrativo, auxiliar administrativo, apoio, limpeza, serviços gerais...); texto não reconhecido e não vazio → `Outros` com aviso informativo na revisão; vazio → sem cargo. Colunas de meta e salário por cargo da planilha de configuração ganham os três cargos.
- **Sem mínimo obrigatório**: `FUNCOES_PADRAO_MINIMO` ganha os três com 0. Os mapas antigos de mínimos/salários que traziam `Apoio` deixam de ser descartados (`FUNCOES_ANTIGAS` encolhe para só `Perfumaria`, que migra para Outros).
- **Linhas vazias não poluem**: a escala só mostra linha de um cargo novo se há gente (ou meta) nele, então loja com os 3 cargos de hoje fica idêntica.
- **Cor e etiqueta**: três novos tokens no design system (`alquimia.css`), no mesmo padrão dos atuais; sem componente novo.
- **Contratações sugeridas**: continuam sugerindo só os cargos que o cenário já sugere; o usuário pode adicionar vaga manual de qualquer um dos seis (a vaga manual valida pelo enum ampliado).

## Constitution Check
- Spec Kit (I): spec aprovada, plano agora, tarefas e implementação depois. OK.
- Docker (II) / stack (III): nenhuma tecnologia nova. OK.
- Banco só por migration (IV): reclassificação via migration Prisma de dados, versionada. OK.
- Dados locais (V): nenhum comando destrutivo; migration só faz UPDATE. OK.

## Arquivos e áreas afetados
| Área | Arquivos | Mudança |
|---|---|---|
| Lista única (servidor) | `cadastros/funcoes.ts`; `planilhas/campos.ts` (`FUNCOES_ESCALA`, `FUNCOES_CONFIG`); `simulacoes/simulacoes.schemas.ts` | seis cargos; as listas duplicadas passam a reexportar |
| Cadastro | `cadastros/cadastros.schemas.ts`, `cadastros.repository.ts` | aceitar seis; contagem por loja considera todos |
| Planilha | `cadastros/processar.ts` (`deduzirFuncao`), `planilhas/modelo.ts`, `campos.ts` | sinônimos, "Outros" com aviso, lista suspensa, colunas de meta/salário |
| Motor | `regras/perfis.ts`, `regras/turnos.ts`, `escala/diagnostico.ts`, `escala/escala.schemas.ts`, `custos/*` | mínimos padrão 0, enums, textos de cargo ("administrativo", "apoio") |
| Banco | `prisma/migrations/<data>_cargos_no_calculo/` | UPDATE de reclassificação; comentário do `schema.prisma` |
| Tela | `cadastro-loja/equipe.js`, `FormFuncionario.jsx`, `AbaEquipe.jsx`, `turnos.js`, `TabelaDeTurnos.jsx`; `simulacao/formato.js`, `escala/*` (ordem, cores, legenda); `diagnostico/*` (ordem, nome do cargo, pendência) | seis cargos, sem "Fora do Cálculo", cores novas |
| Testes | mesmos módulos | ver abaixo |

## Estratégia de testes
- **Não regressão (SC-003)**: teste comparando diagnóstico/simulação de loja só com os 3 cargos, antes × depois (números idênticos).
- Unitários (Vitest): `deduzirFuncao` (seis cargos, sinônimos, desconhecido→Outros, vazio→nulo); `exigenciasDaLoja` e `capacidade` com os cargos novos (não somam em Atendimento); `custo` com salário dos novos; `equipe.js` (cargo mostrado, formulário, validação).
- Integração (Postgres do Compose): cadastro e importação com cada cargo; migration reclassifica nulo/Apoio/Perfumaria; pendência só para sem cargo.
- Telas: teste das regras puras da escala (ordem, linha só com gente) e conferência visual no navegador.

## Conflitos com as outras sessões (cuidado)
- Mexemos nos mesmos arquivos de `feat/regime-12x36` (`capacidade.ts`, `avaliar.ts`, `semana-com-folgas.ts`) e da spec 067/068 (`turnos.ts`, escala por hora). **Regra:** nesses arquivos, mudar só a referência à lista de cargos (uma ou duas linhas), sem reformatar nem mover código. Rebase na `main` antes de pedir o PR e rodar toda a suíte.

## Fora do escopo
Cargos livres criados pela pessoa; mínimo obrigatório para os novos; cobertura de balcão por eles; mudar regras trabalhistas por cargo.
