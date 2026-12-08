# Implementation Plan: Turnos separados para dias úteis e fim de semana

**Branch**: `fix/turnos-dias-uteis-fim-de-semana-independentes` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

## Summary

Hoje a loja guarda uma lista de turnos (`turnos`) usada nos 7 dias. A solução acrescenta uma segunda lista, `turnosFimDeSemana`, dentro do mesmo JSON já gravado na loja. `turnos` passa a significar "dias úteis". Quando `turnosFimDeSemana` não existe, vale `turnos` (é assim que as lojas atuais seguem iguais, sem migration e sem perda). O motor de cálculo já pergunta a exigência por dia (`emHora(funcao, dia, hora)`); cada fatia de turno passa a dizer a que grupo pertence e o motor filtra pelo dia.

## For the reader

Chosen: guardar a lista do fim de semana ao lado da lista atual e, quando ela não existir, usar a atual.

Why: assim as lojas de hoje não mudam nada e nada precisa ser apagado ou convertido no banco.

## Technical Context

**Language/Version**: TypeScript (Node 22), React + Vite
**Primary Dependencies**: Express, Zod, Prisma, Vitest (já no projeto)
**Storage**: PostgreSQL, coluna JSON `turnos` da loja (sem mudar a estrutura da tabela)
**Testing**: Vitest no backend e no front (`docker compose exec -T web npx vitest run`, e o do api)
**Target Platform**: Docker Compose local
**Project Type**: web (api + web)
**Constraints**: lojas atuais e simulações já gravadas devem dar o mesmo resultado de antes
**Scale/Scope**: ~10 arquivos do backend, ~5 do front

## Constitution Check

- I Spec Kit: seguido (spec → plan → tasks → implement com aprovação).
- III Stack: nenhuma tecnologia nova.
- IV Banco só muda por migration: **não há mudança de estrutura**; só o conteúdo do JSON ganha um campo opcional. Nenhuma migration.
- V Dados protegidos: nada é apagado; nenhum comando destrutivo.
- Resultado: passa, antes e depois do desenho.

## Project Structure

```text
specs/067-turnos-uteis-e-fim-de-semana/
├── plan.md  research.md  data-model.md  quickstart.md  tasks.md (próxima etapa)

backend/node/src/modules/
├── regras/turnos.ts        # tipo, validação, cobertura e exigências por grupo
├── regras/requisitos.ts    # Fatia ganha `grupo`; emHora filtra pelo dia
├── cadastros/painel.ts, cadastros.schemas.ts   # gravar/ler os dois grupos
├── escala/ (diagnostico, quadro-turnos, escala.service, escala.repository)
└── simulacoes/ (simulacoes.service, cobertura-simulacao)

frontend/react/src/features/cadastro-loja/
├── configuracao.js, AbaRegras.jsx, MinimoPessoas.jsx   # dois grupos no estado e na tela
├── turnos.js (erros por grupo) e turnos/ (tabela, gráfico)
```

**Structure Decision**: mexer só onde os turnos já são lidos; sem módulo novo.
