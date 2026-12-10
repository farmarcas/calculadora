# Implementation Plan: Regime 12x36 por colaborador

**Branch**: `feat/regime-12x36` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/066-regime-12x36/spec.md`

## Summary

Cada colaborador passa a ter um regime (Padrão ou 12x36), guardado no campo `regime` que o cadastro da equipe já tem. Quem é 12x36 é conferido por regras próprias (turno de até 12 h, 36 h de descanso, dias alternados, no máximo 4 dias por semana) e sai das conferências de jornada de 44h/42h/40h. Um módulo novo e puro (`regras/doze36.ts`) concentra os números e as contas; a avaliação da simulação, a capacidade, o diagnóstico, a hora extra e o ajuste de jornada passam a perguntar a ele. A cobertura é conferida nas duas semanas do ciclo (a de 4 turnos e a de 3) tomando a pior hora a hora. A tela da equipe ganha o seletor de regime e a escala hora a hora mostra a etiqueta "12x36" e a semana A ou B. Sem migration de banco.

## For the reader

Chosen: usar o campo "regime" que o cadastro já tem, com um módulo único de regras do 12x36, e conferir a cobertura nas duas semanas do ciclo.

Why: o campo já existe e evita mexer no banco; o módulo único deixa os números (12 h, 36 h, 42 h) num só lugar para o jurídico mudar; conferir as duas semanas é o que mostra de verdade se a loja fica coberta.

## Technical Context

**Language/Version**: TypeScript em Node 22 (API) e JavaScript React 18 + Vite (tela), como o resto do projeto.

**Primary Dependencies**: as que já existem (Express, Zod, Prisma, Vitest; React, Tailwind). Nenhuma nova.

**Storage**: PostgreSQL 16. Sem migration: usa `funcionarios.regime` (texto, já existe). O `quadro` das simulações é JSON e ganha um campo opcional `regime`; simulações antigas, sem ele, valem como Padrão.

**Testing**: Vitest unitário (regras puras e telas) e testes de integração da API (rotas de simulação e de funcionários); verificação na tela pelo navegador.

**Target Platform**: o ambiente Docker Compose do projeto (api :4000, web :3000).

**Project Type**: aplicação web (backend Node + frontend React).

**Performance Goals**: avaliar a simulação duas vezes (semanas A e B) só quando há alguém em 12x36; sem custo extra no caso comum.

**Constraints**: quem é Padrão deve dar exatamente os números de hoje (nenhuma mudança nos testes existentes). Permissões como hoje, checadas no servidor.

**Scale/Scope**: equipes de até algumas dezenas de pessoas por loja; ~6 módulos do backend e ~4 componentes da tela tocados.

## Constitution Check

*GATE: passou antes da pesquisa e continua passando depois do desenho.*

- **I. Spec Kit**: spec aprovada, este plano e as tarefas vêm antes do código. OK.
- **II. Docker**: nada novo para instalar; tudo roda no Compose. OK.
- **III. Stack padrão**: nenhuma tecnologia nova. OK.
- **IV. Banco só muda por migration**: não há mudança de estrutura. O campo `regime` já existe. OK.
- **V. Dados protegidos**: nenhum comando destrutivo; nada de reset do banco. OK.
- **VI/VII. Linguagem simples e começar pequeno**: primeira entrega é só a mistura por colaborador, em fatias que dão resultado visível a cada uma. OK.
- **VIII. Agente decide o técnico**: as escolhas estão em `research.md`; o usuário só decide o que o produto faz. OK.

## Project Structure

### Documentation (this feature)

```text
specs/066-regime-12x36/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── api.md
└── tasks.md             # gerado depois, por /speckit-tasks
```

### Source Code (repository root)

```text
backend/node/src/modules/
├── regras/
│   ├── doze36.ts                    # NOVO: números e contas puras do 12x36
│   ├── doze36.test.ts               # NOVO
│   ├── capacidade.ts                # capacidade de 42 h na média; fora da hora extra
│   └── hora-extra.ts                # quem é 12x36 não entra no grupo que faz hora extra
├── simulacoes/
│   ├── avaliar.ts                   # ramo por regime, semana B e pior hora
│   ├── resultado.ts                 # folha: 12x36 sem hora extra
│   ├── simulacoes.service.ts        # quadro e equipe carregam o regime; troca de regra não reajusta
│   └── simulacoes.routes.ts         # funcionariosDaLoja devolve o regime
├── escala/
│   ├── semana-com-folgas.ts         # ajustarJornada, esticar e folgas ignoram 12x36
│   └── (diagnóstico/cenários)       # cobertura pela pior das duas semanas
└── cadastros/
    ├── cadastros.schemas.ts         # regime aceita "12x36" (e variações) e normaliza
    └── processar.ts                 # importação normaliza "12 x 36" → "12x36"

frontend/react/src/features/
├── cadastro-loja/FormFuncionario.jsx        # seletor "Regime" (Padrão | 12x36)
├── cadastro-loja/AbaEquipe.jsx              # etiqueta 12x36 na lista
└── simulacao/escala/
    ├── LinhaDaPessoa.jsx                    # etiqueta "12x36" e barra de 12 h
    ├── EscalaPorHora.jsx                    # alternador Semana A / Semana B
    └── escala-regras.js                     # avisos e cálculo da semana B no front
```

**Structure Decision**: aplicação web existente (backend + frontend), mudança concentrada num módulo novo e pequeno no backend e em pontos de entrada já existentes; a tela só mostra e edita.

## Slices (ordem de entrega)

1. **Núcleo 12x36 (puro)**: números, reconhecer o regime, ciclo das duas semanas, regras de conferência, capacidade média. Só testes unitários.
2. **Regime nos dados**: aceitar e normalizar `12x36` na API de funcionários e na importação; carregar o regime no quadro, na equipe da simulação e no diagnóstico. Seletor na tela da equipe.
3. **Avaliação da simulação (P1)**: quem é 12x36 sai das conferências de jornada e recebe as do 12x36; a escala hora a hora mostra o turno de 12 h com a etiqueta.
4. **Cobertura e capacidade (P2)**: semana B derivada, pior hora a hora no diagnóstico e na simulação, alternador A/B na tela; capacidade de 42 h.
5. **Custo (P2)**: sem hora extra para 12x36 e fora do ajuste de jornada, das folgas e do esticamento; folha inalterada.
6. **Fechamento**: testes de ponta a ponta, conferência de que Padrão não mudou, roteiro do `quickstart.md`.

## Complexity Tracking

Nenhuma violação da constituição a justificar. Um desvio em relação à spec original foi registrado: os números do 12x36 ficam num módulo único, e não na tabela de parâmetros das fases (ver `research.md`, decisão 3 e a spec, FR-012).
