# Como validar

1. Testes: `docker compose exec -T web npx vitest run`.
2. Abrir uma simulação em rascunho (Escala por hora) de uma loja com turnos.
3. As caixas mostram "2/2", "3/2" e, onde falta gente, "1/2" no estilo de alerta; passar o mouse diz "1 de 2 pessoas, abaixo do mínimo".
4. Clicar no lápis no fim da linha de uma função: abre a janela com os turnos da loja.
5. Mudar o mínimo de um turno e salvar: a janela fecha e as caixas e alertas mudam sem recarregar a página. No Cadastro da loja os turnos estão iguais.
6. Cancelar a janela não grava nada. Simulação gravada ou perfil de consulta: sem lápis.
