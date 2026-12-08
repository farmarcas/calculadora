# Contrato — configuração da loja (painel)

A rota que já grava a configuração da loja passa a aceitar, ao lado de `turnos`, o campo opcional `turnosFimDeSemana` (mesma forma de `turnos`).

- Enviar `turnos` sozinho: grava dias úteis e mantém o fim de semana como estava.
- Enviar `turnosFimDeSemana`: valida e grava só essa lista; `null` apaga a lista própria (volta a valer a dos dias úteis).
- Erros de validação seguem o formato `{ error: { code, message, details } }`, com a mensagem iniciando por "Sábado e domingo:" quando for da segunda lista.
- A resposta de leitura devolve `turnos` e `turnosFimDeSemana` (já resolvido: nunca ausente na resposta).
