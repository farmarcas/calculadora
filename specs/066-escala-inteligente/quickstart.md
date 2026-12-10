# Quickstart: validar a Escala Inteligente

1. Ambiente no ar: `docker compose up -d --build --wait`; abrir http://localhost:3000.
2. Menu **Escala Inteligente** → **Minhas escalas**: vazio mostra "Você ainda não criou nenhuma escala"; com a semente aparecem exemplos.
3. **Criar escala do mês**: 4 passos; ordenar equipe por teclado; "Usar todas as sugestões" de folga; **Gerar escala sugerida**.
4. Grade: cartões de qualidade, olho destaca células, clicar numa célula mostra a prévia da nota; descanso de 9 h aparece em vermelho com **Corrigir em um clique**.
5. Falta de farmacêutico em uma hora de funcionamento: erro vermelho e **Publicar** bloqueado.
6. Visão do dia: arrastar um turno em passos de 10 min, por teclado e pelos botões; **Comparar com o original**.
7. Celular (390 px): grade vira lista por pessoa.
8. Acessibilidade: tudo por teclado, foco visível, ícone junto a toda cor de estado.
9. `docker compose exec -T api npx vitest run` e `docker compose exec -T web npx vitest run` passam.
