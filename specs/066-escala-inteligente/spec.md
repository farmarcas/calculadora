# Feature Specification: Escala Inteligente (montar a escala mensal da loja)

**Feature Branch**: `feat/escala-inteligente`

**Created**: 2026-11-24

**Status**: Draft

**Input**: Novo módulo em que o gerente monta, de fato, a escala do mês de todos os funcionários da loja. Hoje a plataforma faz Diagnóstico e Simulação (estimativas por semana); falta a escala real, por pessoa e por dia, com o sistema avisando o que está errado. Base: análise do sistema de referência em `docs/escala-inteligente/analise-referencia.md` e o protótipo do Claude Design (`docs/escala-inteligente/prompt-claude-design.md`).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Montar a escala do mês e ver o que está errado (Priority: P1)

O gerente cria a escala de um mês para a loja. O sistema traz a equipe cadastrada, sugere a escala inteira (quem trabalha qual turno em cada dia, com folgas) e mostra uma grade: uma linha por pessoa, uma coluna por dia. Em cima da grade aparecem erros e avisos (descanso curto entre turnos, falta de gente em horário de movimento, domingos mal distribuídos) e uma nota de qualidade da loja. O gerente troca um turno ou uma folga clicando na célula e vê a nota e os avisos se atualizarem na hora.

**Why this priority**: É o coração do módulo. Sozinha já entrega valor: a escala sai pronta em minutos e sem passivo trabalhista evidente.

**Independent Test**: Criar a escala de um mês com a equipe de uma loja, aceitar a sugestão, trocar uma folga e conferir que a grade, os avisos e a nota mudam.

**Acceptance Scenarios**:

1. **Given** uma loja com equipe e horário de funcionamento cadastrados, **When** o gerente cria a escala de um mês e escolhe "Gerar escala sugerida", **Then** a grade aparece preenchida para todos os dias do mês, cada pessoa com turno ou folga.
2. **Given** uma escala aberta, **When** o gerente coloca duas pessoas com menos de 11 h entre o fim de um turno e o começo do seguinte, **Then** aparece um erro em vermelho na célula, com a frase "Descanso de X h entre [dia] e [dia]. O mínimo é 11 h.".
3. **Given** uma escala aberta, **When** o gerente muda uma folga, **Then** os cartões de avisos, a nota de cada dia e a nota da loja são recalculados em segundos.
4. **Given** uma escala com dia de pouca cobertura, **When** o gerente olha a linha de notas, **Then** o dia fraco aparece destacado com a porcentagem.

---

### User Story 2 - Definir folgas fixas, domingos e ausências da equipe (Priority: P1)

Antes de gerar, o gerente informa por pessoa o dia fixo de folga na semana (o sistema sugere os dias de menor venda), o último domingo em que a pessoa folgou (para o rodízio de domingos) e as ausências já conhecidas (férias, atestado). O sistema respeita isso ao montar a escala e avisa quando um ajuste manual quebra a regra.

**Why this priority**: Sem isso a escala sugerida não é confiável; é o que o gerente já sabe e o sistema precisa respeitar.

**Independent Test**: Cadastrar férias de uma pessoa de 10 dias e uma folga fixa na quarta; gerar a escala e conferir que ela não trabalha nos 10 dias nem nas quartas.

**Acceptance Scenarios**:

1. **Given** uma pessoa com folga fixa na terça, **When** a escala é gerada, **Then** ela folga todas as terças (exceto em ausência ou feriado planejado).
2. **Given** uma pessoa com férias de 10 a 20 do mês, **When** a escala é gerada, **Then** esses dias aparecem como ausência e a cobertura do dia é calculada com ou sem essa pessoa conforme a chave "Conta na cobertura?".
3. **Given** o rodízio de domingos, **When** a escala é gerada, **Then** ninguém trabalha mais domingos seguidos do que a regra do cargo permite e a quantidade de pessoas por domingo é parecida.

---

### User Story 3 - Ajustar horários por semana ou por dia (Priority: P2)

