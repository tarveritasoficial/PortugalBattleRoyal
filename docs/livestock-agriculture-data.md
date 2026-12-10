# Pecuária e agricultura — modelo de classificação do jogo

## Pecuária: classificação territorial qualitativa

O mapa de pecuária usa uma classificação estratégica criada para o Portugal Battle Royale, e não estatísticas oficiais nem efetivos animais reais.

Cada um dos 308 municípios recebe **exatamente uma categoria pecuária dominante**. Não existem escalas, pontuações, toneladas ou números de animais. A categoria representa uma especialização/identidade territorial aproximada para fins de jogo.

Categorias:
- `cattle`: bovinos.
- `sheep`: ovinos.
- `goats`: caprinos.
- `pigs`: suínos.
- `poultry`: aves.
- `other`: outros efetivos, incluindo referências a equídeos.

A distribuição parte de perfis regionais NUTS III e inclui exceções municipais em zonas com identidade pecuária mais marcada. Os dados usam `status: "classified"` e `value: null`, para impedir que sejam interpretados como quantidades medidas. A cobertura é 308/308, com uma única classificação por município.

Distribuição atual:
- Aves: 98 municípios.
- Bovinos: 84 municípios.
- Ovinos: 60 municípios.
- Suínos: 31 municípios.
- Caprinos: 30 municípios.
- Outros: 5 municípios.

Os totais representam apenas a distribuição de categorias no modelo do jogo. Não são estimativas de produção ou de efetivos nacionais.

## Monopólios de pecuária

Cada categoria forma um conjunto territorial próprio. Uma facção obtém o monopólio quando controla todos os municípios classificados nessa categoria. A perda de qualquer município desse conjunto retira o monopólio. O bónus existente no motor do jogo mantém-se, sem alterar fórmulas militares ou diplomáticas.

## Agricultura

O mapa agrícola mantém o seu contrato de dados anterior. Não foi preenchido nem alterado por esta implementação. A ausência de observações agrícolas continua a ser apresentada como indisponibilidade, nunca como produção zero.

## Fontes e limitações

A classificação pecuária foi construída para equilíbrio e legibilidade do jogo, usando conhecimento geográfico geral, paisagem, tradições e identidade produtiva regional. Não é uma publicação do INE, PORDATA ou IFAP e não deve ser apresentada como dado estatístico oficial.

Fontes estatísticas oficiais que poderão servir de referência para uma futura revisão:
- INE: https://www.ine.pt/
- PORDATA: https://www.pordata.pt/
- IFAP: https://www.ifap.pt/portal/estatisticas-animais
