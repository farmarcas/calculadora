# Feature Specification: Simulação mostra o exigido por hora e deixa editar os turnos

**Feature Branch**: `fix/turnos-dias-uteis-fim-de-semana-independentes` (continua na mesma branch, que já tem a spec 067)

**Created**: 2026-12-08

**Status**: Draft

**Input**: User description: "Na parte da simulação (Escala por hora), em cada linha de função as caixinhas mostram só quantas pessoas há na hora. Mostrar também quanto é exigido, por exemplo 2/2 ou 1/2 (o 1/2 é o caso do alerta), já que há um mínimo configurado. Também: poder editar os turnos configurados no cadastro sem sair da simulação, com um botão de lápis no fim da linha que abre um modal com as configurações de turnos. Hoje é preciso sair, ir ao cadastro e voltar."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver, em cada hora, quantas pessoas há e quantas são exigidas (Priority: P1)

Na linha de cada função (Farmacêutico, Atendimento, Caixa), cada hora mostra hoje só o número de pessoas, e o alerta aparece como "1 !". A pessoa não sabe qual é o mínimo daquela hora sem olhar o resumo "mín. 1" no fim da linha, que muda quando há reforço em parte do dia.

**Why this priority**: É a dúvida mais frequente ao ler a escala: "estou coberto ou não, e por quanto?".

**Independent Test**: Abrir uma simulação com turnos de mínimos diferentes. Cada hora mostra "pessoas/exigido" (2/2, 3/2, 1/2) e as horas abaixo do mínimo continuam destacadas como alerta.

**Acceptance Scenarios**:

1. **Given** uma hora com 2 pessoas e mínimo 2, **When** a pessoa vê a linha da função, **Then** a caixa mostra "2/2" no estilo de coberto.
2. **Given** uma hora com 1 pessoa e mínimo 2, **When** a pessoa vê a linha, **Then** a caixa mostra "1/2" no estilo de alerta (o mesmo destaque de hoje).
3. **Given** uma hora com mais pessoas que o mínimo (3 e mínimo 2), **When** a pessoa vê a linha, **Then** a caixa mostra "3/2" no estilo de coberto.
4. **Given** uma função com turnos de mínimos diferentes ao longo do dia, **When** a pessoa percorre as horas, **Then** cada caixa mostra o mínimo daquela hora.
5. **Given** a loja com turnos diferentes em dias úteis e fim de semana, **When** a pessoa troca de dia, **Then** o exigido mostrado é o do dia escolhido.
6. **Given** uma função sem mínimo em alguma hora, **When** a pessoa vê a linha, **Then** a caixa continua mostrando só o número de pessoas, sem "/0".

---

### User Story 2 - Editar os turnos sem sair da simulação (Priority: P1)

A pessoa percebe na escala que o turno ou o mínimo precisa mudar. Hoje tem de sair da simulação, abrir o Cadastro da loja, mudar e voltar. Ela quer um botão de lápis no fim da linha da função, que abre uma janela com as mesmas configurações de turnos do cadastro.

**Why this priority**: Tira o vai-e-volta e deixa ajustar o mínimo olhando a escala.

**Independent Test**: Na simulação, clicar no lápis, mudar o mínimo de um turno, salvar. A janela fecha, as caixas mostram o novo exigido e o alerta é recalculado, sem recarregar a página.

**Acceptance Scenarios**:

1. **Given** uma simulação aberta por quem pode editar, **When** a pessoa clica no lápis no fim da linha de uma função, **Then** abre uma janela com os turnos da loja (dias úteis e sábado e domingo, como no cadastro).
2. **Given** a janela aberta, **When** a pessoa muda turnos ou mínimos e confirma, **Then** a janela fecha e a escala, as caixas "pessoas/exigido" e os alertas mostram o resultado já com a mudança.
3. **Given** a janela aberta, **When** a pessoa cancela ou fecha, **Then** nada é gravado e a escala fica como estava.
4. **Given** um erro nos turnos (nome repetido, início igual ao fim, farmacêutico menor que 1), **When** a pessoa tenta salvar, **Then** a janela mostra o erro em linguagem simples e não grava.
5. **Given** uma simulação só para consulta ou uma pessoa sem permissão de editar, **When** a pessoa vê a linha, **Then** o lápis não aparece.

