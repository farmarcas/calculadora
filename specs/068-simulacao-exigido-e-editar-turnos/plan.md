# Implementation Plan: Simulação mostra o exigido por hora e deixa editar os turnos

**Branch**: `fix/turnos-dias-uteis-fim-de-semana-independentes` (mesma da spec 067) | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

## Summary

Duas mudanças só na tela, sem mudar o cálculo nem o banco:
1. A caixa de cada hora passa a mostrar `pessoas/exigido`. O dado já chega da API (`exigido` em cada hora da cobertura): é só mudar o texto e a descrição falada.
2. Um lápis no fim da linha de cada função abre uma janela (modal) que reaproveita a tela de turnos do cadastro. Ao salvar, grava na loja pela rota que já existe (`PUT /lojas/:id/configuracao`) e a simulação é recarregada, porque o rascunho lê os turnos da loja ao vivo.

## For the reader

Chosen: mostrar "2/2" e "1/2" nas caixas e abrir a edição dos turnos numa janela, reaproveitando a tela do cadastro e gravando no cadastro da loja.

Why: o número exigido já existe e a tela de turnos já está pronta, então a pessoa edita sem sair da simulação e as duas telas nunca divergem.

## Technical Context

**Language/Version**: React + Vite (JavaScript), Tailwind; sem mudança no backend
**Storage**: nenhuma mudança; usa `PUT /lojas/:id/configuracao` (perfis dono e gestor) e `GET /lojas/:id/painel` e `/diagnostico` (leitura)
**Testing**: Vitest no front (`docker compose exec -T web npx vitest run`)
**Project Type**: web
**Constraints**: rascunho lê a loja ao vivo (recarregar traz o novo exigido); simulação gravada usa premissas congeladas (o lápis só aparece em rascunho editável); não pode haver segunda versão do formulário de turnos

## Constitution Check

- I Spec Kit: seguido. III Stack: nenhuma tecnologia nova. IV/V: sem banco, sem comando destrutivo. Passa.

## Project Structure

```text
specs/068-simulacao-exigido-e-editar-turnos/
├── plan.md  research.md  quickstart.md  tasks.md (próxima etapa)

frontend/react/src/features/simulacao/escala/
├── escala-regras.js        # texto "pessoas/exigido" e descrição falada (testado)
├── LinhaDaFuncao.jsx       # caixa nova + botão lápis no fim da linha
├── EscalaMobile.jsx        # mesma caixa na faixa do celular
├── EscalaPorHora.jsx       # abre/fecha a janela e pede recarregar
└── ModalTurnosDaLoja.jsx   # janela: carrega a loja, edita (MinimoPessoas), salva
frontend/react/src/features/simulacao/SimulacaoPage.jsx, useSimulacao.js  # recarregar após salvar
frontend/react/src/features/cadastro-loja/MinimoPessoas.jsx  # reaproveitado como está
```

**Structure Decision**: componente novo só para a janela; o formulário de turnos continua sendo o do cadastro.