O gerente muda o turno de uma pessoa **só em um dia** (pontual) ou **em todas as semanas** (semanal), e vê o efeito antes de confirmar ("com essa troca o dia 15 sobe de 64% para 100%"). As células ajustadas ficam em negrito e sublinhadas, e há um botão para desfazer ajustes. Na visão do dia, o gerente vê a curva de vendas por hora contra as pessoas presentes e arrasta o turno de alguém para mudar o horário.

**Why this priority**: Dá controle fino depois da sugestão, mas a escala já funciona sem isso.

**Independent Test**: Trocar o turno de uma pessoa só no dia 15 e conferir que só esse dia muda; repetir como semanal e conferir que todas as semanas mudam.

**Acceptance Scenarios**:

1. **Given** uma escala aberta, **When** o gerente troca o turno de uma pessoa escolhendo "Só neste dia", **Then** só aquele dia muda e a célula fica marcada como ajustada.
2. **Given** a mesma troca escolhendo "Em todas as semanas", **When** o gerente confirma, **Then** o mesmo dia da semana muda em todo o mês.
3. **Given** ajustes feitos, **When** o gerente clica em desfazer, **Then** a escala volta ao estado anterior.

---

### User Story 4 - Feriados, dias especiais e publicação (Priority: P2)

O gerente marca feriados e dias especiais (loja fechada ou com horário diferente, vendendo como um domingo, por exemplo), e o sistema ajusta cobertura e avisos. Ao final, uma tela de conferência mostra erros que impedem publicar, avisos que podem ficar e a nota final; ao publicar, a escala fica como **Agendada** ou **Ativa**, e pode ser impressa em A4 paisagem.

**Why this priority**: Fecha o ciclo (da criação à folha impressa), mas depende das histórias anteriores.

**Independent Test**: Criar um feriado no dia 25 com a loja fechada, conferir que a grade mostra folga para todos nesse dia, publicar e imprimir.

**Acceptance Scenarios**:

1. **Given** um feriado com loja fechada, **When** o gerente confirma, **Then** ninguém é escalado nesse dia e a cobertura do dia não é cobrada.
2. **Given** uma escala com erro vermelho, **When** o gerente tenta publicar, **Then** o sistema mostra o erro e bloqueia a publicação até ser corrigido ou justificado.
3. **Given** uma escala sem erros, **When** o gerente publica, **Then** o status muda e a folha para impressão fica disponível.

---

### User Story 5 - Lista de escalas e acompanhamento (Priority: P3)

Uma lista "Minhas escalas" mostra todas as escalas da loja (Rascunho, Agendada, Ativa, Encerrada) com abrir, duplicar o mês anterior e desagendar. Um painel de acompanhamento compara o planejado com o executado (qualidade do plano, desvios, faltas, saldo de horas), quando houver dados de ponto.

**Why this priority**: Organização e melhoria contínua; o módulo já vale sem isso.

**Independent Test**: Criar duas escalas e conferir que a lista mostra as duas com o status certo e que duplicar o mês anterior traz a equipe e as folgas fixas.

**Acceptance Scenarios**:

1. **Given** uma escala do mês anterior, **When** o gerente escolhe "Duplicar mês anterior", **Then** uma nova escala é criada com a mesma equipe, folgas fixas e turnos-base.
2. **Given** dados de ponto importados, **When** o gerente abre o acompanhamento, **Then** vê a qualidade do planejamento e os desvios por dia.

---

### Edge Cases

