# Feature Specification: Regime 12x36 por colaborador

**Feature Branch**: `feat/regime-12x36`

**Created**: 2026-12-03

**Status**: Draft

**Input**: A pessoa tem um cenário de colaboradores que trabalham em 12x36 (12 horas de trabalho e 36 de descanso) e quer poder simular isso. Hoje o sistema mede toda a equipe pelas regras de 44h, 42h e 40h (no máximo 8h por dia, 5 ou 6 dias por semana, teto semanal e 11h de descanso entre turnos) e, por isso, trataria um turno de 12 horas como erro. Escolhido o caminho "regime por colaborador": cada pessoa da equipe passa a ter um regime (padrão da regra ou 12x36); quem é 12x36 é conferido pelas regras do 12x36, e o resto da equipe segue a regra da simulação (44h, 42h ou 40h). A mistura numa mesma loja é o caso principal.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Marcar quem trabalha em 12x36 e vê-lo na escala sem erro falso (Priority: P1)

Na equipe da loja, a pessoa marca o **regime** de cada colaborador: "Padrão" (segue a regra da simulação) ou "12x36". Quem é 12x36 aparece na escala hora a hora com turnos de 12 horas, em dias alternados, e **não recebe os erros** que a regra de 42h ou 40h daria (mais de 8h por dia, mais de 5 dias, descanso de 11h). Quem continua no padrão é conferido como hoje.

**Why this priority**: É o pedido inteiro. Sem isso, qualquer simulação com 12x36 mostra erros falsos e não dá para decidir nada.

**Independent Test**: Numa loja com 2 farmacêuticos, marcar os dois como 12x36 com turnos de 12 horas em dias alternados e abrir a simulação: a escala mostra os dois sem erro de jornada; as demais pessoas continuam com as conferências de sempre.

**Acceptance Scenarios**:

1. **Given** uma pessoa marcada como 12x36 com turno de 07h às 19h (12 horas) em segunda, quarta, sexta e domingo, **When** a simulação é aberta em qualquer regra (44h, 42h ou 40h), **Then** o turno aparece inteiro na escala hora a hora e nenhum aviso de "acima de 8h por dia", "mais de 5 dias" ou "acima do teto semanal" aparece para ela.
2. **Given** a mesma loja, **When** outra pessoa no regime padrão tem turno de 9 horas, **Then** ela continua sendo avisada pela regra da simulação.
3. **Given** uma pessoa 12x36 com turnos em dois dias seguidos (por exemplo, segunda e terça), **When** a escala é conferida, **Then** aparece um aviso "o 12x36 pede 36 horas de descanso entre os turnos".
4. **Given** uma pessoa 12x36 com turno de mais de 12 horas, **When** a escala é conferida, **Then** aparece um aviso de que o turno passa de 12 horas.
5. **Given** a importação da equipe com a coluna de regime preenchida com "12x36", **When** a equipe é importada, **Then** a pessoa já entra marcada como 12x36; valores como "6x1" ou vazio entram como padrão.
6. **Given** a pessoa marcada como 12x36, **When** a marca é tirada, **Then** ela volta ao padrão e é conferida pela regra da simulação.

---

### User Story 2 - A cobertura e a capacidade contam o 12x36 do jeito certo (Priority: P2)

Quem é 12x36 cobre a loja **um dia sim e outro não**. A cobertura por hora e a capacidade de horas por semana passam a considerar isso: a capacidade de uma pessoa em 12x36 é a **média de 42 horas por semana** (3,5 turnos de 12 horas), e a cobertura é conferida nas **duas semanas do ciclo** (a semana com 4 turnos e a com 3), mostrando a pior. Assim uma loja que depende de um farmacêutico em 12x36 sozinho aparece **sem cobertura nos dias de folga dele**, e uma **dupla** em 12x36 aparece cobrindo todos os dias.

**Why this priority**: Sem isso a escala não esconde erros falsos, mas a cobertura e o número de horas ficariam errados e levariam a decisões erradas.

**Independent Test**: Um farmacêutico sozinho em 12x36 aparece com falta de cobertura nos dias em que não trabalha. Dois farmacêuticos em 12x36 em dias opostos aparecem cobrindo os 7 dias.

**Acceptance Scenarios**:

