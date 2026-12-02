Quero implementar a análise "[segmentacao_rfm()]" neste projeto.
Pergunta de negócio que ela responde: [escreva a pergunta com as suas palavras].

Faça nesta ordem:
1. PLANO: antes de editar, me mostre em tópicos quais arquivos você vai alterar e por quê. Espere eu aprovar.
2. analise.py: crie a função [Tabela por segmento]() usando Pandas e NumPy. Ela deve devolver dicionário ou lista com tipos nativos do Python (use int() e float()), e tratar o caso de dados vazios sem dar erro.
3. server.py: crie a rota que chama a função.
4. TELA: na tela de Resumo, crie um card [tabela | gráfico Plotly do tipo _ barra__ | cards de KPI] no mesmo estilo dos cards existentes. fetch com try/catch e mensagem amigável se a API cair.
5. TESTE: rode a função no terminal, chame a rota com curl e confirme que os números da tela batem com os da função.
6. EXPLICAÇÃO: explique a função nova linha por linha, em linguagem simples.