- Mês com 28, 29, 30 ou 31 dias; escala que começa no meio da semana.
- Pessoa admitida ou desligada no meio do mês (entra/sai da grade na data certa).
- Loja que abre 24 horas ou fecha em alguns dias da semana.
- Equipe pequena demais para cobrir o horário sem quebrar a regra de descanso: o sistema mostra o aviso em vez de travar.
- Todas as pessoas com a mesma folga fixa: o sistema avisa sobre a falta de cobertura naquele dia.
- Escala já publicada e alguém tenta editar: pede confirmação e registra a alteração.
- Duas pessoas editando a mesma escala ao mesmo tempo.
- Funcionário sem cargo ou sem regime cadastrado: aparece como pendência antes de gerar.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST permitir criar uma escala mensal para uma loja, com nome, mês e data de início, usando a equipe e o horário de funcionamento já cadastrados.
- **FR-002**: O sistema MUST gerar uma escala sugerida para todo o mês (turno ou folga por pessoa e por dia) e também permitir começar em branco.
- **FR-003**: O sistema MUST mostrar a escala em grade mensal (pessoa × dia) com código do turno, folga (F) e ausência, nas visões "Por código" e "Por hora", separada por cargo e com opção de ver vários cargos juntos.
- **FR-004**: O sistema MUST registrar, por pessoa, a folga fixa semanal (com sugestão pelos dias de menor venda), o último domingo de folga e as ausências com período e motivo.
  - *Decisão de 27/11/2026:* o normal é **não ter dia fixo de folga**: a folga gira pela semana (semana 1 na segunda, semana 2 na terça, semana 3 na quarta…), com cada pessoa começando em um dia diferente. O dia fixo é a exceção, escolhida pela pessoa; não há mais folga fixa sugerida pela venda. Loja fechada no domingo já conta o domingo como uma das folgas.
- **FR-005**: O sistema MUST usar códigos de turno reutilizáveis para dia de semana, sábado e domingo, cada um com entrada, intervalo e saída, que o gerente pode ver, editar, criar e excluir.
- **FR-006**: O sistema MUST verificar a escala e mostrar **erro** quando o descanso entre dois turnos for menor que 11 h.
- **FR-007**: O sistema MUST mostrar **avisos** para: falta de cobertura em horário de movimento, folga fixa fora do dia combinado, domingo seguido sem folga, domingos desbalanceados e mesmo horário repetido muitos dias; com contagem por cargo e total da loja, e opção de destacar na grade.
- **FR-008**: O sistema MUST calcular a nota de qualidade por dia, por cargo e da loja, comparando as pessoas presentes com a venda esperada por hora, e atualizá-la a cada alteração.
- **FR-009**: O sistema MUST permitir ajustes **pontuais** (um dia) e **semanais** (todas as semanas), mostrar o efeito antes de confirmar, marcar as células ajustadas e permitir desfazer.
- **FR-010**: O sistema MUST oferecer a visão do dia com a curva de vendas por hora, as pessoas presentes e uma linha do tempo por pessoa em que o turno pode ser movido.
- **FR-011**: O sistema MUST permitir cadastrar feriados e dias especiais (loja fechada ou horário diferente, curva de vendas copiada de outro tipo de dia) e sugerir datas.
- **FR-012**: O sistema MUST ter conferência final: erros que bloqueiam a publicação, avisos que podem ficar, nota final e impressão da escala em A4 paisagem.
- **FR-013**: O sistema MUST ter o ciclo de vida da escala: Rascunho, Agendada, Ativa e Encerrada, e a lista "Minhas escalas" com abrir, duplicar o mês anterior, desagendar, busca e exportação.
- **FR-014**: *(Removido em 24/11/2026 a pedido da Thami: o painel de impacto financeiro não entra na Escala Inteligente.)*
- **FR-015**: O sistema MUST respeitar o acesso por loja que já existe: cada pessoa só vê e edita as escalas das lojas a que tem acesso.
- **FR-016**: O sistema MUST registrar quem alterou a escala e quando (histórico), especialmente depois de publicada.
- **FR-017**: A tela MUST funcionar no computador e no celular; no celular, a grade vira lista por pessoa.
- **FR-021**: O sistema MUST tratar como **erro** (não como aviso) qualquer hora de funcionamento sem farmacêutico (titular ou substituto) escalado, contando intervalo, folga, férias e descanso entre turnos do farmacêutico como horas descobertas (Lei 13.021/2014, art. 6º, I; RDC ANVISA 44/2009, art. 3º), e MUST mostrar o horário de cada farmacêutico na escala impressa.
- **FR-022**: O sistema MUST ler jornada semanal, dias de repouso, regra de domingo e intervalos de **parâmetros com data de vigência**, e não de valores fixos, porque a EC 141/2026 muda a regra em 16/12/2026 (42 h e 2 repousos) e em 16/12/2027 (40 h); um mês que cruza uma data de mudança aplica cada regra no seu período.
- **FR-023**: O sistema MUST validar intervalo dentro da jornada (turno acima de 6 h com intervalo mínimo; turno de 4 a 6 h com 15 minutos), permitindo valor menor só quando houver parâmetro de convenção coletiva.
- **FR-024** *(10/12/2026)*: O cadastro do funcionário MUST ter o campo **sexo** (Feminino, Masculino ou não informado), editável e visível só pelo dono do grupo e pelo operador, aceito na planilha de importação e nunca enviado a ferramentas de medição. O sistema MUST, para quem é do sexo feminino, mostrar **alerta** (nível "aviso" por padrão; o nível e o limite ficam em parâmetro com vigência, `domingoFeminino`) quando a pessoa trabalha dois domingos seguidos, pelo revezamento quinzenal do art. 386 da CLT, e o gerador MUST alternar os domingos dessas pessoas (1x1). Domingos desbalanceados comparam mulheres com mulheres. O sexo não sai na resposta da API da escala. *Texto legal a confirmar com o jurídico, junto com a convenção coletiva.*
- **FR-018**: O sistema MUST permitir atribuir tarefas (atividades como caixa e balcão) a pessoas e ver a cobertura por tarefa. *(fase posterior; fora do MVP)*
- **FR-019**: O sistema MUST permitir marcar folgas como compensação de banco de horas. *(fase posterior; fora do MVP)*
- **FR-020**: O sistema MUST mostrar o acompanhamento planejado × executado quando houver ponto importado. *(fase posterior; fora do MVP)*

