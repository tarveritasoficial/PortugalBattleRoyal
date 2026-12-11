# Portugal Battle Royal

Jogo de estratégia em tempo real baseado nos 308 municípios de Portugal.

## Jogar
1. Escolhe um município no mapa para ser a tua facção.
2. Toca num município teu para consultar força militar, limite e regeneração.
3. Toca num município inimigo para abrir diretamente o painel de ataque, sem mostrar primeiro as estatísticas do inimigo.
4. Escolhe **Individual** (o teu município elegível mais forte; empates são resolvidos aleatoriamente) ou **Combinado** (todos os municípios elegíveis automaticamente).
5. Ajusta a percentagem de compromisso (10–100%, passos de 5%; começa em 70%). O cálculo é feito separadamente em cada município: `Math.floor(tropasLocais * percentagem / 100)`. O painel mostra, por origem, tropas disponíveis, enviadas e a reserva que fica a defender o município, além da previsão tática, exposição defensiva, eficiência e comparação entre modos.
6. Carrega em **ATACAR** para executar imediatamente o plano atual. Não existe um ecrã de revisão ou uma segunda confirmação; o motor volta a validar o alvo, as origens elegíveis, as tropas e os arredondamentos imediatamente antes de gastar tropas.
7. Se a força enviada superar a defesa, conquistas o município e os sobreviventes passam para a nova guarnição. Se for igual ou inferior, o ataque é repelido: perdes as tropas enviadas e os defensores mantêm o município.
8. Antes de iniciar, escolhe a dificuldade **Fácil**, **Normal** ou **Difícil** (por defeito: Normal). A dificuldade fica visível durante a partida e altera a cadência de decisões, o número de facções processadas por ciclo, o intervalo de compromisso e a coordenação de tropas locais. **Fácil:** adversários começam com 20–35 tropas por município (em vez de 40–60), decisões mais lentas e compromisso de 40–60%. **Normal:** início padrão, ritmo normal, compromisso de 65–85% e prioridade regional. **Difícil:** início padrão, decisões mais rápidas, compromisso de 85–100% e maior prioridade para completar NUTS III e pressionar o jogador. Em todos os níveis, a IA usa Individual quando o município mais forte consegue vencer; caso contrário, usa Combinado com todos os municípios elegíveis. Nenhum nível recebe regeneração ou capacidade extra; Difícil não recebe tropas iniciais adicionais. Em Fácil, a IA melhora o limite de um município assim que tem 80 tropas. Em Normal e Difícil só o faz com tropas excedentes: município cheio, sem vizinhos de outras facções e sem vizinhos aliados por reforçar.

## Painel do município
Tocar (ou clicar) em qualquer município, teu ou inimigo, abre um painel com cinco separadores: **Resumo**, **Economia**, **Militar**, **Defesa** e **Região**. Todos os números vêm diretamente do motor do jogo (`window.PBR`, definido em `game.js`); `dashboard.js` só apresenta e pede ações ao motor.

- **Pontos = tropas.** Cada município tem um único valor de tropas (limite inicial 100) que serve de defesa *e* de força de ataque. Regenera à taxa local base de +1/s. Quando a facção controla todos os municípios da NUTS III desse município, cada município dessa região recebe mais +1/s (bónus regional local de +100% sobre a base). A regeneração resultante é multiplicada pela saturação da facção (`1 + proporção de municípios no limite`). O painel mostra a decomposição exata: base, bónus NUTS III, contribuição da saturação, outros bónus e total, todos provenientes da mesma função do motor. Não existe uma reserva militar global.
- **Ataques e inteligência tática.** O painel exclusivo de ataque compara **Individual** (só o município elegível mais forte; empate exato resolvido aleatoriamente e mantido estável durante a previsão) com **Combinado** (todos os municípios elegíveis automaticamente). O compromisso de 10–100% é aplicado separadamente e arredondado para baixo em cada origem. No próprio painel de ataque, mostra força disponível/comprometida/restante, defesa exata do motor, resultado determinístico, sobreviventes ou perdas, exposição defensiva por município (SEGURA, EXPOSTA, CRÍTICA ou SEM DEFESA), eficiência e comparação entre modos. A eficiência é informativa e nunca altera nem bloqueia o combate. Ao tocar em **ATACAR**, o motor volta a validar o alvo, a lista de origens, o município individual mais forte, as tropas e os arredondamentos imediatamente antes de gastar tropas. O combate mantém a regra original: só há conquista se a força comprometida for estritamente superior à defesa.
- **Melhoria manual do limite.** No dashboard de um município teu, a ação **Aumentar capacidade militar** fica visível mesmo quando o painel móvel está recolhido. A confirmação sacrifica 80 tropas locais e aumenta permanentemente o limite desse município em +1. A ação não aparece em municípios inimigos; a IA continua a melhorar automaticamente os seus próprios municípios.
- **Regeneração por saturação da facção.** O motor calcula a proporção de municípios da facção que já estão no respetivo limite: `multiplicador = 1 + (municípios no limite / municípios da facção)`. Assim, 25%, 50%, 75% e 100% no limite correspondem a ×1,25, ×1,50, ×1,75 e ×2,00. Só municípios da mesma facção abaixo do seu próprio limite recebem a aceleração; a capacidade individual continua a ser respeitada. O bónus NUTS III existente também é aplicado antes do multiplicador.
- O dashboard mostra a saturação da facção, o multiplicador ativo, a força local e a capacidade atual. No separador Militar também apresenta o número de NUTS III completas, a lista de regiões completas e o progresso em todas as regiões incompletas. O bónus regional mantém o comportamento existente: +1/s apenas nos municípios da região totalmente conquistada; não é um bónus global cumulativo aplicado a todos os municípios da facção. Não existe uma reserva militar global.
- **Mapa.** O município selecionado ganha um contorno dourado; passar o rato mostra tropas, limite e regeneração. Fechar o painel não mexe no mapa.

