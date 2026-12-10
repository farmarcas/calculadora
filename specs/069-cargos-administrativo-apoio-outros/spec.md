# Feature Specification: Administrativo, Apoio e Outros entram no cálculo da escala

**Feature Branch**: `feat/cargos-no-calculo`

**Created**: 2026-12-10

**Status**: Draft

**Input**: "Hoje só Farmacêutico, Atendimento e Caixa entram no cálculo da escala. Quero que Administrativo, Apoio e Outros também entrem, em todo o fluxo: cadastro da equipe, importação por planilha, diagnóstico, cenários, simulações (quadro, escala hora a hora, contratações sugeridas), mínimos por cargo e a pendência de colaboradores sem função de escala."

## Situação hoje (para contexto)

- O cadastro da equipe oferece 3 cargos + "Outros Cargos (Fora do Cálculo)". Quem fica em "Outros" aparece como "Fora do cálculo" e não conta em nada.
- A planilha de importação só aceita os 3 cargos; qualquer outro texto vira "fora do cálculo".
- Há uma pendência no diagnóstico: "colaboradores sem função de escala, fora do cálculo".
- Apoio e Perfumaria existiram antes e foram aposentados; o dado antigo no banco é lido como "fora do cálculo".

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cadastrar alguém como Administrativo, Apoio ou Outros e ele contar (Priority: P1)

Na equipe da loja, o seletor de cargo passa a ter seis opções: Farmacêutico, Atendimento, Caixa, Administrativo, Apoio e Outros. Quem for cadastrado em qualquer delas entra no cálculo: aparece na lista sem o rótulo "Fora do cálculo", conta nas horas, na folha e no quadro da escala.

**Why this priority**: É o pedido central; sem isso nada mais muda.

**Independent Test**: Cadastrar um funcionário como "Apoio", abrir o diagnóstico e a simulação da loja: ele aparece na equipe, nas horas e no quadro, e a pendência "sem função de escala" não o lista.

**Acceptance Scenarios**:

1. **Given** o formulário de funcionário, **When** a pessoa abre o seletor de cargo, **Then** vê Farmacêutico, Atendimento, Caixa, Administrativo, Apoio e Outros (nada mais de "Fora do Cálculo").
2. **Given** um funcionário em Administrativo, Apoio ou Outros, **When** a pessoa vê a lista da equipe, **Then** o cargo aparece pelo nome, sem o rótulo "Fora do cálculo".
3. **Given** um funcionário que hoje está como "Outros (fora do cálculo)", **When** a nova versão entra no ar, **Then** ele passa a contar como "Outros" sem a pessoa precisar editar nada.
4. **Given** funcionário com função antiga Apoio/Perfumaria gravada no banco, **When** a nova versão entra, **Then** Apoio passa a contar como Apoio e Perfumaria como Outros.
5. **Given** colaboradores sem nenhum cargo preenchido, **When** a pessoa abre as pendências, **Then** a pendência "sem função de escala" continua listando só esses (agora quem não tem cargo; quem tem qualquer um dos seis sai da pendência).

---

### User Story 2 - Importar por planilha com os novos cargos (Priority: P1)

A planilha-modelo passa a oferecer os seis cargos na lista suspensa. Textos como "Administrativo", "Auxiliar administrativo", "Apoio", "Auxiliar de limpeza", "Outros" são reconhecidos; o que não for reconhecido vira "Outros" (entra no cálculo) com aviso na revisão.

**Why this priority**: A maioria das lojas entra por planilha.

**Independent Test**: Importar uma planilha com linhas de cada um dos seis cargos: todas entram com o cargo certo; um texto estranho ("Jardineiro") entra como Outros e a revisão avisa.

**Acceptance Scenarios**:

1. **Given** a planilha com cargo "Administrativo", **When** importa, **Then** o colaborador entra como Administrativo.
2. **Given** um cargo não reconhecido, **When** importa, **Then** entra como Outros e a revisão mostra um aviso informativo (não erro).
3. **Given** a planilha-modelo baixada, **When** a pessoa abre a coluna Cargo, **Then** a lista suspensa e as instruções mostram os seis cargos.

---

### User Story 3 - Os novos cargos aparecem em todo o cálculo (Priority: P1)

Diagnóstico, cenários, simulações (quadro, escala por hora e semana, contratações sugeridas), mínimos por cargo, turnos da loja e custos tratam os seis cargos do mesmo modo que hoje tratam Atendimento e Caixa: contam horas, entram na folha, ganham linha na escala, podem ser sugeridos para contratação e têm campo de salário médio e meta/mínimo.

**Why this priority**: Sem isso o cargo existe no cadastro mas não muda nenhum número.

**Independent Test**: Loja com 1 Administrativo e 1 Apoio: a escala por hora mostra uma linha para cada, a folha sobe, a simulação pode sugerir contratar Apoio, e o mínimo por cargo aceita valor para os dois.

**Acceptance Scenarios**:

