# Portugal Battle Royal

Jogo de estratégia em tempo real baseado nos 308 municípios de Portugal.

## Jogar
1. Escolhe um município no mapa para ser a tua facção.
2. Toca num município teu para consultar força militar, limite e regeneração.
3. Toca num município inimigo para ver a defesa e a força aliada disponível.
4. Ao selecionar um alvo, ajusta a percentagem de compromisso (10–100%, passos de 5%; começa em 70%). O cálculo é feito separadamente em cada município: `Math.floor(tropasLocais * percentagem / 100)`.
5. O painel mostra, por origem, tropas disponíveis, enviadas e a reserva que fica a defender o município. Confirma apenas depois de rever o resultado.
6. Se a força enviada superar a defesa, conquistas o município e os sobreviventes passam para a nova guarnição. Se for igual ou inferior, o ataque é repelido: perdes as tropas enviadas e os defensores mantêm o município.
7. A IA usa o mesmo cálculo: agressiva (90–100%), equilibrada (percentagem mínima para vencer, preservando pelo menos 20% quando possível) ou defensiva (não compromete mais de 40%, preservando pelo menos 60% em cada origem). A prioridade de completar regiões NUTS III mantém-se.

## Painel do município
Tocar (ou clicar) em qualquer município, teu ou inimigo, abre um painel com cinco separadores: **Resumo**, **Economia**, **Militar**, **Defesa** e **Região**. Todos os números vêm diretamente do motor do jogo (`window.PBR`, definido em `game.js`); `dashboard.js` só apresenta e pede ações ao motor.

- **Pontos = tropas.** Cada município tem um único valor de tropas (limite 100) que serve de defesa *e* de força de ataque. Regenera +1/s, mais +1/s quando o dono controla toda a região NUTS III. A barra animada mostra o valor atual, o limite, a regeneração por segundo/minuto, o tempo até ao limite e a origem de cada bónus. Não existem bónus globais.
- **Ataques.** A percentagem é aplicada separadamente a cada município elegível e arredondada para baixo. As reservas permanecem no território de origem. O combate é determinístico: só há conquista se a força comprometida for estritamente superior à defesa. Um ataque insuficiente pode ser confirmado, mas perde as tropas comprometidas; os defensores permanecem intactos. A confirmação volta a validar propriedade, tropas e acesso antes de gastar qualquer unidade.
- **Melhoria do limite.** Sacrifica 80 soldados do município para +1 no limite; pede confirmação.
- **Mapa.** O município selecionado ganha um contorno dourado; passar o rato mostra tropas, limite e regeneração. Fechar o painel não mexe no mapa.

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
ONLY=dashboard node tests/browser.mjs   # só os testes cujo nome contém "dashboard"
```
