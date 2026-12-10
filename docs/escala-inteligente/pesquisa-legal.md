# Escala Inteligente — pesquisa legal (CLT, Lei 13.021/2014, EC 141/2026)

Pesquisa de 24/11/2026. **Não é parecer jurídico**: o jurídico da Farmarcas confirma antes de qualquer regra virar bloqueio.
Legenda de confiança: ✅ lido no texto oficial (Planalto/ANVISA) · 🟡 só em notícia ou resumo, conferir · ⚪ conhecimento geral, não verificado nesta pesquisa.

## 1. A mudança mais importante: fim da escala 6x1 (EC 141/2026)

| Ponto | O que diz | Confiança |
| --- | --- | --- |
| Norma | Emenda Constitucional nº 141, de 16/10/2026 ([texto](https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc141.htm)) | ✅ |
| Jornada | Art. 7º, XIII: no máximo **8 h por dia e 40 h por semana**, com compensação e redução por acordo ou convenção | ✅ |
| Repouso | Art. 7º, XV: **2 dias de repouso semanal remunerado**, um deles preferencialmente no domingo | ✅ |
| Transição | **42 h e 2 dias de repouso a partir de 16/12/2026** (2 meses após a publicação); **40 h a partir de 16/12/2027** (1 ano depois). Datas calculadas a partir do art. 6º e do art. 10 | ✅ (datas calculadas) |
| Salário | Sem redução salarial nominal, proporcional ou de qualquer espécie, inclusive para pisos | ✅ |
| Compensação do repouso | § 2º: convenção ou acordo pode prever regime em que, na média, haja 2 repousos no mês-calendário, com ao menos 1 dentro de cada semana | ✅ |
| Regimes diferenciados | § 3º: **lei futura** pode dispor sobre regimes diferentes (plantão, 12x36 etc.); a EC não os cria | ✅ |
| Hora extra | O adicional mínimo de 50% (art. 7º, XVI) não foi alterado | ✅ |
| Cláusulas antigas | Cláusulas coletivas incompatíveis perdem efeito após 2 meses | ✅ |
| Regulamentação | O site do MTE anuncia decreto e portaria sobre a escala 5x2 em novembro/2026, mas **o texto, número e data não foram lidos** | 🟡 |
| PEC de "jornadas especiais" (Eduardo Braga) | Só em notícia; nada oficial | 🟡 |
| Votação no Senado 75x1 em 14/10/2026 e ligação com a PEC 221/2019 | Só em notícia | 🟡 |

**Impacto no produto:** a referência (Moavi) ainda trabalha com 6x1 e "regra de domingo 2x1". A nossa Escala Inteligente **não pode fixar 6x1 nem 44 h**. As regras (jornada semanal, dias de repouso, tipo de escala) precisam ser **parâmetros com data de vigência** (a plataforma já tem `ParametroLegal` com vigência): até 15/12/2026 vale o regime antigo; de 16/12/2026, 42 h e 2 repousos; de 16/12/2027, 40 h. Um mês que cruza 16/12/2026 tem de aplicar as duas regras, cada uma na sua parte. Isso também liga com o relatório `docs/relatorio-gap-regras-fim-6x1.md` e com os cenários 5x2 já existentes.

## 2. Descanso entre jornadas (interjornada), CLT art. 66

- "Entre 2 jornadas de trabalho haverá um período mínimo de **11 horas consecutivas** para descanso." ✅ (texto do art. 66 conferido no Planalto).
- Consequência de descumprir: a tese antiga era pagar as horas suprimidas como extra (OJ 355 da SDI-1 do TST). Notícias indicam que a OJ foi **cancelada** pela Resolução 225/2025, por não combinar com o novo § 4º do art. 71 (Reforma Trabalhista) 🟡. O TST em si não pôde ser lido. **Para o produto:** a regra de 11 h continua sendo a norma e o risco continua existindo (infração administrativa e ação trabalhista); o que muda é só a forma de calcular o passivo. Por isso a interjornada fica como **erro vermelho**, como na referência.
- Interjornada + repouso: o entendimento do TST (Súmula 110) é que, ao somar o repouso semanal de 24 h com as 11 h, o empregado deve ter ao menos **35 h seguidas** em torno da folga ⚪ (conferir; é a origem da regra comum "35 h"). Sugestão: validar interjornada e também a "folga de 35 h" como aviso até o jurídico confirmar.

