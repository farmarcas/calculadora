# Pesquisa

## Texto da caixa
- **Decisão**: `pessoas/exigido` quando `exigido > 0`; só `pessoas` quando `exigido = 0`. Estilo de alerta continua `!ok` (pessoas < exigido).
- **Por quê**: o dado `exigido` já vem em cada hora; o alerta atual "1 !" some, pois "1/2" já diz o mesmo e o estilo mantém o destaque.
- **Alternativa**: manter "!" junto ("1/2 !") — poluído nas caixas estreitas.

## Onde gravar
- **Decisão**: `PUT /lojas/:id/configuracao` (já existe, valida e audita), mandando só o que mudou (turnos, turnosFimDeSemana, modoMinimo) com `configuracaoParaApi`.
- **Por quê**: é a mesma gravação do cadastro (spec 067), então não há divergência.
- **Alternativa**: `PUT /lojas/:id/painel` — exige mais permissões e traz blocos que não precisamos.

## Atualizar a simulação
- **Decisão**: depois de salvar, `recarregar()` do `useSimulacao`. Rascunho recalcula com a loja ao vivo.
- **Por quê**: não precisa mudar o backend.
- **Limite**: simulação gravada usa premissas congeladas; o lápis só aparece quando a simulação é editável (rascunho).

## Permissão
- A rota exige dono (TENANT_ADMIN) ou gestor (SCHEDULE_MANAGER). O lápis só aparece para esses perfis em simulação editável.

## Janela
- Reaproveita `MinimoPessoas` (seletor de grupo, tabela, gráfico, erros), com rascunho local próprio. Dados da loja (horários, faturamento por hora) vêm de `GET /lojas/:id/painel`; a configuração atual, de `GET /lojas/:id/diagnostico`. Validação: `errosDosTurnosDaLoja`.
