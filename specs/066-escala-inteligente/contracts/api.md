# Contrato da API: `/api/v1/escalas`

Acesso: mesmo perfil e mesmo acesso por loja do módulo `escala`. Erro: `{ error: { code, message, details } }`. Listagem paginada.

| Método e rota | Para quê |
| --- | --- |
| `GET /escalas?lojaId&status&q` | Lista (tela 1), com exportação CSV/Excel em `/escalas/exportar` |
| `POST /escalas` | Cria com mês, nome, início, equipe (ordenada), folgas fixas, domingos e ausências; `modo: "sugerida" | "em_branco"` |
| `GET /escalas/:id` | Escala completa: pessoas, códigos de turno, células, ajustes marcados |
| `POST /escalas/:id/analisar` | Corpo opcional com células candidatas; devolve erros, avisos, notas por dia, cargo e loja, total de folgas e domingos por pessoa |
| `PATCH /escalas/:id/celulas` | Ajuste `{ pessoaId, dia, codigo, escopo: "pontual" | "semanal" }`; grava histórico; devolve a análise nova |
| `PUT /escalas/:id/pessoas/:pid/dias/:dia/horarios` | Move turno ou intervalo (visão do dia), em passos de 10 min |
| `POST /escalas/:id/corrigir` | "Corrigir em um clique" para um descanso curto; devolve a sugestão |
| `POST /escalas/:id/desfazer` e `/limpar-ajustes` | Reverte o último ajuste ou todos |
| `GET/POST/PATCH/DELETE /escalas/:id/codigos-turno` | Tabelas de horários; excluir em uso responde 409 |
| `POST /escalas/:id/duplicar` | Rascunho "Cópia de …" |
| `POST /escalas/:id/agendar` e `/desagendar` | Muda o status |
| `POST /escalas/:id/publicar` | Bloqueia (422) com a lista de erros se houver descanso curto ou hora sem farmacêutico |
| `GET /escalas/:id/dia/:data` | Curva de vendas por hora, pessoas presentes, nota do dia |
| `GET /escalas/sugestao-folgas?lojaId` | Folga fixa sugerida pela venda por dia da semana |

Reservadas, respondem 501 por enquanto: `/feriados`, `/tarefas`, `/banco-horas`, `/acompanhamento`.

Integrações com ponto, folha e vendas reais ficam por interfaces; nesta entrega usam as tabelas que já existem (`VendaHora`, `Funcionario`).
