# Contratos de API: Regime 12x36

Mesmo prefixo e mesmos erros de sempre (`/api/v1`, erro `{ error: { code, message, details } }`). Só mudam os formatos abaixo. Permissões como hoje, checadas no servidor.

## Funcionários (cadastro da equipe)

`POST /funcionarios` e `PUT /funcionarios/:id`: o campo `regime` (texto até 30) já existe.

- Valor `"12x36"` (ou "12 x 36", "12X36", "12×36"): a API normaliza e grava `"12x36"`.
- Qualquer outro texto ou vazio: grava como veio (Padrão). Sem erro.
- A resposta devolve `regime` como hoje.

## Importação da equipe

A coluna `regime` da planilha segue como hoje; as variações de "12x36" são normalizadas ao importar, e os demais valores entram como estão.

## Simulação

`GET /simulacoes/:id` (e as respostas de `POST` e `PUT`):

- `quadro[].regime`: `"12x36"` quando a pessoa é 12x36; ausente caso contrário.
- `avaliacao.cobertura`: passa a ser o **menor** número de pessoas por dia e hora entre as semanas A e B quando há alguém em 12x36 (sem ninguém, igual a hoje).
- `avaliacao.ciclo`: presente **só** quando há alguém em 12x36:
  ```json
  { "semanas": ["A", "B"], "cobertura": { "A": { }, "B": { } }, "turnos": { "B": [ ] } }
  ```
  `cobertura.A` e `cobertura.B` têm o mesmo formato de `avaliacao.cobertura`; `turnos.B` são os turnos derivados da semana B (somente leitura).
- `avaliacao.erros` e `avaliacao.avisos`: ganham achados do 12x36 com `regra: "doze36"` (descanso de 36 h, turno acima de 12 h, mais de 4 dias); os achados das regras de 44h/42h/40h deixam de aparecer para quem é 12x36.
- `PUT /simulacoes/:id` com `turnos`: edita sempre a semana A; a semana B nunca é enviada nem gravada.

## Diagnóstico e cenários

Sem campo novo: a cobertura e as faltas passam a sair da pior das duas semanas quando a loja tem alguém em 12x36. A capacidade conta 42 h para cada pessoa 12x36.
