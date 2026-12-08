# Modelo de dados

JSON `turnos` da loja (coluna existente, sem mudar a tabela):

| Campo | Tipo | Observação |
|---|---|---|
| `versao` | 1 | igual a hoje |
| `modo` | `'turnos' \| 'unico'` (opcional) | da loja toda |
| `turnos` | lista de turno | **dias úteis** (seg–sex), igual a hoje |
| `turnosFimDeSemana` | lista de turno (opcional) | sáb e dom. Ausente ou vazia = igual a `turnos` |

Turno: `{ nome, inicio, fim, minimos: { cargo: n } }` (sem mudança).

Regras: cada lista tem no máximo 6 turnos, nome único dentro da lista, início ≠ fim, farmacêutico ≥ 1.

Exigência do motor: `Fatia` ganha `grupo?: 'uteis' | 'fds'` (ausente = todos os dias).

Estado da tela: `config.turnos` (dias úteis) e `config.turnosFimDeSemana`. Rascunho local antigo, sem o segundo campo, abre com a cópia dos dias úteis.

Migração: nenhuma. Leitura de loja sem `turnosFimDeSemana` usa `turnos` nos dois grupos.
