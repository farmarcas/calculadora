# Quickstart: Regime 12x36

Roteiro para provar que funciona, com o ambiente de pé (`docker compose ps` saudável; tela em http://localhost:3000).

## Pré-requisitos

- Ambiente no ar (`docker compose up -d --build --wait`).
- Uma loja com 2 farmacêuticos e algumas pessoas de atendimento e caixa (ex.: Cosmópolis, código 284).

## 1. Marcar o regime (história 1)

1. Abrir Minhas Lojas > loja > aba Equipe > um farmacêutico > campo **Regime** > "12x36" > Salvar. Fazer o mesmo no outro farmacêutico.
2. Dar a um turno de 07h às 19h em segunda, quarta, sexta e domingo, e ao outro em terça, quinta e sábado.
3. Esperado: a equipe mostra a etiqueta **12x36** nos dois.

## 2. Escala sem erro falso (história 1)

1. Escala > Simulações > Nova simulação (regra 42h) > escala hora a hora.
2. Esperado: os dois aparecem com barra de 12 h e etiqueta 12x36; nenhum aviso de "acima de 8h", "mais de 5 dias" ou "teto semanal" para eles; os outros continuam com as conferências de sempre.
3. Trocar a regra para 40h e depois 44h: os turnos dos 12x36 **não mudam**.
4. Dar a um dos dois turnos em dias seguidos: aparece o aviso de 36 h de descanso. Dar um turno de 13 h: aparece o aviso de passar de 12 h.

## 3. Cobertura e capacidade (história 2)

1. Tirar um dos dois farmacêuticos (deixar um só em 12x36): os dias de folga dele aparecem sem farmacêutico, na escala e no diagnóstico.
2. Voltar com a dupla em dias opostos: a loja aparece coberta nos 7 dias nas 12 h dos turnos.
3. Usar o alternador **Semana A / Semana B**: os turnos dos dois trocam de dias.
4. A capacidade dos 12x36 conta 42 h na média.

## 4. Custo (história 3)

1. Anotar a folha mensal e o peso da folha de uma simulação com todos no Padrão.
2. Marcar uma pessoa como 12x36 e abrir uma nova simulação igual: a folha e o peso **não mudam** e nenhuma hora extra aparece por causa do turno de 12 h.

## 5. Importação

Importar uma planilha com "12 x 36" na coluna regime: a pessoa entra como 12x36; "6x1" e vazio entram como Padrão.

## 6. Nada mudou para quem é Padrão

```bash
docker compose exec -T api npm test
docker compose exec -T api npm run test:integration
docker compose exec -T web npx vitest run
```

Esperado: tudo verde, sem alterar nenhum teste que já existia.