## 3. Intervalo dentro da jornada (intrajornada), CLT art. 71

- Jornada **acima de 6 h**: intervalo de **1 h a 2 h**. Jornada **de 4 h até 6 h**: **15 minutos**. ⚪ (resumo do art. 71 não conferido letra por letra)
- Se não concedido total ou parcialmente: paga-se **só o período suprimido, com 50%**, de natureza indenizatória (§ 4º, Reforma de 2017). 🟡 (resumo de modelo sobre o Planalto)
- Por convenção ou acordo coletivo o intervalo pode ser reduzido, **no mínimo 30 minutos** (art. 611-A, III) ⚪.
- A referência usa **intervalo de 1 h** e turnos em dois blocos. O nosso sistema já modela intervalo (`iniIntervalo`/`fimIntervalo`). **Para o produto:** validar que turno acima de 6 h tem intervalo mínimo; permitir redução só se houver parâmetro de convenção; tratar a duração de 15 minutos em turnos de 4 a 6 h.

## 4. Repouso semanal e domingos

- Repouso de **24 h consecutivas, preferencialmente aos domingos** (Lei 605/1949, art. 1º) ✅. Agora a EC 141 muda para **2 dias** (item 1).
- **Domingo no comércio:** a Lei 10.101/2000, art. 6º, tem versões revogadas pelas MPs 905/2019 e 955/2020, ambas com vigência encerrada. Pelo texto lido, a versão da Lei 11.603/2007 ("pelo menos uma vez no período máximo de **três semanas**, o repouso coincidirá com o domingo") é a que volta a valer, mas a leitura do Planalto **não confirma qual versão está em vigor hoje** 🟡. Isso bate com a regra "2x1" da referência (2 domingos trabalhados para 1 de folga). Sugestão: tornar a regra do domingo um parâmetro (padrão: 1 folga em domingo a cada 3 semanas), com a convenção coletiva da loja podendo ser mais rígida.
- Em muitas convenções de farmácia o domingo exige regras próprias (folga, adicional) ⚪.

## 5. Feriados

- Lei 605/1949: feriado trabalhado sem folga compensatória é **pago em dobro** (art. 9º) ✅.
- Lei 10.101, art. 6º-A: trabalho em feriado no comércio só "desde que autorizado em convenção coletiva e observada a legislação municipal" ✅ (texto compilado, mas também aparece com marca de revogação por MPs; vigência atual 🟡).
- **Portaria MTE 1.316/2026** (22/07/2026) trata do comércio em feriados e revogaria a Portaria 3.665/2023 🟡 (só notícias; texto não lido). Notícias divergem se **farmácias** têm autorização permanente. Há decisão de TRT-12 afirmando que farmácias podem funcionar em feriados sem norma coletiva 🟡.
- **Para o produto:** na tela de feriado, ter campo "convenção autoriza?" e "paga em dobro / dá folga compensatória" e deixar a regra por loja, sem decidir pela pessoa.

## 6. Jornada diária, hora extra, banco de horas e 12x36

- Hoje (até 15/12/2026): 8 h/dia e 44 h/semana; extras de até 2 h por dia (art. 59) ⚪; adicional mínimo 50% ✅ (CF).
- **Banco de horas** por acordo individual escrito, compensação em até 6 meses (art. 59 § 5º); compensação no mesmo mês por acordo individual, inclusive tácito (§ 6º) 🟡. Acima disso, acordo coletivo ⚪.
- **12x36** por acordo individual escrito (art. 59-A) 🟡. A EC 141 deixa regimes diferenciados para lei futura (item 1); tratar 12x36 como suportado, mas **sinalizar a incerteza**.
- **Hora noturna** (22 h às 5 h): 52 min 30 s e adicional mínimo de 20% (art. 73) ✅. Lojas que fecham às 23 h têm 1 h de noturno; o sistema atual ainda não calcula (ver relatório de gap).
- **Controle de ponto**: registro obrigatório para estabelecimentos com mais de 20 empregados (Portaria MTP 671/2021) ⚪ (não aberta); é a base do futuro acompanhamento planejado × executado.

## 7. Lei 13.021/2014 e o farmacêutico (o que a referência não cobre)