1. **Given** um único farmacêutico em 12x36, **When** o diagnóstico é calculado, **Then** os dias de folga dele aparecem como horas sem cobertura de farmacêutico.
2. **Given** dois farmacêuticos em 12x36 com dias opostos, **When** o diagnóstico é calculado, **Then** a loja aparece coberta nos 7 dias, nas 12 horas do turno de cada um.
3. **Given** uma pessoa em 12x36, **When** a capacidade semanal é somada, **Then** ela conta 42 horas por semana na média (e não as 44, 42 ou 40 da regra).
4. **Given** um ciclo de duas semanas, **When** a cobertura é mostrada, **Then** a escala indica a semana (A ou B) e o resumo destaca a pior das duas.

---

### User Story 3 - O custo do 12x36 entra na folha (Priority: P2)

A pessoa em 12x36 entra no **custo da folha** e no peso da folha no faturamento com o **salário mensal dela, igual ao de hoje**: o 12x36 muda a escala, não o salário. As horas além da oitava do turno de 12 horas **não geram hora extra** no regime 12x36, e a simulação não soma hora extra por causa delas.

**Why this priority**: Quem decide precisa ver o custo real do cenário; mas sem essa parte a escala já ajuda a planejar.

**Independent Test**: Trocar uma pessoa do padrão para 12x36 não muda a folha mensal nem soma hora extra; a folha só muda se a quantidade de pessoas mudar.

**Acceptance Scenarios**:

1. **Given** uma simulação em que uma pessoa passa do padrão para 12x36, **When** o resultado é calculado, **Then** a folha mensal e o peso da folha no faturamento não mudam por causa disso.
2. **Given** uma pessoa em 12x36 com turno de 12 horas, **When** a hora extra é calculada, **Then** nenhuma hora extra é somada pelas horas além da oitava.
3. **Given** o dono do grupo, **When** vê o resultado, **Then** vê R$ e %; gestor e consulta veem só "Aumenta/Igual/Diminui", como já é hoje.

---

### Edge Cases

- **Pessoa 12x36 sem turno cadastrado**: aparece na lista como hoje, sem erro de regime; só passa a contar quando tiver turno.
- **Turno de 12 horas numa loja que abre menos de 12 horas naquele dia**: aparece o aviso de turno fora do horário da loja que já existe.
- **Loja 24 horas**: os turnos de 12 horas em duplas fecham o dia inteiro (07h–19h e 19h–07h); a virada da meia-noite é conferida normalmente.
- **Semana com 4 e semana com 3 turnos**: a capacidade usa a média de 42 horas; a escala mostra cada semana como ela é.
- **Mistura na mesma função**: uma função com pessoas em 12x36 e no padrão soma a cobertura de todas, cada uma pela sua regra.
- **Troca de regra da simulação (44h, 42h, 40h)**: quem é 12x36 não é reajustado pela troca; o resto da equipe é, como hoje.
- **Quem é desligado na simulação** sai do cálculo igual hoje, em qualquer regime.
- **Regime com texto diferente de "12x36" ou "6x1" na importação** (por exemplo "CLT"): entra como padrão, sem erro.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Cada colaborador da equipe MUST ter um regime de trabalho com dois valores: **Padrão** (segue a regra da simulação) e **12x36**.
- **FR-002**: A pessoa MUST poder marcar e desmarcar o regime 12x36 de um colaborador na equipe da loja; a mudança vale para as simulações novas e para as já abertas em rascunho.
- **FR-003**: A importação da equipe MUST entender "12x36" na coluna de regime que já existe; "6x1", vazio ou qualquer outro valor entram como Padrão.
- **FR-004**: Quem é 12x36 MUST ser conferido pelas **regras do 12x36**, não pelas de 44h, 42h ou 40h: turno de **até 12 horas**, **36 horas de descanso** entre turnos (nunca dois dias seguidos) e no máximo **4 dias por semana**.
- **FR-005**: Quem é 12x36 MUST NOT receber os avisos de jornada da regra da simulação (horas por dia, dias de trabalho, teto semanal e 11 horas de descanso).
- **FR-006**: Quem é Padrão MUST continuar sendo conferido pela regra da simulação, sem nenhuma mudança.
- **FR-007**: A escala hora a hora MUST mostrar o turno de 12 horas inteiro e identificar o regime da pessoa (por exemplo, "12x36" ao lado da função).
- **FR-008**: A **capacidade semanal** de uma pessoa 12x36 MUST ser a média de **42 horas** por semana (3,5 turnos de 12 horas), em vez das horas da regra da simulação.
- **FR-009**: A **cobertura por hora** MUST ser conferida nas **duas semanas do ciclo** (a de 4 turnos e a de 3), e o diagnóstico MUST destacar a pior semana quando houver falta de cobertura.
- **FR-010**: O **custo da folha** MUST contar a pessoa 12x36 com o **salário mensal informado**, sem acréscimo; as horas além da oitava de um turno de 12 horas MUST NOT gerar hora extra.
- **FR-011**: A simulação MUST NOT reajustar os turnos de quem é 12x36 ao trocar a regra (44h, 42h, 40h).
- **FR-012**: As regras do 12x36 (12 horas por turno, 36 horas de descanso, 4 dias, 42 horas de média) MUST ficar **num único lugar do sistema**, e não espalhadas pelas telas e contas, para poderem mudar de uma vez quando a validação jurídica pedir. Editá-las por uma tela de parâmetros fica para depois.
- **FR-013**: A permissão MUST ser a de hoje, checada no servidor: quem pode editar a equipe marca o regime; o dono do grupo vê R$ e %; gestor e consulta veem só "Aumenta/Igual/Diminui".

