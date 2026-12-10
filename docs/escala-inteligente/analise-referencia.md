# Escala Inteligente — análise do sistema de referência (Moavi)

Levantamento feito em 24/11/2026, só leitura, no simulador de referência (escala 1521, loja 9139, mês "Julho", cargo Atendente). Nada foi salvo nem alterado lá.
Partes que **não** foram abertas (ficam como lacuna): texto dos "?" de cada regra de qualidade, vídeos de ajuda, o que o clique em célula faz nos modos Semanal/Pontual, Dia especial/Feriado/Folgas de feriado, Banco de horas, Tarefas.

## 1. Estrutura das telas

| Tela | O que tem |
| --- | --- |
| **Minhas escalas** (lista) | Nome, código da loja, filial, início, status (Agendada / Ativa / encerrada com data fim), ações Abrir, Criar escala, Desagendar; busca, Excel e CSV |
| **Escala** (página principal) | Abas por **cargo** e por **regime** (Atendente, Atendente 5x2, 5x2 40h, 5x2 42h, 12x36, Balconista, Farmacêutico, Líder…), cada uma com a contagem de pessoas |
| Faixa "Horário de funcionamento e regras do cargo" | Abertura/fechamento da filial por Semana, Sábado e Domingo; para o cargo: entrada, saída, carga horária, intervalo, regra de domingo (2x1) e tipo de escala (6x1) |
| **Qualidade do planejamento** | Nota da Filial e do cargo (ex.: 91,4% e 93,4%); cartões Erros e Avisos com contagem e total, cada um com olho para ligar/desligar o destaque na grade |
| **Escala** (grade) | Visões Mensal, Diária, Por tarefa; exibição Por código ou Por hora; linha de qualidade % por dia, linha Trabalhando e linha Folgas/ausências planejadas |
| Barra de ações | Editar escala, Tarefas (Individual, Coletivo, Gerenciar, Filtrar), Semanal, Pontual, Dia especial/Feriado (Dia especial, Feriado, Folgas de feriado), B. Horas (Individual, Coletivo), borracha para limpar ajustes |
| Tabelas de horários | Três tabelas (semana, sábado, domingo) com **códigos de turno** (1, 2, 3, 4; S1…; D1…), cada um com entrada, saída de almoço, volta e saída; versão com asterisco (1*) para o turno estendido; editar, excluir e adicionar |
| **Visão Diária** | Gráfico: curva de cupons (venda) da hora, barras de colaboradores presentes, linha tracejada do ajustado; abaixo, uma barra por pessoa mostrando turno, intervalo e turno; IQC do dia (ex.: 100%); comparar "Meus ajustes" com o original |

## 2. Modelo de montagem (o que o usuário faz)

O assistente de 10 passos da referência é o roteiro certo:

1. Criar nova escala (nome + data de início + Agendar).
2. Horário de funcionamento da filial (a loja só pede alteração por solicitação; as regras do cargo vêm prontas).
3. Colaboradores: incluir, remover, **ordenar por horário de entrada** (a primeira pessoa a chegar fica na primeira linha) e definir posição.
4. **Folgas fixas**: um dia da semana por pessoa, com "Sugerida" calculada a partir da venda por dia da semana (gráfico "Venda diária | Folga fixa": folgas vão para os dias de menor venda; sábado e domingo ficam sem sugestão de folga fixa).
5. **Folgas aos domingos**: último domingo de folga de cada pessoa, "Equilibrar folgas? Sim/Não", contagem de quem trabalha em cada domingo; avisa para não estourar a regra do domingo.
6. **Ausências** (férias, atestado…): período + motivo, com a opção "Cobertura? Sim/Não" (a ausência entra ou não no cálculo de cobertura).
7. **Horário dos colaboradores**: arrastar as barras do turno e do intervalo, esticar nas bordas para mudar a carga, digitar a entrada, ligar/desligar a linha no gráfico, mostrar/ocultar avisos, comparar original × ajustado, desfazer e remover ajustes.
8. Feriados e dias especiais.
9. Ajustes finais: **Semanal** (troca o horário de uma pessoa em um dia da semana, para todas as semanas; fica em negrito e sublinhado) e **Pontual** (só naquele dia).
10. Checar erros e avisos e imprimir.

Ao final do modo de edição há a tela "Sua escala está pronta" com atalhos para ajustar horários, ajustes finais, qualidade e impressão.

## 3. Regras observadas

**Dados da regra do cargo** (somente leitura na tela; alteração por solicitação):
- Entrada, saída, carga horária diária (07:20), intervalo (01:00), regra de domingo (2x1: 2 domingos trabalhados para 1 de folga) e tipo de escala (6x1).
- Mínimo e máximo de pessoas por cargo e se vende no balcão (ex.: Balconista: mín. 3, máx. 7, vende no balcão).
- Regimes por cargo: 5x2 (40h e 42h), 6x1, 12x36.

**Erros (vermelho, risco trabalhista):** Interjornada (descanso entre o fim de um turno e o começo do outro; a norma é 11 h).
**Avisos (amarelo, sugestões):** Falta de cobertura (menos gente do que a venda pede naquela hora), Folga fixa antecipada, Folga de domingo antecipada, Domingos desbalanceados (muita gente folgando ou trabalhando no mesmo domingo), Horário repetido (a mesma pessoa no mesmo horário dias seguidos).

**Cobertura e qualidade:** a nota do dia (IQC, "índice de qualidade de cobertura") compara, hora a hora, a curva de cupons com o número de pessoas presentes. A nota do planejamento vem desses avisos e erros. Dias de feriado/domingo ficam destacados (cores diferentes na linha de datas).