## Rotas marítimas
Definidas em `data/sea-routes.json` e válidas nos dois sentidos, para o jogador e para o computador. Seguem os trajetos mais curtos de costa a costa, e um município pode ter mais do que uma rota:
- Continente: Vila do Bispo – Porto Santo e Sintra – Nordeste.
- Madeira: Machico – Porto Santo.
- Madeira – Açores: Calheta (Madeira) – Vila do Porto.
- Açores: Vila do Porto – Povoação, Ponta Delgada – Angra do Heroísmo, Angra do Heroísmo – Calheta (São Jorge), Santa Cruz da Graciosa – Velas, Calheta – Lajes do Pico, Madalena – Horta, Horta – Santa Cruz das Flores e Santa Cruz das Flores – Corvo.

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


## Diplomacia

Durante a campanha, abre **Diplomacia** no topo (desktop) ou na barra inferior (telemóvel) para consultar as relações com as restantes facções e negociar.

- As relações variam entre -100 e +100: Hostil, Desfavorável, Neutro, Amigável e Aliado.
- **Pacto de não-agressão:** 180 segundos de jogo.
- **Aliança militar:** 240 segundos de jogo. Não partilha tropas nem altera o controlo de unidades.
- **Tratado de paz:** 180 segundos de jogo e só pode ser proposto durante uma guerra.
- Os acordos bloqueiam ataques entre as duas facções, mas não impedem ataques a terceiros.
- A IA pode propor, aceitar, recusar e, perante uma ameaça estratégica séria, quebrar acordos.
- Em Normal e Difícil, a IA não propõe nem assina entre si pactos que a deixem sem ninguém para atacar; numa guerra, o lado mais forte recusa a paz nesse caso.
- Quebrar um acordo reduz a reputação; atacar a antiga facção aliada pouco depois provoca uma penalização adicional e reação diplomática das restantes facções.
- Os tratados usam o relógio da campanha: a pausa suspende a contagem e a velocidade altera-a.
- A campanha é guardada automaticamente no navegador e restaurada em pausa após recarregar a página. O estado diplomático acompanha a gravação.

A diplomacia altera elegibilidade de ataques e decisões estratégicas, mas não altera as fórmulas de ataque, defesa, regeneração, capacidade ou conquista.

## Recursos geológicos
Cada município tem uma rocha predominante de sete grupos: Granitos, Calcários, Basaltos, Areias, Gabros, Xistos e Sienitos. **A classificação atual é uma estimativa** (`data/geology_estimates.json`), ainda por confirmar com o LNEG.

- **Monopólio:** controlar todos os municípios de um grupo dá +10% de regeneração militar nos municípios da facção. Vários monopólios não acumulam. Vale para o jogador e para a IA e perde-se logo que um município muda de dono. Valores em `CONFIG`, no topo de `geology.js`.
- **Mapa geológico e painel:** botão **Mapa geológico** no mapa e **Monopólios geológicos** no centro de operações.
- **IA:** em Normal e Difícil dá prioridade a completar e a quebrar monopólios; as regras de ataque e diplomacia não mudam.

Revisão em `docs/GEOLOGICAL_RESOURCES_REVIEW.md` e `docs/geological-resources-review.csv`; base em `data/geological_resources.json`.

Para classificar, descarrega a geologia do LNEG em GeoJSON e corre:
```
pip install shapely pyproj
python3 tools/build_geology.py --geology geologia.geojson --unit-field CAMPO --list-units   # unidades a classificar
python3 tools/build_geology.py --geology geologia.geojson                                   # depois de preencher o mapeamento
```
Cada unidade é atribuída em `data/geology_lithology_mapping.json`, por exemplo `"NOME": {"group": "schist", "reason": "..."}` (`"group": null` se não couber em nenhum dos sete), e `"unit_field": "CAMPO"`.


## Especialização agrícola

O mapa **Agricultura** está preenchido para os 308 municípios com uma especialização agrícola dominante de jogo, agrupada em Cereais, Hortícolas, Fruticultura, Vinha/Uvas, Azeitona, Frutos secos e Outras culturas. A atribuição usa a região NUTS III como base e exceções locais para áreas com especialização reconhecida.

**Importante:** esta camada é qualitativa e serve para exploração territorial e monopólios. Não apresenta toneladas nem pretende ser uma estatística oficial por município. Os valores quantitativos permanecem nulos para evitar fabricar produção. O indicador PORDATA 972 (INE/PORDATA) foi consultado para definir os grupos de culturas; a tabela municipal dinâmica não foi extraída nesta implementação: https://www.pordata.pt/municipios/producao%2Bdas%2Bprincipais%2Bculturas%2Bagricolas-972-6762

Cada município tem uma única especialização dominante. Controlar todos os municípios dessa categoria ativa o monopólio agrícola e o bónus de regeneração já existente no motor. A classificação pode ser substituída por observações INE/PORDATA quando a tabela municipal completa estiver disponível para importação.
