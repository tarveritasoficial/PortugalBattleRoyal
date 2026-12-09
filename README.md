# Portugal Battle Royal

Jogo de estratégia em tempo real baseado nos 308 municípios de Portugal.

## Jogar
1. Escolhe um município no mapa para ser a tua facção.
2. Toca num município teu para consultar força militar, limite e regeneração.
3. Toca num município inimigo para ver a defesa e a força aliada disponível.
4. Ao selecionar um alvo, ajusta a percentagem de compromisso (10–100%, passos de 5%; começa em 70%). O cálculo é feito separadamente em cada município: `Math.floor(tropasLocais * percentagem / 100)`.
5. O painel mostra, por origem, tropas disponíveis, enviadas e a reserva que fica a defender o município. Confirma apenas depois de rever o resultado.
6. Se a força enviada superar a defesa, conquistas o município e os sobreviventes passam para a nova guarnição. Se for igual ou inferior, o ataque é repelido: perdes as tropas enviadas e os defensores mantêm o município.
7. Antes de iniciar, escolhe a dificuldade **Fácil**, **Normal** ou **Difícil** (por defeito: Normal). A dificuldade fica visível durante a partida e altera a cadência de decisões, o número de facções processadas por ciclo, o intervalo de compromisso e a coordenação de tropas locais. **Fácil:** decisões mais lentas, compromisso de 40–60% e apenas uma origem por ataque. **Normal:** ritmo padrão, compromisso de 65–85%, coordenação até três origens e prioridade regional. **Difícil:** decisões mais rápidas, compromisso de 85–100%, coordenação de todas as origens acessíveis e maior prioridade para completar NUTS III e pressionar o jogador. Nenhum nível recebe tropas iniciais, regeneração ou capacidade extra.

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

## Dificuldade da campanha

Antes de iniciar uma campanha, escolhe uma das três dificuldades. A seleção fica visível no cabeçalho durante a partida e aplica-se a todas as facções controladas pela IA.

- **Fácil:** decisões mais lentas, menos facções processadas por ciclo, ataques com 40–60% das tropas de cada município e apenas uma origem por ataque. A IA dá prioridade a alvos vulneráveis e expande com menor coordenação.
- **Normal (predefinição):** ritmo intermédio, ataques com 65–85% das tropas, combinação de até três municípios e prioridade equilibrada à conclusão de regiões NUTS III.
- **Difícil:** decisões mais rápidas, maior capacidade de processamento por ciclo, ataques com 85–100% das tropas e coordenação de todas as origens locais elegíveis. A IA pondera vulnerabilidade, conclusão de regiões, apoio fronteiriço e pressão sobre a facção do jogador.

A dificuldade altera a estratégia e o ritmo da IA, não concede tropas, capacidade ou regeneração artificial. O sistema militar continua local: cada município calcula a sua própria percentagem de compromisso, e as regras de adjacência, rotas marítimas, limites e defesa mantêm-se.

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