### Key Entities *(include if feature involves data)*

- **Escala**: o plano de um mês para uma loja (nome, mês, início, fim, status, quem criou, última alteração).
- **Pessoa na escala**: um funcionário dentro de uma escala, com cargo, regime, posição por horário de entrada, folga fixa e último domingo de folga.
- **Dia da pessoa**: o que a pessoa faz em um dia (turno, folga, ausência ou banco de horas) e se foi ajustado.
- **Código de turno**: um modelo de horário (entrada, intervalo, saída) para semana, sábado ou domingo.
- **Ausência**: período e motivo, com a indicação de contar ou não na cobertura.
- **Feriado / dia especial**: data, se a loja fecha, horário e curva de vendas de referência.
- **Ajuste**: mudança pontual ou semanal feita sobre a sugestão, com autor e data.
- **Regra do cargo**: limites que valem para o cargo (carga horária, intervalo, regra de domingo, mínimo de pessoas).
- **Resultado da verificação**: erros, avisos e notas calculados para a escala.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um gerente monta e publica a escala de um mês de uma loja com até 20 pessoas em menos de 15 minutos, partindo da sugestão do sistema.
- **SC-002**: Depois de qualquer alteração em uma célula, grade, avisos e notas se atualizam em até 2 segundos para uma loja de 20 pessoas.
- **SC-003**: Nenhuma escala publicada contém descanso menor que 11 h entre turnos sem justificativa registrada.
- **SC-004**: Pelo menos 90% das escalas sugeridas saem com nota de qualidade da loja igual ou acima de 85% sem nenhum ajuste manual (medido nas lojas de teste).
- **SC-005**: Em teste com gerentes, 8 de 10 concluem "criar, ajustar uma folga e publicar" sem ajuda.
- **SC-006**: A escala impressa mostra todos os dias e pessoas legíveis em uma única folha A4 paisagem para lojas de até 15 pessoas.