- **Art. 5º**: farmácia de qualquer natureza precisa de responsabilidade e assistência técnica de farmacêutico habilitado ✅.
- **Art. 6º, I**: exige **a presença de farmacêutico durante todo o horário de funcionamento** ✅.
- **Art. 11**: o dono não pode desautorizar as orientações técnicas do farmacêutico; parágrafo único: dar condições adequadas de trabalho ✅.
- **Art. 12**: se o farmacêutico sai, nova contratação em até 30 dias ✅.
- **RDC ANVISA 44/2009**: art. 3º exige farmacêutico responsável técnico **ou seu substituto** durante todo o horário; a farmácia deve afixar o horário de cada farmacêutico (art. 2º § 2º, V e VI); descumprir é infração sanitária (Lei 6.437/1977) ✅ (art. 99 em resumo 🟡). O texto lido **não** diz se a farmácia deve fechar quando falta o farmacêutico; isso precisa de conferência no texto completo.
- Uma notícia cita uma Lei 15.357/2026 que estende a 13.021 a farmácias em supermercados; **não foi localizada** (a lei 15.371/2026 achada é sobre licença-paternidade e não tem relação) 🟡.

**Impacto direto no produto (diferença para a referência):** na Moavi, "falta de cobertura" é só um **aviso amarelo**. Para uma farmácia, **ausência de farmacêutico em qualquer hora de funcionamento é infração sanitária, ou seja, um erro**, e não uma sugestão. A escala precisa:
1. verificar hora a hora se há pelo menos 1 farmacêutico (titular ou substituto) em todo o horário de abertura;
2. contar o intervalo de almoço, a interjornada, a folga e as férias do farmacêutico como "buracos" de cobertura;
3. propor substituto (farmacêutico de outra loja ou folguista) quando a loja só tem um farmacêutico;
4. imprimir o horário de cada farmacêutico, como a RDC 44 exige afixar.
O sistema atual já tem "farmacêutico em todo o horário" nas regras do Diagnóstico (relatório de gap, 6x1), então dá para reaproveitar.

## 8. O que ainda não foi conferido (ordem de prioridade)

1. Texto do art. 71 §§ 1º a 5º, 59, 59-A, 67, 68 e 611-A da CLT (resumo de modelo apenas).
2. Decreto e portaria do MTE sobre a escala 5x2 (novembro/2026): número, data, conteúdo.
3. Portaria MTE 1.316/2026 sobre feriados: texto e situação das farmácias.
4. Situação vigente do art. 6º da Lei 10.101 (domingos) e do art. 6º-A (feriados).
5. TST: OJ 355 (cancelada?), Súmulas 110, 146 e 437; o site do TST não abriu.
6. Convenção coletiva da categoria de farmácia em cada UF das lojas (domingos, feriados, banco de horas, 12x36).
7. Jornada específica do farmacêutico empregado.
8. Texto completo da RDC 44/2009 sobre o que ocorre quando falta o farmacêutico.

## 9. Fontes

- [EC 141/2026 (Planalto)](https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc141.htm) · [quadro de emendas](http://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/quadro_emc.htm)
- [CLT, Decreto-Lei 5.452/1943](https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm)
- [Lei 10.101/2000](https://www.planalto.gov.br/ccivil_03/leis/l10101.htm) · [Lei 605/1949](https://www.planalto.gov.br/ccivil_03/leis/l0605.htm)
- [Lei 13.021/2014](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l13021.htm)
- [RDC ANVISA 44/2009](https://bvsms.saude.gov.br/bvs/saudelegis/anvisa/2009/rdc0044_17_08_2009.html)
- Notícias (🟡): [Portaria 1.316/2026, Pontotel](https://www.pontotel.com.br/portaria-1316-2026/) · [feriados e farmácias, TRT-12](https://portal.trt12.jus.br/node/18337) · [OJ 355 e interjornada, TRT-3](https://portal.trt3.jus.br/internet/conheca-o-trt/comunicacao/noticias-institucionais/downloads/nt_19_2026_he_intervalo_bis-in-idem.pdf) · [PEC 6x1, Jornal Pequeno](https://jornalpequeno.com.br/2026/11/03/fim-da-escala-6x1-tera-nova-pec-para-jornadas-especiais/)
