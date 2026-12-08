# Portugal Battle Royal

Jogo de estratégia em tempo real baseado nos 308 municípios de Portugal.

## Jogar
1. Escolhe um município no mapa para ser a tua facção.
2. Seleciona um dos teus municípios e ataca apenas os vizinhos que partilham fronteira.
3. Cada município controlado produz 1 ponto por segundo.
4. Cada ataque custa 10 pontos e conquista imediatamente um município adjacente.
5. As facções controladas pelo computador também expandem os seus territórios.
6. Vence a facção que controlar os 308 municípios.

## Vistas
- **Municípios:** propriedade de cada município individual.
- **NUTS III:** a cor de cada região representa a facção que controla a maioria dos municípios dessa região. O estado real continua guardado município a município; mudar de vista não altera o jogo.

## Controlos
- Toca num território teu para selecionar.
- Ataca um alvo adjacente na lista.
- Pausa/retoma, velocidade 1×/2×/4×/8× e reinício.
- Zoom e deslocação do mapa.
- Atalhos de mapa para Continente, Açores, Madeira ou todo o país.

## Dados e créditos
Os limites dos 308 municípios e os atributos NUTS III estão guardados localmente em `data/portugal-municipalities.geojson`. O jogo não consulta uma API para obter os territórios. Os dados derivam da Carta Administrativa Oficial de Portugal (CAOP); consulta a origem e a licença no repositório de dados.

O projeto oficial da CAOP é mantido pela Direção-Geral do Território: https://github.com/dgterritorio/CAOP

O mapa de jogo desenha os limites municipais diretamente a partir do GeoJSON local, sem descarregar tiles de um serviço cartográfico. Bibliotecas: Leaflet e Turf.js (atualmente carregadas por CDN).

## Execução
Aplicação estática HTML/CSS/JavaScript, sem processo de build. Pode ser publicada no GitHub Pages. Os dados territoriais estão incluídos no repositório e são colocados na cache da aplicação. A primeira visita ainda necessita de ligação para descarregar a aplicação e as bibliotecas externas.
