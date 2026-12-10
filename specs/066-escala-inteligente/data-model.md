# Data Model: Escala Inteligente

Todas as tabelas com `id` UUIDv7, `ge_id` (acesso por grupo), `created_at`, `updated_at` e exclusão lógica (`deleted_at`) onde houver cadastro.

| Tabela | Campos principais |
| --- | --- |
| `escalas` | loja_id, nome, mes (AAAA-MM), inicio, fim, status (rascunho, agendada, ativa, encerrada), regras (retrato dos parâmetros usados), criado_por, atualizado_por |
| `escala_pessoas` | escala_id, funcionario_id, ordem (por horário de entrada), cargo, regime (5x2 40h, 5x2 42h, 6x1, 12x36), folga_fixa_dia (0 a 6, nulo), ultimo_domingo_folga, equilibrar_domingos |
| `escala_ausencias` | escala_pessoa_id, tipo (férias, atestado, outro), inicio, fim, motivo, conta_na_cobertura |
| `escala_codigos_turno` | escala_id, tipo (semana, sabado, domingo), codigo, entrada, saida_almoco, volta, saida, estendido |
| `escala_celulas` | escala_pessoa_id, dia, codigo (turno, F ou AUS), origem (gerada, pontual, semanal), horarios (sobrescrita opcional, para a visão do dia) |
| `escala_ajustes` | escala_id, escala_pessoa_id, dia, antes, depois, escopo (pontual, semanal), feito_por, feito_em (base do desfazer e do histórico) |
| `parametros_escala` | chave (jornada, repouso, interjornada, intervalo, domingo, necessidade por cargo, limite de cobertura, penalidades), valor (json), regime, vigencia_inicio, criado_por. Nunca se edita; mudança = versão nova (como `parametros_legais`) |

Regras de integridade: um código de turno em uso (`escala_celulas`) não pode ser excluído; uma pessoa por funcionário por escala; célula única por pessoa e dia.

Estados da escala: rascunho → agendada → ativa → encerrada; só agendada pode voltar a rascunho (desagendar); publicar exige zero erros.

Sementes: `parametros_escala` com as fases da EC 141/2026 (marcadas "a validar pelo jurídico") e os valores do protótipo; loja 9139 e a equipe de 12 pessoas do protótipo para demonstração local.