**Turnos:** cada pessoa usa um **código de turno** do dia (semana, sábado ou domingo). Turnos têm dois blocos separados por intervalo. A ordem das pessoas é por horário de entrada, para o rodízio de horários funcionar.

**Rodízio:** os horários giram entre as pessoas por semana (1→2→3→4), em ciclos de 4 semanas (o padrão se repete, com asterisco indicando a variante estendida).

## 4. O que já existe no nosso sistema e o que muda

Já existe (`frontend/react/src/features/simulacao/escala/`, `features/diagnostico/`):
- Quadro de funcionários por loja (`Funcionario`), horário da loja por dia, vendas por hora (`VendaHora`), turnos atuais (`TurnoAtual`) e simulações (`Simulacao`, `SimulacaoTurno`).
- Escala **por semana e por hora** (`EscalaDaSemana`, `GradeDeHoras`, `EscalaPorHora`), regras de cobertura por função (`escala-regras.js`), folgas sugeridas e domingo (`folgas-regras.js`), folga livre, ajuste de jornada e edição de horário em minutos exatos (specs 055, 061, 062, 063).
- Hoje o sistema **estima** e simula (cenários, hora extra, contratar); **não há** uma escala mensal publicada por pessoa.

Muda ou é novo para a Escala Inteligente:
- **Escala mensal por pessoa** (calendário de 28 a 31 dias), com status Agendada / Ativa / Encerrada, e lista de escalas.
- **Folga fixa por pessoa**, **último domingo de folga**, **ausências** e rodízio de turnos por semana.
- **Códigos de turno** reutilizáveis (semana, sábado, domingo).
- **Verificador de regras** (interjornada, domingos, folga antecipada, horário repetido) e **nota de qualidade** por dia, cargo e loja.
- Ajustes **Semanal** e **Pontual**, feriados/dias especiais, banco de horas e impressão.
- Novas tabelas no banco (escala, escala-colaborador, folga fixa, ausência, turno-código, ajuste, feriado) e novos endpoints em `/api/v1/escalas`.
- Novo item de menu ou nova aba dentro de "Escala" (hoje: Diagnóstico e Simulações).

## 4b. Segunda rodada de exploração (24/11/2026)

**Menu da referência:** Página inicial, Minhas Escalas, Relatórios, Configurações (só "Minhas informações"), Dicas, Ajuda, Feedback.

**Relatórios** (ligam o planejado ao executado, usando o ponto):
- **Dashboard** (filial + período): cartões de Qualidade do planejamento (IQE, com posição no ranking, ex.: 202º), Esquecimentos (batidas de ponto esquecidas), % Desvios da execução, Saldo de horas, Absenteísmos e Infrações; gráfico por dia que cruza IQE com desvios; botão "Justifique seus desvios" (clicar no dia e justificar).
- **Acompanhamento diário:** por filial/período/cargos; colunas nº de batidas, desvios, % desvios não justificados, % desvios da execução; exporta Excel, PDF e CSV.
- **Tarefas:** por data e tarefa mostra volume planejado, % de cobertura (filtros ≤25/50/75/100%), planejados, falta e carga de trabalho (Alta/Normal/Baixa).
- **Alocação** (por dia e cargos), **Status filial** (indicador IQE, agregação, periodicidade, incluir filiais inativas), **Status escala**, **Status colaborador**.

**Tarefas na escala:** menu Individual, Coletivo, Gerenciar, Filtrar. "Gerenciar tarefas" tem duas abas: *Atribuir tarefas* (1. escolher colaboradores, 2. atribuir tarefas) e *Gerenciar atribuições* (excluir selecionadas). Há a visão "Por tarefa" na grade. Ou seja, além de cobertura por hora existe cobertura por **atividade** (ex.: caixa, balcão).

**Feriado / Dia especial:** "Novo feriado" em 2 passos.
1. Escolher as datas em um calendário do mês da escala (legenda: feriado planejado, feriado sugerido, dia especial planejado, dia especial sugerido; o sistema **sugere** datas), com a caixa "Loja fechada nesse feriado" e a escolha dos cargos afetados.
2. Configurar o dia: "curva e picos de venda iguais à" outro período (ex.: Domingo), horário de funcionamento (abertura, fechamento), entrada e saída da equipe, carga horária e intervalo. Sem feriados criados aparece um estado vazio com botão "Criar feriado". Há também "Folgas de feriado".

**Banco de horas (B. Horas):** modos Individual e Coletivo; ao ligar, as folgas (F) da grade viram "#" e o clique marca aquela folga como compensação do banco de horas. É um modo de edição, não um formulário.

**Cargos:** seletor com caixas para mostrar vários cargos na mesma grade (o cargo da aba aparece marcado e travado).

**Interjornada:** existe um artigo próprio na ajuda ("O que é interjornada e como solucionar"), em vídeo; a norma é 11 h entre o fim de um turno e o início do outro.

Ainda **não** vistos: texto dos "?" (não aparecem em tooltip acessível), o que o clique faz nos modos Semanal/Pontual, Status escala e Status colaborador, aba Dicas.

## 5. Diferenças que a gente pode explorar (para ser melhor que a referência)

- O nosso sistema já sabe o custo (folha, hora extra, margem perdida): mostrar o **impacto financeiro** de cada ajuste na hora de montar.
- Entrar na Escala Inteligente a partir de um cenário ou da Simulação ("transformar em escala de verdade").
- Sugerir a escala inteira de uma vez e a pessoa só ajusta.
- Mobile-first para o gerente de loja.

## 6. Perguntas de negócio em aberto (no máximo 2 por etapa)

1. A escala nasce vazia ou já sugerida pelo sistema a partir do quadro e das vendas?
2. Quem usa: só o gerente da loja, ou também a regional e o RH? (muda permissões e o que se enxerga)
