# Revisão dos recursos geológicos

> Gerado por `tools/build_geology.py`. Não editar à mão.

**Atenção: 308 municípios têm uma ESTIMATIVA de conhecimento geral, não uma medição.** Não foram calculadas áreas nem unidades geológicas. Ver `data/geology_estimates.json`.

## Resumo

- Municípios na base: 308
- Municípios com recurso atribuído: 308 (estimados: 308; medidos com LNEG: 0)
- Municípios que requerem revisão manual: 308

| Grupo | ID | Municípios |
|---|---|---|
| Granitos | `granite` | 103 |
| Calcários | `limestone` | 35 |
| Basaltos | `basalt` | 31 |
| Areias | `sand` | 58 |
| Gabros | `gabbro` | 2 |
| Xistos | `schist` | 78 |
| Sienitos | `syenite` | 1 |

## Fonte e metodologia

- Geologia: LNEG, Dados harmonizados da Carta Geológica de Portugal 1:200 000 (CC BY 4.0), via https://ogcapi.lneg.pt (continente).
- Limites: `data/portugal-municipalities.geojson` (CAOP).
- Ficheiros usados nesta geração: nenhum.
- Áreas calculadas em EPSG:3035 (áreas iguais); percentagens sobre a área do município.
- Cada unidade geológica é atribuída a um grupo, ou deixada fora, em `data/geology_lithology_mapping.json`, com justificação. Unidades ausentes contam como não classificadas.
- Areias: apenas depósitos arenosos não consolidados; arenitos consolidados não entram.
- Sem recurso atribuído se os dados cobrirem menos de 50% do município.
- Confiança baixa: cobertura de dados < 95%, grupo predominante < 50%, diferença para o segundo < 10 pontos, ou área não classificada > 20% (ou maior que o predominante).

## Municípios

