# Feature Specification: Turnos separados para dias úteis e fim de semana

**Feature Branch**: `fix/turnos-dias-uteis-fim-de-semana-independentes`

**Created**: 2026-12-07

**Status**: Draft

**Input**: User description: "Em Cadastro da loja > Custos e turnos, a configuração de turnos para dias úteis e para sábado e domingo não é separada: o que se edita nos dias úteis aparece também no sábado e vice-versa. Os dois grupos precisam ser independentes. As lojas já cadastradas devem continuar com os mesmos turnos nos dois grupos, sem perda."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Editar os turnos de um grupo sem mexer no outro (Priority: P1)

Hoje a loja tem uma única lista de turnos, usada na semana inteira. O seletor "dias úteis / sábado e domingo" só troca o gráfico de faturamento. A pessoa quer montar turnos diferentes para segunda a sexta e para sábado e domingo, e que cada grupo guarde só o que foi feito nele.

**Why this priority**: É o problema relatado. Sem isso, não dá para representar uma loja que trabalha com turnos diferentes no fim de semana.

**Independent Test**: Na tela de Custos e turnos, escolher "Dias úteis", mudar o horário de um turno e salvar. Trocar para "Sábado e domingo" e ver que os turnos estão como antes. Mudar o sábado e domingo e voltar para "Dias úteis": nada mudou lá.

**Acceptance Scenarios**:

1. **Given** uma loja com os mesmos turnos nos dois grupos, **When** a pessoa edita o fim de um turno dos dias úteis, **Then** os turnos de sábado e domingo continuam exatamente como estavam.
2. **Given** a mesma loja, **When** a pessoa adiciona, remove ou muda mínimos de pessoas nos turnos de sábado e domingo, **Then** os turnos dos dias úteis não mudam.
3. **Given** turnos diferentes em cada grupo, **When** a pessoa salva e abre a loja de novo, **Then** cada grupo mostra os seus próprios turnos.

---

### User Story 2 - A escala e as simulações usam o grupo certo (Priority: P1)

Os turnos servem de exigência de pessoas por horário. Cada dia da semana deve ser cobrado pelos turnos do seu grupo: segunda a sexta pelos dias úteis, sábado e domingo pelo outro grupo.

**Why this priority**: Sem isso, a separação seria só na tela e os números da escala, da cobertura e das simulações continuariam iguais nos dois grupos.

**Independent Test**: Com turnos diferentes em cada grupo, a escala e o aviso de "Sem turno entre…" refletem o grupo de cada dia.

**Acceptance Scenarios**:

1. **Given** dias úteis com turno 08:00–20:00 e fim de semana com turno 08:00–14:00 numa loja que abre até as 20:00 no sábado, **When** a pessoa vê os avisos de cobertura, **Then** o aviso de horas sem turno aparece só para sábado e domingo.
2. **Given** a mesma loja, **When** a escala é calculada, **Then** a exigência de pessoas no sábado segue os turnos do fim de semana.

---

### User Story 3 - Lojas já cadastradas não perdem nada (Priority: P1)

As lojas atuais têm uma lista só. Depois da mudança, cada uma deve abrir com essa mesma lista nos dois grupos, sem perda e sem a pessoa precisar refazer nada.

**Why this priority**: Há lojas em uso; perder turnos já configurados estragaria escalas e simulações.

**Independent Test**: Comparar os turnos de uma loja antes e depois da mudança: dias úteis e fim de semana mostram exatamente os turnos de antes, e os resultados da escala da loja continuam iguais.

**Acceptance Scenarios**:

1. **Given** uma loja com turnos já gravados, **When** a nova versão entra no ar, **Then** os dois grupos mostram os mesmos turnos de antes.
2. **Given** a mesma loja sem nenhuma edição, **When** a escala é calculada, **Then** o resultado é igual ao de antes da mudança.
3. **Given** uma loja no modo "Mínimo único do dia", **When** a nova versão entra no ar, **Then** ela continua nesse modo, e os turnos guardados continuam disponíveis nos dois grupos.

---