---

### Edge Cases

- Loja sem turnos configurados (modo "Mínimo único do dia"): as caixas mostram "pessoas/exigido" com o mínimo único, e o lápis abre a janela já no modo em uso, permitindo trocar de modo como no cadastro.
- Hora fora do horário de funcionamento: sem caixa de cobertura, como hoje.
- Hora de intervalo: segue a regra de hoje (não exige cobertura e mantém a explicação na dica).
- Celular: a faixa de cobertura da escala no celular mostra o mesmo "pessoas/exigido".
- Simulação já gravada que passa a ficar diferente da loja depois da edição: segue o aviso de "desatualizada" que já existe.
- A janela abre sempre com os turnos atuais da loja, inclusive se foram mudados em outra aba.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Cada caixa de hora na linha de função da escala MUST mostrar "pessoas/exigido" quando há exigência naquela hora, e só o número de pessoas quando o exigido é zero.
- **FR-002**: O estilo de alerta MUST continuar valendo exatamente quando as pessoas ficam abaixo do exigido, e a dica e a descrição da caixa MUST dizer as duas quantidades em palavras.
- **FR-003**: O exigido mostrado MUST ser o da hora e do dia exibidos (considerando turnos diferentes ao longo do dia e entre dias úteis e fim de semana).
- **FR-004**: A linha de cada função MUST ter, no fim, um botão de lápis com nome acessível "Editar turnos" para quem pode editar a simulação, e MUST ficar oculto para consulta e para quem não pode editar.
- **FR-005**: O lápis MUST abrir uma janela com as mesmas configurações de turnos do cadastro da loja, incluindo os dois grupos (dias úteis e sábado e domingo) e o modo do mínimo, com as mesmas regras e mensagens de erro.
- **FR-006**: Ao confirmar, a janela MUST gravar os turnos da loja, fechar e fazer a escala, as caixas e os alertas refletirem a mudança sem recarregar a página. Ao cancelar, nada é gravado.
- **FR-007**: A mudança feita pela janela MUST ser a mesma mudança feita pelo cadastro: o cadastro da loja passa a mostrar os mesmos turnos. Simulações antigas da loja passam a aparecer como "desatualizadas", como já acontece quando o cadastro muda. (Decisão da pessoa: a edição muda o cadastro.)
- **FR-008**: A escala no celular MUST mostrar o mesmo "pessoas/exigido" por hora.

### Key Entities *(include if feature involves data)*

- **Turnos da loja**: os turnos já cadastrados (dias úteis e sábado e domingo, com mínimos por cargo). Esta funcionalidade lê e edita esse mesmo dado.
- **Cobertura por hora**: para cada função e hora, as pessoas presentes e o exigido.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em 100% das horas com exigência, a caixa mostra as duas quantidades, e as horas abaixo do exigido continuam com o alerta.
- **SC-002**: A pessoa ajusta o mínimo de um turno sem sair da simulação, em menos de 1 minuto, e vê o alerta recalculado na hora.
- **SC-003**: Zero idas ao cadastro para ajustar turnos durante a simulação.
- **SC-004**: Turnos gravados pela janela e pelo cadastro são sempre os mesmos (nenhuma divergência entre as duas telas).

## Assumptions

- Decisão (negócio): um lápis em cada linha de função, todos abrindo a mesma janela com todos os turnos da loja (não só os da função). Assim a pessoa vê a configuração inteira.
- Decisão (negócio): só quem já pode editar a simulação vê o lápis. Gravar os turnos exige também a permissão de editar o cadastro; sem ela, o lápis não aparece.
- Decisão (negócio): o texto da caixa é "pessoas/exigido" (como "2/2" e "1/2"), sem espaços.
- Decisão (técnica): a janela reaproveita a mesma tela e as mesmas regras de turnos do cadastro, para não haver duas versões do mesmo formulário.
- Fora do escopo: editar a escala de cada pessoa, os horários de funcionamento e os outros campos do cadastro.
- Dependência: usa os turnos separados por dias úteis e fim de semana da spec 067.
