# Pesquisa — spec 069

- O motor é por nome de cargo: `capacidade.ts` (linhas 112–140), `avaliar.ts` (linhas 173–210) e `diagnostico.ts` iteram sobre nomes, sem somar cargos. Logo a resposta "não cobrem o atendimento" não exige código novo no motor.
- Lista fixa de três cargos escrita à mão em: `cadastros/funcoes.ts`, `planilhas/campos.ts` (2×), `simulacoes/simulacoes.schemas.ts`, `regras/perfis.ts`, `cadastros/configuracao.ts`, e na tela em `equipe.js`, `turnos.js`, `formato.js`, `EscalaPorHora.jsx`, `semana-regras.js`, `LinhaDaFuncao.jsx`, `LinhaDaSemana.jsx`, `EscalaDaSemana.jsx`, `tabela-regras.js`, `montar.js`, `linha-regras.js`, `TabelaDeTurnos.jsx`.
- Hoje "Outros (fora do cálculo)" é gravado como `funcao_escala` nulo, indistinguível de "sem cargo". Por isso a migration de dados.
- Alternativa descartada: guardar um campo "entra no cálculo" separado. Mais tabelas e telas para o mesmo efeito.