### Edge Cases

- Loja fechada no sábado ou no domingo: o grupo fim de semana ainda pode ser configurado, e só vale nos dias em que a loja abre.
- Loja que só abre em dias úteis: o grupo fim de semana não gera aviso nem erro.
- Erros (nome repetido, início igual ao fim, farmacêutico menor que 1, mais de 6 turnos) valem para cada grupo e aparecem no grupo onde estão, sem bloquear a leitura do outro.
- Loja sem base comercial (sem gráfico): a separação funciona do mesmo jeito, só pela tabela.
- "Sugerir turnos pelo movimento" e "+ Adicionar turno" agem só no grupo que está aberto.
- Rascunho já salvo no navegador antes da mudança: abre com a mesma lista nos dois grupos.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A loja MUST ter duas listas de turnos independentes: "Dias úteis" (segunda a sexta) e "Sábado e domingo".
- **FR-002**: Editar, adicionar, remover ou aplicar sugestão num grupo MUST NOT alterar o outro.
- **FR-003**: A tela de Custos e turnos MUST mostrar claramente qual grupo está sendo editado, e a tabela de turnos e o gráfico MUST mostrar os turnos desse grupo.
- **FR-004**: Cada grupo MUST seguir as mesmas regras de hoje (máximo de 6 turnos, nome único, início diferente do fim, farmacêutico mínimo 1) e mostrar o erro no grupo onde ele está.
- **FR-005**: O aviso de horas de funcionamento sem turno MUST considerar, para cada dia, os turnos do grupo desse dia.
- **FR-006**: A escala, a cobertura e as simulações MUST usar, em cada dia, os turnos do grupo desse dia.
- **FR-007**: As lojas já cadastradas MUST abrir com os turnos atuais copiados nos dois grupos, sem perda de dado e sem mudar o resultado dos cálculos.
- **FR-008**: O modo escolhido ("Por turnos" ou "Mínimo único do dia") MUST continuar sendo da loja toda, e trocar de modo não pode apagar os turnos de nenhum grupo.
- **FR-009**: Salvar e reabrir a loja MUST manter os dois grupos como foram gravados.

### Key Entities *(include if feature involves data)*

- **Turnos da loja**: o conjunto de turnos de uma loja, agora dividido em dois grupos: dias úteis e sábado e domingo. Cada grupo é uma lista de turnos (nome, início, fim e pessoas mínimas por cargo).
- **Grupo de dias**: "Dias úteis" = segunda a sexta; "Sábado e domingo" = os dois dias juntos, como o seletor do gráfico já separa hoje.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em 100% das edições feitas num grupo, os turnos do outro grupo ficam idênticos ao que eram.
- **SC-002**: 100% das lojas já cadastradas abrem com os turnos de antes nos dois grupos, e a escala delas dá o mesmo resultado de antes.
- **SC-003**: Com turnos diferentes em cada grupo, o sábado e o domingo são cobrados pelos turnos do fim de semana e os dias úteis pelos turnos dos dias úteis, em 100% dos casos testados.
- **SC-004**: A pessoa consegue montar turnos diferentes para o fim de semana em menos de 2 minutos, sem refazer os dias úteis.

## Assumptions

- Decisão (negócio): "fim de semana" é sábado e domingo juntos, uma lista só, igual ao seletor atual. Não haverá lista por dia da semana.
- Decisão (negócio): ao abrir a loja pela primeira vez depois da mudança, os dois grupos têm os mesmos turnos (cópia do atual). Assim nada muda até a pessoa editar.
- Decisão (negócio): o modo "Por turnos" / "Mínimo único do dia" continua único para a loja toda.
- Decisão (técnica): os dados atuais são convertidos na leitura, sem exigir ação da pessoa e sem apagar nada do que está no banco. Por quê: evita perder dados e dispensa um passo manual.
- Fora do escopo: feriados, turnos por dia individual, e mudanças em outras telas além de Custos e turnos, escala e simulações.
- Dependência: depende do horário de funcionamento já cadastrado para saber em que dias a loja abre.