### Key Entities

- **Colaborador**: pessoa da equipe da loja. Ganha o **regime** (Padrão ou 12x36). Mantém função, carga, salário e turnos como hoje.
- **Regras do 12x36**: parâmetros do regime (horas por turno, descanso entre turnos, dias por semana, média semanal), guardados num único lugar do sistema.
- **Ciclo de duas semanas**: a alternância "4 turnos, depois 3" que o 12x36 produz; usada para conferir a cobertura.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Uma loja com 2 farmacêuticos em 12x36 abre na simulação **sem nenhum erro de jornada** para eles, em qualquer das regras (44h, 42h, 40h).
- **SC-002**: Em 100% dos casos de teste com um 12x36 sozinho, os dias de folga dele aparecem como **falta de cobertura**; com uma dupla em dias opostos, aparecem **cobertos nos 7 dias**.
- **SC-003**: A **folha mensal não muda** quando uma pessoa passa do padrão para 12x36 (mesmo salário), e nenhuma hora extra é somada pelo turno de 12 horas.
- **SC-004**: Toda a equipe no regime Padrão dá **exatamente os mesmos números de hoje** (nenhuma diferença nos testes que já existem).
- **SC-005**: A pessoa marca o regime de um colaborador em **menos de 30 segundos** e vê o efeito na escala na mesma tela.

## Assumptions

- **Escopo da primeira entrega**: é só a mistura por colaborador, marcada na equipe (e na importação). **Fica de fora**: o botão "Converter em 12x36" dentro da simulação, a opção de **contratar já em 12x36** nos Cenários e a quarta regra "loja inteira em 12x36".
- **O 12x36 é um regime à parte**: ele é conferido pelas regras dele e **não é comparado** com o teto das regras de 42h e 40h do fim da escala 6x1. *Decisão provisória:* os números do regime (12 horas, 36 de descanso, 4 dias, 42 de média) ficam em parâmetros e **dependem de validação jurídica**, como as demais regras do sistema ainda dependem. Se o jurídico disser que o 12x36 também conta no teto, muda-se esse lugar único, não as telas.
- **Turno de 12 horas**: o turno é de **até 12 horas no total**, com o intervalo que a pessoa cadastrar (como hoje). Se o intervalo é de 1 hora, são 11 horas líquidas. O sistema avisa só quando o turno inteiro passa de 12 horas.
- **Custo**: o salário mensal já cobre o regime; **não há hora extra** pelas horas além da oitava. Os acréscimos de **feriado** e **adicional noturno** ficam **fora do cálculo** nesta entrega.
- **Capacidade**: 3,5 turnos de 12 horas = **42 horas por semana na média**.
- **Dados existentes**: o campo de regime já existe no cadastro da equipe e na importação (hoje com "6x1" em 323 pessoas e sem uso). Ele passa a valer; quem já tem "6x1" ou vazio continua no padrão, sem mudança de comportamento.
- **Decision (técnica)**: o regime fica no cadastro do colaborador e as regras do 12x36 ficam num único módulo, e não na tabela de parâmetros das regras de 44h, 42h e 40h. *Why:* acrescentar uma quarta "fase" àquela tabela mexeria em todas as telas e contas das fases; um módulo só entrega o mesmo resultado com muito menos risco, e uma tela para editá-las pode vir depois.
- **Quem usa**: quem já edita equipe e simulações; nenhuma permissão nova.
