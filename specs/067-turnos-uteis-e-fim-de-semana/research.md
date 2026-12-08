# Pesquisa — turnos por grupo de dias

## Onde guardar a segunda lista
- **Decisão**: campo opcional `turnosFimDeSemana` no mesmo JSON `turnos` da loja; `turnos` = dias úteis.
- **Por quê**: o campo ausente significa "igual aos dias úteis", então toda loja atual já está correta, sem migration nem script de conversão. Código antigo que lê só `turnos` continua funcionando.
- **Alternativas**: (a) mudar o JSON para `versao: 2` com `{uteis, fds}` e migrar todas as lojas — risco de perda e exige migration de dados; (b) tabela nova — exagero para duas listas de até 6 itens.

## Como o motor sabe o grupo de cada dia
- **Decisão**: cada `Fatia` ganha `grupo?: 'uteis' | 'fds'`; `emHora(funcao, dia, hora)` (que já recebe o dia 0–6, segunda = 0) considera só as fatias do grupo do dia (dias 0–4 = úteis, 5–6 = fim de semana). Fatia sem `grupo` vale para todos os dias.
- **Por quê**: simulações já gravadas guardam fatias sem `grupo`, então continuam iguais. A comparação "simulação desatualizada" só muda se a loja realmente separar os grupos.
- **Alternativa**: duas exigências completas, uma por grupo, escolhidas por quem chama — espalha a regra por vários arquivos.

## Mínimo único (reserva)
- Continua igual para a semana toda; o modo (`turnos`/`unico`) também.

## Validação
- Cada lista passa por `validarTurnos` separadamente. O erro do fim de semana é nomeado com o grupo ("Sábado e domingo: …"). Lista de fim de semana vazia = inválida só se o modo for "turnos" e a loja abrir sábado ou domingo? **Decisão**: lista vazia no fim de semana é tratada como "igual aos dias úteis" (o mesmo que ausente), sem erro.

## Cobertura ("Sem turno entre…")
- `coberturaDeTurnos` já calcula dia a dia; passa a receber, para cada dia, a lista do seu grupo.

## Tela
- O seletor atual "Dias úteis / Sábado e domingo" do gráfico passa a escolher qual lista a tabela, o gráfico, "+ Adicionar turno" e "Sugerir turnos" editam. Ao ativar o fim de semana pela primeira vez, a tela mostra a cópia dos dias úteis (só vira lista própria na primeira edição).
