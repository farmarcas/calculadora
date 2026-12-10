# Prompt para o Claude Design — Escala Inteligente

Cole o texto abaixo (entre as linhas) no Claude Design. Ele não precisa de nenhum outro arquivo.

---

Crie um protótipo clicável, em português do Brasil, do módulo **Escala Inteligente** de uma plataforma web para gerentes de farmácia (rede Farmarcas). Hoje a plataforma tem um Diagnóstico e um Simulador de cenários; a Escala Inteligente é a parte nova em que o gerente **monta de verdade a escala mensal de todos os funcionários da loja**, com o sistema avisando o que está errado e sugerindo o que melhorar. Pense em uma "planilha de escala" que se corrige sozinha.

## Quem usa
Gerente de farmácia, muitas vezes sem formação técnica, no computador da loja e também no celular. Precisa montar o mês em minutos e ter certeza de que não está criando passivo trabalhista. Fale simples: "folga", "domingo", "descanso entre turnos", nunca jargão.

## Visual
Estilo limpo de sistema de gestão, claro, com muito respiro. Fonte Inter. Azul de ação `#006FF7` (hover `#074AC6`), textos em `#172B4D`, apoio `#5E6C84`, fundos `#FAFBFC` e `#F0F3F6`, bordas `#E5E8EB`. Erro em vermelho, aviso em âmbar, tudo certo em verde (sempre com ícone e texto, nunca só cor). Cantos arredondados de 8 px, sombras suaves. Tudo precisa funcionar em tela de 1440 px e em 390 px (celular).

## Telas a prototipar (todas navegáveis)

### 1. Minhas escalas (lista)
Tabela com: nome da escala, loja, início, fim, status (chips **Rascunho**, **Agendada**, **Ativa**, **Encerrada**), última alteração, e ações *Abrir*, *Duplicar mês anterior* e *Desagendar*. Botão grande **Criar escala do mês**. Busca e exportar Excel/CSV. Mostre 5 exemplos de linhas.

### 2. Criar escala (assistente em 4 passos, tela cheia, com barra de progresso)
1. **Mês e nome** (ex.: "Dezembro 2026"), data de início.
2. **Equipe**: lista dos funcionários da loja já carregada, com cargo e regime (5x2 40h, 5x2 42h, 6x1, 12x36). Marcar quem entra, remover, e arrastar para **ordenar por horário de entrada** (o primeiro a chegar fica no topo). Mostrar um texto de ajuda curto explicando por que a ordem importa.
3. **Folgas**: para cada pessoa, o **dia fixo de folga** (seletor de segunda a sexta) com uma coluna "Sugerido" calculada pela venda de cada dia da semana (mostrar ao lado um mini-gráfico de barras "Venda por dia da semana" e as folgas indo para os dias mais fracos), e o **último domingo de folga** (seletor de data) com a chave "Equilibrar domingos? Sim/Não" e uma linha "Quantos trabalham em cada domingo".
4. **Ausências**: por pessoa, botão + para adicionar férias/atestado/outro com período e motivo, e uma chave "Conta na cobertura? Sim/Não".
Ao final, o botão **Gerar escala sugerida** (o sistema monta tudo) e a opção **Começar em branco**.

### 3. Escala do mês (tela principal, a mais importante)
- Topo: nome do mês, chip de status, botões *Publicar*, *Imprimir*, *Ajuda*.
- Abas por **cargo** (Atendente 4, Balconista 3, Farmacêutico 2, Líder 3) com a contagem de pessoas. A aba ativa em azul.
- **Faixa de qualidade**: nota da loja (ex.: 91%) e do cargo (ex.: 93%), e cartões pequenos com contagem e botão "olho" para destacar na grade:
  - Erro (vermelho): **Descanso entre turnos menor que 11 h**.
  - Avisos (âmbar): **Falta de gente em horário de movimento**, **Folga fixa fora do dia combinado**, **Domingo seguido sem folga**, **Domingos desbalanceados**, **Mesmo horário repetido vários dias**.
  Ao clicar em um cartão, a grade destaca só as células envolvidas.