| DICO | Município | Predominante | Secundário | Unidade original | Confiança | Motivos de revisão |
|---|---|---|---|---|---|---|
| 0101 | ÁGUEDA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0102 | ALBERGARIA-A-VELHA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0103 | ANADIA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0104 | AROUCA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0105 | AVEIRO | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0106 | CASTELO DE PAIVA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0107 | ESPINHO | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0108 | ESTARREJA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0109 | SANTA MARIA DA FEIRA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0110 | ÍLHAVO | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0111 | MEALHADA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0112 | MURTOSA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0113 | OLIVEIRA DE AZEMÉIS | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0114 | OLIVEIRA DO BAIRRO | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0115 | OVAR | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0116 | SÃO JOÃO DA MADEIRA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0117 | SEVER DO VOUGA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0118 | VAGOS | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0119 | VALE DE CAMBRA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0201 | ALJUSTREL | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0202 | ALMODÔVAR | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0203 | ALVITO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0204 | BARRANCOS | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0205 | BEJA | Gabros | — | — | estimated | estimativa por confirmar com o LNEG |
| 0206 | CASTRO VERDE | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0207 | CUBA | Gabros | — | — | estimated | estimativa por confirmar com o LNEG |
| 0208 | FERREIRA DO ALENTEJO | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0209 | MÉRTOLA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0210 | MOURA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0211 | ODEMIRA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0212 | OURIQUE | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0213 | SERPA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0214 | VIDIGUEIRA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0301 | AMARES | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0302 | BARCELOS | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0303 | BRAGA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0304 | CABECEIRAS DE BASTO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0305 | CELORICO DE BASTO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0306 | ESPOSENDE | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0307 | FAFE | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0308 | GUIMARÃES | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0309 | PÓVOA DE LANHOSO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0310 | TERRAS DE BOURO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0311 | VIEIRA DO MINHO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0312 | VILA NOVA DE FAMALICÃO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0313 | VILA VERDE | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0314 | VIZELA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0401 | ALFÂNDEGA DA FÉ | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0402 | BRAGANÇA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0403 | CARRAZEDA DE ANSIÃES | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0404 | FREIXO DE ESPADA À CINTA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0405 | MACEDO DE CAVALEIROS | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0406 | MIRANDA DO DOURO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0407 | MIRANDELA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0408 | MOGADOURO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0409 | TORRE DE MONCORVO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0410 | VILA FLOR | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0411 | VIMIOSO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0412 | VINHAIS | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0501 | BELMONTE | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0502 | CASTELO BRANCO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0503 | COVILHÃ | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0504 | FUNDÃO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0505 | IDANHA-A-NOVA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0506 | OLEIROS | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0507 | PENAMACOR | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0508 | PROENÇA-A-NOVA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0509 | SERTÃ | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0510 | VILA DE REI | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0511 | VILA VELHA DE RÓDÃO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0601 | ARGANIL | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0602 | CANTANHEDE | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0603 | COIMBRA | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 0604 | CONDEIXA-A-NOVA | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 0605 | FIGUEIRA DA FOZ | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0606 | GÓIS | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0607 | LOUSÃ | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0608 | MIRA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0609 | MIRANDA DO CORVO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0610 | MONTEMOR-O-VELHO | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0611 | OLIVEIRA DO HOSPITAL | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0612 | PAMPILHOSA DA SERRA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0613 | PENACOVA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0614 | PENELA | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 0615 | SOURE | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0616 | TÁBUA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0617 | VILA NOVA DE POIARES | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0701 | ALANDROAL | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0702 | ARRAIOLOS | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0703 | BORBA | Calcários | — | — | estimated | estimativa por confirmar com o LNEG; Inclui mármores (agrupados em Calcários) |
| 0704 | ESTREMOZ | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0705 | ÉVORA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0706 | MONTEMOR-O-NOVO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0707 | MORA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0708 | MOURÃO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0709 | PORTEL | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0710 | REDONDO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0711 | REGUENGOS DE MONSARAZ | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0712 | VENDAS NOVAS | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0713 | VIANA DO ALENTEJO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0714 | VILA VIÇOSA | Calcários | — | — | estimated | estimativa por confirmar com o LNEG; Inclui mármores (agrupados em Calcários) |
| 0801 | ALBUFEIRA | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 0802 | ALCOUTIM | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0803 | ALJEZUR | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0804 | CASTRO MARIM | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0805 | FARO | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0806 | LAGOA | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 0807 | LAGOS | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 0808 | LOULÉ | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 0809 | MONCHIQUE | Sienitos | Xistos | — | estimated | estimativa por confirmar com o LNEG; Exceção de jogo: o maciço sienítico não é o maior em área (predomina o xisto); atribuído a Sienitos para o grupo existir |
| 0810 | OLHÃO | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0811 | PORTIMÃO | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 0812 | SÃO BRÁS DE ALPORTEL | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 0813 | SILVES | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0814 | TAVIRA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0815 | VILA DO BISPO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0816 | VILA REAL DE SANTO ANTÓNIO | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 0901 | AGUIAR DA BEIRA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0902 | ALMEIDA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0903 | CELORICO DA BEIRA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0904 | FIGUEIRA DE CASTELO RODRIGO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0905 | FORNOS DE ALGODRES | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0906 | GOUVEIA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0907 | GUARDA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0908 | MANTEIGAS | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0909 | MÊDA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0910 | PINHEL | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0911 | SABUGAL | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0912 | SEIA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0913 | TRANCOSO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 0914 | VILA NOVA DE FOZ CÔA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1001 | ALCOBAÇA | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1002 | ALVAIÁZERE | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1003 | ANSIÃO | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1004 | BATALHA | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1005 | BOMBARRAL | Calcários | — | — | estimated | estimativa por confirmar com o LNEG; Domínio de arenitos e argilitos consolidados, fora dos sete grupos |
| 1006 | CALDAS DA RAINHA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1007 | CASTANHEIRA DE PÊRA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1008 | FIGUEIRÓ DOS VINHOS | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1009 | LEIRIA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1010 | MARINHA GRANDE | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1011 | NAZARÉ | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1012 | ÓBIDOS | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1013 | PEDRÓGÃO GRANDE | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1014 | PENICHE | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1015 | POMBAL | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1016 | PORTO DE MÓS | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1101 | ALENQUER | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1102 | ARRUDA DOS VINHOS | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1103 | AZAMBUJA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1104 | CADAVAL | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1105 | CASCAIS | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1106 | LISBOA | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1107 | LOURES | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1108 | LOURINHÃ | Calcários | — | — | estimated | estimativa por confirmar com o LNEG; Domínio de arenitos e argilitos consolidados, fora dos sete grupos |
| 1109 | MAFRA | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1110 | OEIRAS | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1111 | SINTRA | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1112 | SOBRAL DE MONTE AGRAÇO | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1113 | TORRES VEDRAS | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1114 | VILA FRANCA DE XIRA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1115 | AMADORA | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1116 | ODIVELAS | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1201 | ALTER DO CHÃO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1202 | ARRONCHES | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1203 | AVIS | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1204 | CAMPO MAIOR | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1205 | CASTELO DE VIDE | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1206 | CRATO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1207 | ELVAS | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1208 | FRONTEIRA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1209 | GAVIÃO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1210 | MARVÃO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1211 | MONFORTE | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1212 | NISA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1213 | PONTE DE SOR | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1214 | PORTALEGRE | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1215 | SOUSEL | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1301 | AMARANTE | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1302 | BAIÃO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1303 | FELGUEIRAS | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1304 | GONDOMAR | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1305 | LOUSADA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1306 | MAIA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1307 | MARCO DE CANAVESES | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1308 | MATOSINHOS | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1309 | PAÇOS DE FERREIRA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1310 | PAREDES | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1311 | PENAFIEL | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1312 | PORTO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1313 | PÓVOA DE VARZIM | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1314 | SANTO TIRSO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1315 | VALONGO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1316 | VILA DO CONDE | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1317 | VILA NOVA DE GAIA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1318 | TROFA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1401 | ABRANTES | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1402 | ALCANENA | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1403 | ALMEIRIM | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1404 | ALPIARÇA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1405 | BENAVENTE | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1406 | CARTAXO | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1407 | CHAMUSCA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1408 | CONSTÂNCIA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1409 | CORUCHE | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1410 | ENTRONCAMENTO | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1411 | FERREIRA DO ZÊZERE | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1412 | GOLEGÃ | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1413 | MAÇÃO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1414 | RIO MAIOR | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1415 | SALVATERRA DE MAGOS | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1416 | SANTARÉM | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1417 | SARDOAL | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1418 | TOMAR | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1419 | TORRES NOVAS | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1420 | VILA NOVA DA BARQUINHA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1421 | OURÉM | Calcários | — | — | estimated | estimativa por confirmar com o LNEG |
| 1501 | ALCÁCER DO SAL | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1502 | ALCOCHETE | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1503 | ALMADA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1504 | BARREIRO | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1505 | GRÂNDOLA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1506 | MOITA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1507 | MONTIJO | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1508 | PALMELA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1509 | SANTIAGO DO CACÉM | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1510 | SEIXAL | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1511 | SESIMBRA | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1512 | SETÚBAL | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1513 | SINES | Areias | — | — | estimated | estimativa por confirmar com o LNEG |
| 1601 | ARCOS DE VALDEVEZ | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1602 | CAMINHA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1603 | MELGAÇO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1604 | MONÇÃO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1605 | PAREDES DE COURA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1606 | PONTE DA BARCA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1607 | PONTE DE LIMA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1608 | VALENÇA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1609 | VIANA DO CASTELO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1610 | VILA NOVA DE CERVEIRA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1701 | ALIJÓ | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1702 | BOTICAS | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1703 | CHAVES | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1704 | MESÃO FRIO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1705 | MONDIM DE BASTO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1706 | MONTALEGRE | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1707 | MURÇA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1708 | PESO DA RÉGUA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1709 | RIBEIRA DE PENA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1710 | SABROSA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1711 | SANTA MARTA DE PENAGUIÃO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1712 | VALPAÇOS | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1713 | VILA POUCA DE AGUIAR | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1714 | VILA REAL | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1801 | ARMAMAR | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1802 | CARREGAL DO SAL | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1803 | CASTRO DAIRE | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1804 | CINFÃES | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1805 | LAMEGO | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1806 | MANGUALDE | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1807 | MOIMENTA DA BEIRA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1808 | MORTÁGUA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1809 | NELAS | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1810 | OLIVEIRA DE FRADES | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1811 | PENALVA DO CASTELO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1812 | PENEDONO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1813 | RESENDE | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1814 | SANTA COMBA DÃO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1815 | SÃO JOÃO DA PESQUEIRA | Xistos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1816 | SÃO PEDRO DO SUL | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1817 | SÁTÃO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1818 | SERNANCELHE | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1819 | TABUAÇO | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1820 | TAROUCA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1821 | TONDELA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1822 | VILA NOVA DE PAIVA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1823 | VISEU | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 1824 | VOUZELA | Granitos | — | — | estimated | estimativa por confirmar com o LNEG |
| 3101 | Calheta | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 3102 | Câmara de Lobos | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 3103 | Funchal | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 3104 | Machico | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 3105 | Ponta do Sol | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 3106 | Porto Moniz | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 3107 | Ribeira Brava | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 3108 | Santa Cruz | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 3109 | Santana | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 3110 | São Vicente | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 3201 | Porto Santo | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4101 | Vila do Porto | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4201 | Lagoa | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4202 | Nordeste | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4203 | Ponta Delgada | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4204 | Povoação | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4205 | Ribeira Grande | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4206 | Vila Franca do Campo | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4301 | Angra do Heroísmo | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4302 | Praia da Vitória | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4401 | Santa Cruz da Graciosa | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4501 | Calheta | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4502 | Velas | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4601 | Lajes do Pico | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4602 | Madalena | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4603 | São Roque do Pico | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4701 | Horta | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4801 | Lajes das Flores | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4802 | Santa Cruz das Flores | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
| 4901 | Corvo | Basaltos | — | — | estimated | estimativa por confirmar com o LNEG |
