# Research: Regime 12x36 por colaborador

## 1. Onde guardar o regime da pessoa

- **Decisão**: usar o campo `regime` (texto) que `funcionarios` já tem; "12x36" liga o regime e qualquer outro valor (vazio, "6x1", "CLT") é Padrão.
- **Por quê**: o campo já existe, já é importado da planilha (323 pessoas com "6x1" hoje) e não é usado por nenhuma conta. Evita migration e mantém o dado das lojas.
- **Alternativas**: coluna booleana nova (exige migration e deixa o campo antigo sem uso); enum no banco (idem, e rejeitaria valores que já existem).

## 2. Como reconhecer o 12x36 em texto livre

- **Decisão**: uma função única `ehDoze36(regime)` que ignora maiúsculas, espaços e o "x" escrito como "X" ou "×" ("12x36", "12 X 36", "12×36"). O formulário e a importação gravam sempre "12x36".
- **Por quê**: a planilha é digitada à mão; reconhecer variações evita pessoas ficando no padrão por um espaço.
- **Alternativas**: aceitar só o texto exato (frágil).

## 3. Onde ficam os números do 12x36

- **Decisão**: um módulo único `regras/doze36.ts` com 12 h por turno, 36 h de descanso, 4 dias por semana e 42 h de média por semana.
- **Por quê**: a tabela de parâmetros (`parametros_legais`) é por "fase" (atual, r42, r40) e a lista de fases está espalhada pelas telas e contas; uma quarta fase mexeria em tudo isso. O módulo único dá o mesmo resultado (um lugar só para mudar) com pouco risco.
- **Alternativas**: quarta fase na tabela (grande e arriscado agora; pode vir depois com uma tela de parâmetros).

## 4. Como representar o ciclo de duas semanas

- **Decisão**: o turno guardado da pessoa 12x36 é o da **semana A**. A **semana B** é derivada na hora, nos dias que a semana A não usa ({seg, qua, sex, dom} ↔ {ter, qui, sáb}), com o mesmo horário. Só é válido o padrão "dia sim, dia não": a semana A com 4 dias alternados ou com 3 dias ({ter, qui, sáb}); qualquer outro padrão gera o aviso de 36 horas de descanso.
- **Por quê**: os dados continuam como são (uma semana por pessoa), sem tabela nova e sem migration; a semana B nunca precisa ser guardada nem editada à mão.
- **Alternativas**: guardar as duas semanas (mais dados, edição em dobro); calendário por datas (muito maior que o pedido).

## 5. Como conferir a cobertura

- **Decisão**: calcular a cobertura da semana A e da semana B e usar, para cada dia e hora, o **menor** número de pessoas das duas. Isso vale para a simulação e para o diagnóstico. A tela ganha um alternador A/B só para ver cada semana.
- **Por quê**: se a loja cobre nas duas semanas, cobre sempre; é a conferência segura e mantém uma única cobertura nas telas e nos cartões.
- **Alternativas**: usar só a semana A (esconderia falta na B); média das duas (esconderia faltas).

## 6. Como as conferências de jornada tratam quem é 12x36

- **Decisão**: em `avaliarSimulacao`, quem é 12x36 pula as conferências da regra (horas por dia, dias, teto semanal, interjornada de 11 h) e recebe as do 12x36: turno de até 12 h (bruto), 36 h de descanso entre turnos e no máximo 4 dias. As conferências que valem para todos continuam (intervalo dentro do turno, saída depois da entrada).
- **Por quê**: é o que a spec pede (FR-004 e FR-005) e deixa o Padrão idêntico.

## 7. Capacidade e hora extra

- **Decisão**: a capacidade semanal de uma pessoa 12x36 é 42 h (do módulo) em vez do mínimo entre carga e teto da regra; quem é 12x36 não entra no grupo que pode fazer hora extra (o turno já é de 12 h).
- **Por quê**: FR-008 e FR-010; uma pessoa em 12x36 não faz 2 h extras por dia sobre o turno de 12 h.

## 8. Ajuste de jornada, folgas e esticamento

- **Decisão**: `ajustarJornada`, `esticarTurnos` e `aplicarFolgas` tratam quem é 12x36 como horário fixo: não mexem no turno nem nos dias.
- **Por quê**: FR-011; esses ajustes foram feitos para a regra de 5 ou 6 dias com 8 h e quebrariam o ciclo.

## 9. Custo

- **Decisão**: o cálculo da folha já usa o salário médio da função por pessoa; nenhuma conta muda. Só garantimos que a hora extra não some custo para quem é 12x36.
- **Por quê**: FR-010; o salário mensal já cobre o regime nesta entrega.

## 10. Dado antigo

- **Decisão**: simulações já gravadas não têm `regime` no quadro e valem como Padrão. Ao reabrir um rascunho, o quadro recebe o regime atual do cadastro só para as pessoas que ainda estão na equipe (a mesma regra de hoje para o resto do quadro).
- **Por quê**: não quebrar nada que já existe (SC-004).