## Decisões do protótipo (24/11/2026)

Fonte: `docs/escala-inteligente/prototipo/` (telas 1 a 4 e celular, extraídas do Claude Design) e o prompt `prompt-claude-code-escala-inteligente.md`. O protótipo manda no visual e no comportamento das telas 1 a 4; o plano segue o design system Alquimia.

- **Cargos unificados:** Atendente (inclui balconista), Farmacêutico e Líder. Nome final do cargo a confirmar com a Thami.
- **Sem impacto financeiro** (ver FR-014).
- **Total de folgas** por pessoa no fim da linha da grade; âmbar quando alguém tem 2 ou mais folgas a menos que o colega com mais folgas.
- **Corrigir em um clique** o descanso curto: escolhe o turno de melhor nota que respeita as 11 h.
- **Tabelas de horários** (semana, sábado, domingo) editáveis de verdade; não se exclui turno em uso.
- **Desfazer** e histórico de ajustes; rascunho salvo automaticamente.
- **Visão do dia:** blocos arrastáveis em passos de 10 minutos, também por teclado e botões −10/+10.
- **Regras e notas** (necessidade por cargo, limite de 70%, penalidades) ficam em configuração, para a operação calibrar.
- **Fora desta entrega:** feriados, tarefas (cadastro), banco de horas, acompanhamento e conferir e publicar (só pontos de extensão e botões com aviso).
- **Ainda do protótipo, mas contrariado pela pesquisa legal:** o protótipo trata falta de farmacêutico como nota (não erro) e todos como 5x2. A spec manda: FR-021 (erro) e FR-022 (regras por vigência). Valem os requisitos da spec.
- **Perguntas em aberto:** regras próprias de 6x1 e 12x36; calibração da cobertura; prévia impressa estilo folha dos gerentes.

## Assumptions

- **Quem usa**: gerente da loja, e quem já acessa a loja pelos perfis existentes (regional, operador); não se criam perfis novos. *Decision: reaproveitar o acesso por loja atual. Why: evita um sistema de permissões paralelo.*
- **A escala nasce sugerida** pelo sistema a partir da equipe, do horário e das vendas, com a opção de começar em branco. *Decision: sugerir por padrão. Why: o gerente pouco técnico ganha tempo e ainda pode ajustar tudo.*
- **MVP** são as histórias 1 e 2 (montar, verificar e definir folgas/domingos/ausências); as 3 e 4 vêm em seguida e a 5 por último. Tarefas, banco de horas e acompanhamento (FR-018 a FR-020) ficam para depois. *Why: Constituição VII, começar pequeno.*
- **Convivência com o sistema atual**: Diagnóstico e Simulação continuam como estão; a Escala Inteligente é uma nova área dentro de "Escala", e ao final pode partir de um cenário da Simulação (história futura). Os dados de equipe, horário e vendas por hora são os que já existem.
- **Regras do cargo** (carga diária, intervalo, regra de domingo, tipo 6x1/5x2) vêm de parâmetros já cadastrados na plataforma; a tela mostra e não permite editá-las, como na referência. Valores jurídicos (11 h de descanso, rodízio de domingo) são de referência e o jurídico da Farmarcas confirma os detalhes. Base e grau de confiança de cada regra em `docs/escala-inteligente/pesquisa-legal.md` (CLT, Lei 13.021/2014 e EC 141/2026). A referência ainda usa 6x1 e 44 h; aqui isso não é fixo (FR-022).
- **Fora de escopo agora**: ponto eletrônico em tempo real, folha de pagamento, escalas de várias lojas ao mesmo tempo (rede), troca de turnos entre funcionários pelo aplicativo e regras de convenção coletiva por sindicato.
- **Mês de trabalho**: a escala cobre um mês-calendário, podendo começar em qualquer dia.
- **Dependência**: precisa dos cadastros atuais de funcionários (cargo e regime preenchidos) e do horário da loja; funcionário sem esses dados aparece como pendência.
