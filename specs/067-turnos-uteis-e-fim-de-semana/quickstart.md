# Como validar

1. Ambiente no ar: `docker compose ps` com api, web e postgres saudáveis.
2. Testes: `docker compose exec -T web npx vitest run` e os do api (`docker compose exec -T api npx vitest run`).
3. Na tela (http://localhost:3000): Cadastro da loja → Custos e turnos.
   - Escolher "Dias úteis", mudar o fim de um turno, salvar.
   - Escolher "Sábado e domingo": os turnos estão como antes (cópia); mudar um, salvar.
   - Voltar a "Dias úteis": nada mudou lá. Recarregar a página: os dois grupos continuam como gravados.
4. Loja antiga (sem o campo novo): abre com os mesmos turnos nos dois grupos; a escala dá o mesmo resultado de antes.
