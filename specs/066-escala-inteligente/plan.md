# Implementation Plan: Escala Inteligente

**Branch**: `feat/escala-inteligente` | **Date**: 2026-11-24 | **Spec**: [spec.md](spec.md)

**Input**: spec 066 e o protótipo clicável em `docs/escala-inteligente/prototipo/` (telas 1 a 4 e celular).

## Summary

O gerente cria a escala do mês da loja em um assistente de 4 passos, o sistema gera uma escala sugerida, e a grade mensal mostra erros e avisos, nota de qualidade e permite ajustes pontuais e semanais, com a visão do dia. As regras (descanso de 11 h, domingos, farmacêutico, cobertura) rodam no servidor, num motor sem dependências com testes, lendo parâmetros com data de vigência. A tela é nova, no front React já existente, seguindo o protótipo e os tokens Alquimia que o projeto já tem.

## For the reader

Chosen: o motor de regras e o gerador de escala ficam no servidor (Node), e a tela só mostra e pede análise; sem nenhuma tecnologia nova.

Why: uma única fonte de verdade para o que é erro (também usada ao publicar) e o time de operações calibra as regras sem mexer na tela.

## Technical Context

**Language/Version**: TypeScript (Node 22) na API; JavaScript/React 18 + Vite + Tailwind 3 na tela (como o projeto já usa).

**Primary Dependencies**: Express, Zod, Prisma (já existentes). Nenhuma biblioteca nova: arrastar com eventos do ponteiro do navegador, impressão com CSS.

**Storage**: PostgreSQL 16, tabelas novas por migration do Prisma (ver `data-model.md`).

**Testing**: Vitest no motor (uma suíte por regra), testes de rota com banco (padrão do módulo `escala`), Vitest na tela para a lógica pura.

**Target Platform**: web, 1440 px e 390 px.

**Project Type**: aplicação web (API + front) no Docker Compose existente.

**Performance Goals**: analisar uma escala de 12 pessoas × 31 dias em menos de 200 ms; gerar a escala sugerida em menos de 3 s.

**Constraints**: acesso por loja já existente; regras legais só por parâmetros com vigência (FR-022); nada de valores jurídicos fixos no código; o jurídico ainda não validou (`pesquisa-legal.md`).

**Scale/Scope**: lojas de até ~40 pessoas; histórico de ajustes por escala; 4 telas nesta entrega.

## Constitution Check

- I Spec Kit: spec → plano → tarefas → implementação, com aprovação a cada etapa. OK.
- II Docker: nada novo a instalar; sobe pelo Compose. OK.
- III Stack padrão: sem tecnologia nova. OK.
- IV Migration: todas as tabelas por Prisma Migrate. OK.
- V Dados locais: nenhuma tarefa apaga volume ou banco. OK.
- VI/VIII: linguagem simples, decisões técnicas do agente. OK.
- VII MVP: histórias 1 e 2 primeiro; feriados, tarefas, banco de horas, acompanhamento e publicar ficam como pontos de extensão. OK.

Reavaliado após o desenho: sem violações.

## Project Structure

### Documentation (this feature)

```text
specs/066-escala-inteligente/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
└── tasks.md   # /speckit-tasks
```

### Source Code

```text
backend/node/
├── prisma/schema.prisma + migration nova        # escalas, pessoas, celulas, turnos, ausencias, ajustes, parametros_escala
└── src/modules/escalas/
    ├── motor/                  # funcoes puras: descanso, domingos, folga-fixa, repeticao, cobertura, farmaceutico, intervalo, nota
    ├── gerador/                # escala sugerida (folgas, domingos, rodizio, reparo do descanso)
    ├── parametros.ts           # le parametros_escala pela data (vigencia)
    ├── escalas.repository.ts
    ├── escalas.service.ts
    ├── escalas.schemas.ts
    └── escalas.routes.ts       # /api/v1/escalas

frontend/react/src/features/escala-inteligente/
├── lista/                      # tela 1
├── assistente/                 # tela 2 (4 passos)
├── mes/                        # tela 3: grade, faixa de qualidade, painel da celula, tabelas de horarios
├── dia/                        # tela 4: grafico e linha do tempo arrastavel
├── componentes/                # chip de status, celula, nota, caixa de erro (reutilizaveis)
└── api.js, estado.js           # chamadas e estado da tela
frontend/react/src/shell/menu.js  # item "Escala Inteligente"
```

**Structure Decision**: módulo novo `escalas` na API (separado de `escala`, que é o diagnóstico) e pasta nova `escala-inteligente` no front. Reaproveita `Funcionario`, `Loja.horarios`, `VendaHora`, auditoria e o acesso por loja.

## Pontos de extensão (não implementados agora)

Rotas e botões reservados: feriados e dias especiais, tarefas, banco de horas, acompanhamento e conferir e publicar. O botão Publicar já existe e já bloqueia com erro de descanso e de farmacêutico.