1. **Given** uma loja com pessoas nos seis cargos, **When** a pessoa abre a escala por hora, **Then** há uma linha por cargo que tem gente ou mínimo, com cor e etiqueta própria, na ordem Farmacêutico, Atendimento, Caixa, Administrativo, Apoio, Outros.
2. **Given** a configuração de mínimos e de turnos da loja, **When** a pessoa edita, **Then** há campo para os seis cargos.
3. **Given** a configuração de salário médio por cargo (só o dono vê), **When** a pessoa edita, **Then** há campo para os seis cargos e a folha usa o valor de cada um.
4. **Given** uma simulação já salva antes desta mudança, **When** a pessoa a abre, **Then** os números continuam iguais, desde que a loja não tenha pessoas nos novos cargos (se tiver, aparece o aviso "desatualizada" que já existe).
5. **Given** uma loja que só tem os três cargos de hoje, **When** nada é editado, **Then** nenhum número de diagnóstico, cenário ou simulação muda.

---

### Edge Cases

- Loja sem ninguém nos novos cargos: tela e números idênticos aos de hoje (linhas dos novos cargos não aparecem vazias poluindo a escala).
- Pessoa em Administrativo que o dono não quer ver cobrindo o balcão: ver pergunta 1.
- Perfil sem permissão de ver custos: salários dos novos cargos seguem escondidos como os demais.
- Cadastro antigo com cargo desconhecido gravado no banco: lido como Outros.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE aceitar seis cargos de escala: Farmacêutico, Atendimento, Caixa, Administrativo, Apoio e Outros; nenhum colaborador com um desses cargos fica "fora do cálculo".
- **FR-002**: O cadastro da equipe DEVE oferecer os seis cargos e não oferecer mais a opção "Outros Cargos (Fora do Cálculo)".
- **FR-003**: Colaboradores já cadastrados como "fora do cálculo" ou com Apoio/Perfumaria antigos DEVEM ser reclassificados sozinhos: sem cargo → continuam sem cargo e na pendência; "Outros"/Perfumaria/desconhecido → Outros; Apoio → Apoio. Nenhum dado é apagado.
- **FR-004**: A importação por planilha DEVE reconhecer os seis cargos (com sinônimos comuns) e tratar o não reconhecido como Outros, com aviso informativo na revisão; a planilha-modelo DEVE listar os seis.
- **FR-005**: Diagnóstico, cenários e simulações DEVEM contar as horas dos seis cargos, incluindo folha, quadro, escala por hora/semana e contratações sugeridas.
- **FR-006**: Mínimos por cargo, turnos da loja e salário médio por cargo DEVEM aceitar os seis cargos; o farmacêutico segue sendo o único com mínimo obrigatório (1 em todo o horário).
- **FR-007**: A pendência "colaboradores sem função de escala, fora do cálculo" DEVE listar só quem não tem nenhum dos seis cargos.
- **FR-008**: Cada cargo novo DEVE ter cor e etiqueta próprias na escala e na legenda, seguindo o design system do projeto.
- **FR-009**: Lojas que só usam os três cargos atuais NÃO DEVEM ver nenhuma mudança em números nem em telas.
- **FR-010**: Resultados já gravados (simulações, cenários) não são reescritos; só passam a refletir os novos cargos quando recalculados.

### Key Entities

- **Cargo de escala**: um dos seis nomes acima; atributo do colaborador, chave dos mínimos e dos salários médios por cargo e das linhas da escala.
- **Colaborador**: ganha um dos seis cargos ou fica sem cargo (pendência).

## Perguntas de negócio (preciso das respostas para planejar)

1. **Administrativo, Apoio e Outros cobrem o atendimento da loja?** Hoje Atendimento e Caixa contam como "gente na loja" para cobrir as horas de venda. Esses três novos cargos devem (a) contar como capacidade de cobertura igual a Atendimento/Caixa, ou (b) contar só nas horas e na folha (custo e quadro), sem entrar na cobertura de quem atende o cliente? *Sugestão: (b), pois quem é do administrativo normalmente não fica no balcão; assim eles pesam na folha e aparecem na escala, sem esconder falta de atendente.*
2. **Mínimo de pessoas por hora para esses cargos?** Hoje só o farmacêutico tem mínimo obrigatório; Atendimento e Caixa têm meta opcional. Os novos cargos devem ter só meta opcional também (o dono preenche se quiser, e sem valor vale o que a loja tem hoje)? *Sugestão: sim, igual a Atendimento e Caixa.*

## Success Criteria *(mandatory)*

- **SC-001**: Uma loja com pessoas nos seis cargos mostra todos na lista da equipe, na folha, na escala por hora e nos mínimos, sem nenhum "Fora do cálculo".
- **SC-002**: Importar uma planilha com os seis cargos entra 100% das linhas com o cargo certo.
- **SC-003**: Lojas que só têm os três cargos atuais produzem exatamente os mesmos números de antes (testes automáticos comparando antes/depois).
- **SC-004**: Todos os testes automáticos existentes continuam passando e há testes novos para os três cargos em cadastro, importação, cálculo e telas.

## Assumptions

- Os seis nomes e a ordem são fixos nesta entrega; criar cargos livres fica de fora.
- A numeração 069 foi escolhida por serem 066, 067 e 068 já usadas em outras branches.
- O trabalho toca arquivos que o regime 12x36 e os turnos de dias úteis/fim de semana também mexem (`capacidade.ts`, `avaliar.ts`, `semana-com-folgas.ts`, `turnos.ts`); as mudanças serão mínimas e concentradas na lista de cargos para facilitar a junção depois.
- Sem mudança de banco além, no máximo, de uma migration de reclassificação de dados antigos (nenhuma tabela nova).
