# Data Model: Regime 12x36

## Sem mudança de estrutura do banco

Nenhuma migration. O regime usa a coluna que já existe.

## Colaborador (`funcionarios`)

| Campo | Mudança |
|---|---|
| `regime` (texto, até 30 caracteres) | Já existe. Passa a valer: o valor **"12x36"** liga o regime; vazio, "6x1", "CLT" ou qualquer outro texto é **Padrão**. O formulário e a importação gravam sempre "12x36" (nunca "12 x 36"). |

## Quadro da simulação (`simulacoes.quadro`, JSON)

Cada pessoa ganha um campo **opcional**:

| Campo | Tipo | Observação |
|---|---|---|
| `regime` | `"12x36"` ou ausente | Ausente = Padrão. Simulações antigas continuam válidas sem ele. |

## Regras do 12x36 (módulo `regras/doze36.ts`, não é tabela)

| Regra | Valor |
|---|---|
| Horas por turno (bruto) | 12 |
| Descanso entre turnos | 36 horas |
| Dias por semana (no máximo) | 4 |
| Capacidade semanal média | 42 horas |

## Ciclo de duas semanas (derivado, não guardado)

- **Semana A**: os turnos da pessoa como estão guardados.
- **Semana B**: os mesmos horários nos dias que a semana A não usa; padrões válidos: {seg, qua, sex, dom} ↔ {ter, qui, sáb}.
- Cobertura usada nas telas e cartões: o menor número de pessoas, por dia e hora, entre as duas semanas.

## Validações (do 12x36)

- Turno de até 12 h (bruto); acima disso, aviso.
- Entre o fim de um turno e o início do próximo, pelo menos 36 h, também na passagem da semana A para a B; dias seguidos geram o aviso de 36 h.
- No máximo 4 dias por semana.
- Pessoa 12x36 sem turno: sem erro, não conta.