- **Grade mensal**: uma linha por pessoa, uma coluna por dia (1 a 31), com letra do dia da semana e número. Domingos e feriados com fundo diferente. Cada célula mostra o **código do turno** (1, 2, 3, 4; S1… no sábado; D1… no domingo) ou **F** (folga, azul) ou **Aus** (ausência, cinza listrado). Alternador **Por código / Por hora** (em "Por hora" a célula mostra 06:50, 10:00…). Células com erro em vermelho, aviso em âmbar. Nas últimas linhas: **Trabalhando** (quantas pessoas por dia) e **Folgas/ausências**. Em cima de cada dia, uma mini-nota de qualidade (%), com dias fracos em destaque (ex.: 37%, 64%).
- Clicar em uma célula abre um painel lateral: trocar o turno ou virar folga, com escolha **Só neste dia (pontual)** ou **Em todas as semanas (semanal)**, e uma prévia do efeito ("com essa troca o dia 15 sobe de 64% para 100%"). Células ajustadas ficam em **negrito e sublinhadas**. Botão desfazer.
- Abaixo, três pequenas tabelas **Horários de semana / sábado / domingo** com os códigos de turno (entrada, saída para almoço, volta, saída), com editar, excluir e adicionar.
- Seletor **Cargos** com caixas para mostrar vários cargos na mesma grade.
- Barra de ações: *Editar equipe*, *Tarefas*, *Semanal*, *Pontual*, *Feriados e dias especiais*, *Banco de horas*, *Limpar ajustes*.
- **Novidade em relação a outros sistemas**: um pequeno painel "Impacto financeiro" fixo na lateral, com custo de folha do mês, horas extras previstas e vendas em risco por falta de cobertura, que se atualiza a cada ajuste.
- No celular: a grade vira uma lista por pessoa com rolagem horizontal dos dias e o painel de qualidade vira um resumo no topo.

### 4. Visão do dia
Escolher a data com setas. Gráfico com a **curva de vendas por hora** (linha), as **pessoas presentes** (barras cinza) e a nota do dia (ex.: IQC 100%). Abaixo, uma **linha do tempo por pessoa** com blocos azuis para os dois turnos e um bloco claro para o intervalo, arrastáveis para mudar o horário (mostrar o gesto com uma dica). Botão *Comparar com o original*.

### 5. Feriados e dias especiais
Lista de feriados da escala (estado vazio: "Nenhum feriado criado nesta escala" + botão **Criar feriado**). O formulário tem 2 passos:
1. **Escolha as datas** em um calendário do mês, com legenda (feriado planejado, feriado sugerido pelo sistema, dia especial planejado, dia especial sugerido), caixa "Loja fechada nesse feriado" e seleção dos cargos afetados.
2. **Configure o dia**: "Vende como um…" (copiar a curva de vendas de um domingo, sábado ou dia comum), abertura e fechamento da loja, entrada e saída da equipe, carga horária e intervalo.
Inclua também "Folgas de feriado" (quem folga em cada feriado, com rodízio justo entre o time).

### 6. Tarefas e banco de horas
- **Tarefas**: atribuir atividades (caixa, balcão, estoque…) a várias pessoas de uma vez em 2 passos (1. escolher pessoas, 2. escolher tarefas) e uma aba para ver e excluir atribuições. A grade ganha a visão **Por tarefa**, mostrando cobertura de cada atividade.
- **Banco de horas**: botão que liga um modo em que clicar em uma folga (F) a marca como compensação de banco de horas (ícone #), individual ou para o time todo.

### 7. Acompanhamento (planejado × executado)
Painel com 6 cartões: **Qualidade do planejamento** (com posição entre as lojas), **Batidas esquecidas**, **% de desvios da execução**, **Saldo de horas**, **Faltas (absenteísmo)** e **Infrações**. Abaixo, gráfico por dia (pontos verdes/âmbar) cruzando qualidade do plano com desvios; clicar em um dia abre "Justifique seus desvios". Filtros de loja e período.

### 8. Conferir e publicar
Resumo com: erros que impedem publicar (vermelho), avisos que podem ficar (âmbar), nota final, e um botão **Publicar e imprimir**. Mostrar uma pré-visualização da folha impressa em A4 paisagem.

## Comportamentos para o protótipo mostrar
- Ao arrastar um turno para ficar a menos de 11 h do anterior, aparece o erro vermelho com a frase "Descanso de 9 h entre quarta e quinta. O mínimo é 11 h." e uma sugestão de correção em um clique.
- Ao mudar uma folga, os cartões de qualidade e o impacto financeiro se atualizam.
- Estados vazios (primeira vez), carregando e erro, com texto amigável.
- Acessibilidade: contraste AA, foco visível, tudo operável por teclado, ícone junto a toda cor de estado.

## Dados de exemplo (use estes)
Loja 9139 Farmácia. Funcionários: ###20900 Ana Souza (Atendente, 5x2 40h), ###20901 Bruno Lima (Atendente), ###20902 Carla Dias (Atendente), ###20903 Diego Rocha (Atendente), Fernanda Alves (Farmacêutica), Marcos Reis (Líder). Loja abre 07:00 e fecha 23:00 de segunda a sábado e fecha 22:00 no domingo. Turnos de semana: 1 = 06:50–12:40 e 13:40–15:10; 2 = 10:00–14:10 e 15:10–18:20; 3 = 14:40–17:20 e 18:20–23:00. Mês de julho com 28 dias mostrados, domingo 11 e dia 15 com notas baixas.

Entregue as telas 1, 2, 3 e 4 primeiro, com a 3 em versão desktop e mobile.

---
