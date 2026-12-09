# Portugal Battle Royal

Jogo de estratégia em tempo real baseado nos 308 municípios de Portugal.

## Jogar
1. Escolhe um município no mapa para ser a tua facção.
2. Toca num município teu para consultar força militar, limite e regeneração.
3. Toca num município inimigo para ver a defesa e a força aliada disponível.
4. Se houver força suficiente, o jogo seleciona automaticamente o menor conjunto de municípios aliados necessário. Confirma com um único botão; esses soldados são enviados em conjunto.
5. Se a força não chegar, espera pela regeneração ou conquista territórios mais próximos.
6. A IA também junta forças de municípios vizinhos, escolhe alvos e expande automaticamente. Vence a facção que controlar os 308 municípios.

## Rotas marítimas
Definidas em `data/sea-routes.json` e válidas nos dois sentidos, para o jogador e para o computador:
- Continente: Portimão – Funchal e Lisboa – Ponta Delgada.
- Madeira: Machico – Porto Santo.
- Açores: Vila Franca do Campo – Vila do Porto, Ponta Delgada – Praia da Vitória, Angra do Heroísmo – Santa Cruz da Graciosa, Angra do Heroísmo – Calheta, Santa Cruz da Graciosa – Velas, Velas – São Roque do Pico, Madalena – Horta, Horta – Santa Cruz das Flores e Santa Cruz das Flores – Corvo.

## Vistas
- **Municípios:** propriedade de cada município individual.
- **NUTS III:** cada município mantém a cor de quem o controla, com as fronteiras das regiões por cima. Quando uma facção controla todos os municípios de uma região, a fronteira dessa região passa a ter a cor dessa facção. Mudar de vista não altera o jogo.

## Controlos
- Toca num território teu para consultar estatísticas.
- Toca num território inimigo para consultar a defesa e confirmar um ataque combinado automático.
- Pausa/retoma, velocidade 1×/2×/4×/8× e reinício.
- Zoom e deslocação do mapa.
- Atalhos de mapa para Continente, Açores, Madeira ou todo o país.

## Dados e créditos
Os limites dos 308 municípios e os atributos NUTS III estão guardados localmente em `data/portugal-municipalities.geojson`. A rede de municípios vizinhos está pré-calculada e guardada em `data/municipality-adjacency.json`; o jogo valida e carrega essa rede, sem recalcular geometrias no arranque. O jogo não consulta APIs geográficas nem serviços externos para obter territórios ou fronteiras. Os dados derivam da Carta Administrativa Oficial de Portugal (CAOP); consulta a origem e a licença no repositório de dados.

O projeto oficial da CAOP é mantido pela Direção-Geral do Território: https://github.com/dgterritorio/CAOP

O mapa de jogo desenha os limites diretamente a partir de GeoJSON local, sem tiles nem serviços externos. As fronteiras NUTS III estão pré-calculadas em `data/portugal-nuts3.geojson`. A única biblioteca, Leaflet, está incluída em `vendor/`. Depois de alterar o GeoJSON de origem, volta a gerar os ficheiros do mapa com `tools/build-geometry.sh`.

## Execução
Aplicação estática HTML/CSS/JavaScript, sem processo de build. Pode ser publicada no GitHub Pages. Não depende de CDN: a primeira visita descarrega a aplicação, que fica em cache para funcionar offline.

## Testes
```
node tests/validate-map.mjs && node tests/validate-adjacency.mjs && node tests/validate-ui.mjs
npm install --no-save playwright && node tests/browser.mjs
```
