# Revisão dos recursos geológicos

> Gerado por `tools/build_geology.py`. Não editar à mão.

**Estado: nenhum município classificado.** Os polígonos geológicos do LNEG ainda não foram fornecidos; nenhum valor foi estimado ou inventado.

## Resumo

- Municípios na base: 308
- Municípios classificados: 0
- Municípios que requerem revisão manual: 308

| Grupo | ID | Municípios |
|---|---|---|
| Granitos | `granite` | 0 |
| Calcários | `limestone` | 0 |
| Basaltos | `basalt` | 0 |
| Areias | `sand` | 0 |
| Gabros | `gabbro` | 0 |
| Xistos | `schist` | 0 |
| Sienitos | `syenite` | 0 |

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
| 0101 | ÁGUEDA | — | — | — | pending | sem dados geológicos |
| 0102 | ALBERGARIA-A-VELHA | — | — | — | pending | sem dados geológicos |
| 0103 | ANADIA | — | — | — | pending | sem dados geológicos |
| 0104 | AROUCA | — | — | — | pending | sem dados geológicos |
| 0105 | AVEIRO | — | — | — | pending | sem dados geológicos |
| 0106 | CASTELO DE PAIVA | — | — | — | pending | sem dados geológicos |
| 0107 | ESPINHO | — | — | — | pending | sem dados geológicos |
| 0108 | ESTARREJA | — | — | — | pending | sem dados geológicos |
| 0109 | SANTA MARIA DA FEIRA | — | — | — | pending | sem dados geológicos |
| 0110 | ÍLHAVO | — | — | — | pending | sem dados geológicos |
| 0111 | MEALHADA | — | — | — | pending | sem dados geológicos |
| 0112 | MURTOSA | — | — | — | pending | sem dados geológicos |
| 0113 | OLIVEIRA DE AZEMÉIS | — | — | — | pending | sem dados geológicos |
| 0114 | OLIVEIRA DO BAIRRO | — | — | — | pending | sem dados geológicos |
| 0115 | OVAR | — | — | — | pending | sem dados geológicos |
| 0116 | SÃO JOÃO DA MADEIRA | — | — | — | pending | sem dados geológicos |
| 0117 | SEVER DO VOUGA | — | — | — | pending | sem dados geológicos |
| 0118 | VAGOS | — | — | — | pending | sem dados geológicos |
| 0119 | VALE DE CAMBRA | — | — | — | pending | sem dados geológicos |
| 0201 | ALJUSTREL | — | — | — | pending | sem dados geológicos |
| 0202 | ALMODÔVAR | — | — | — | pending | sem dados geológicos |
| 0203 | ALVITO | — | — | — | pending | sem dados geológicos |
| 0204 | BARRANCOS | — | — | — | pending | sem dados geológicos |
| 0205 | BEJA | — | — | — | pending | sem dados geológicos |
| 0206 | CASTRO VERDE | — | — | — | pending | sem dados geológicos |
| 0207 | CUBA | — | — | — | pending | sem dados geológicos |
| 0208 | FERREIRA DO ALENTEJO | — | — | — | pending | sem dados geológicos |
| 0209 | MÉRTOLA | — | — | — | pending | sem dados geológicos |
| 0210 | MOURA | — | — | — | pending | sem dados geológicos |
| 0211 | ODEMIRA | — | — | — | pending | sem dados geológicos |
| 0212 | OURIQUE | — | — | — | pending | sem dados geológicos |
| 0213 | SERPA | — | — | — | pending | sem dados geológicos |
| 0214 | VIDIGUEIRA | — | — | — | pending | sem dados geológicos |
| 0301 | AMARES | — | — | — | pending | sem dados geológicos |
| 0302 | BARCELOS | — | — | — | pending | sem dados geológicos |
| 0303 | BRAGA | — | — | — | pending | sem dados geológicos |
| 0304 | CABECEIRAS DE BASTO | — | — | — | pending | sem dados geológicos |
| 0305 | CELORICO DE BASTO | — | — | — | pending | sem dados geológicos |
| 0306 | ESPOSENDE | — | — | — | pending | sem dados geológicos |
| 0307 | FAFE | — | — | — | pending | sem dados geológicos |
| 0308 | GUIMARÃES | — | — | — | pending | sem dados geológicos |
| 0309 | PÓVOA DE LANHOSO | — | — | — | pending | sem dados geológicos |
| 0310 | TERRAS DE BOURO | — | — | — | pending | sem dados geológicos |
| 0311 | VIEIRA DO MINHO | — | — | — | pending | sem dados geológicos |
| 0312 | VILA NOVA DE FAMALICÃO | — | — | — | pending | sem dados geológicos |
| 0313 | VILA VERDE | — | — | — | pending | sem dados geológicos |
| 0314 | VIZELA | — | — | — | pending | sem dados geológicos |
| 0401 | ALFÂNDEGA DA FÉ | — | — | — | pending | sem dados geológicos |
| 0402 | BRAGANÇA | — | — | — | pending | sem dados geológicos |
| 0403 | CARRAZEDA DE ANSIÃES | — | — | — | pending | sem dados geológicos |
| 0404 | FREIXO DE ESPADA À CINTA | — | — | — | pending | sem dados geológicos |
| 0405 | MACEDO DE CAVALEIROS | — | — | — | pending | sem dados geológicos |
| 0406 | MIRANDA DO DOURO | — | — | — | pending | sem dados geológicos |
| 0407 | MIRANDELA | — | — | — | pending | sem dados geológicos |
| 0408 | MOGADOURO | — | — | — | pending | sem dados geológicos |
| 0409 | TORRE DE MONCORVO | — | — | — | pending | sem dados geológicos |
| 0410 | VILA FLOR | — | — | — | pending | sem dados geológicos |
| 0411 | VIMIOSO | — | — | — | pending | sem dados geológicos |
| 0412 | VINHAIS | — | — | — | pending | sem dados geológicos |
| 0501 | BELMONTE | — | — | — | pending | sem dados geológicos |
| 0502 | CASTELO BRANCO | — | — | — | pending | sem dados geológicos |
| 0503 | COVILHÃ | — | — | — | pending | sem dados geológicos |
| 0504 | FUNDÃO | — | — | — | pending | sem dados geológicos |
| 0505 | IDANHA-A-NOVA | — | — | — | pending | sem dados geológicos |
| 0506 | OLEIROS | — | — | — | pending | sem dados geológicos |
| 0507 | PENAMACOR | — | — | — | pending | sem dados geológicos |
| 0508 | PROENÇA-A-NOVA | — | — | — | pending | sem dados geológicos |
| 0509 | SERTÃ | — | — | — | pending | sem dados geológicos |
| 0510 | VILA DE REI | — | — | — | pending | sem dados geológicos |
| 0511 | VILA VELHA DE RÓDÃO | — | — | — | pending | sem dados geológicos |
| 0601 | ARGANIL | — | — | — | pending | sem dados geológicos |
| 0602 | CANTANHEDE | — | — | — | pending | sem dados geológicos |
| 0603 | COIMBRA | — | — | — | pending | sem dados geológicos |
| 0604 | CONDEIXA-A-NOVA | — | — | — | pending | sem dados geológicos |
| 0605 | FIGUEIRA DA FOZ | — | — | — | pending | sem dados geológicos |
| 0606 | GÓIS | — | — | — | pending | sem dados geológicos |
| 0607 | LOUSÃ | — | — | — | pending | sem dados geológicos |
| 0608 | MIRA | — | — | — | pending | sem dados geológicos |
| 0609 | MIRANDA DO CORVO | — | — | — | pending | sem dados geológicos |
| 0610 | MONTEMOR-O-VELHO | — | — | — | pending | sem dados geológicos |
| 0611 | OLIVEIRA DO HOSPITAL | — | — | — | pending | sem dados geológicos |
| 0612 | PAMPILHOSA DA SERRA | — | — | — | pending | sem dados geológicos |
| 0613 | PENACOVA | — | — | — | pending | sem dados geológicos |
| 0614 | PENELA | — | — | — | pending | sem dados geológicos |
| 0615 | SOURE | — | — | — | pending | sem dados geológicos |
| 0616 | TÁBUA | — | — | — | pending | sem dados geológicos |
| 0617 | VILA NOVA DE POIARES | — | — | — | pending | sem dados geológicos |
| 0701 | ALANDROAL | — | — | — | pending | sem dados geológicos |
| 0702 | ARRAIOLOS | — | — | — | pending | sem dados geológicos |
| 0703 | BORBA | — | — | — | pending | sem dados geológicos |
| 0704 | ESTREMOZ | — | — | — | pending | sem dados geológicos |
| 0705 | ÉVORA | — | — | — | pending | sem dados geológicos |
| 0706 | MONTEMOR-O-NOVO | — | — | — | pending | sem dados geológicos |
| 0707 | MORA | — | — | — | pending | sem dados geológicos |
| 0708 | MOURÃO | — | — | — | pending | sem dados geológicos |
| 0709 | PORTEL | — | — | — | pending | sem dados geológicos |
| 0710 | REDONDO | — | — | — | pending | sem dados geológicos |
| 0711 | REGUENGOS DE MONSARAZ | — | — | — | pending | sem dados geológicos |
| 0712 | VENDAS NOVAS | — | — | — | pending | sem dados geológicos |
| 0713 | VIANA DO ALENTEJO | — | — | — | pending | sem dados geológicos |
| 0714 | VILA VIÇOSA | — | — | — | pending | sem dados geológicos |
| 0801 | ALBUFEIRA | — | — | — | pending | sem dados geológicos |
| 0802 | ALCOUTIM | — | — | — | pending | sem dados geológicos |
| 0803 | ALJEZUR | — | — | — | pending | sem dados geológicos |
| 0804 | CASTRO MARIM | — | — | — | pending | sem dados geológicos |
| 0805 | FARO | — | — | — | pending | sem dados geológicos |
| 0806 | LAGOA | — | — | — | pending | sem dados geológicos |
| 0807 | LAGOS | — | — | — | pending | sem dados geológicos |
| 0808 | LOULÉ | — | — | — | pending | sem dados geológicos |
| 0809 | MONCHIQUE | — | — | — | pending | sem dados geológicos |
| 0810 | OLHÃO | — | — | — | pending | sem dados geológicos |
| 0811 | PORTIMÃO | — | — | — | pending | sem dados geológicos |
| 0812 | SÃO BRÁS DE ALPORTEL | — | — | — | pending | sem dados geológicos |
| 0813 | SILVES | — | — | — | pending | sem dados geológicos |
| 0814 | TAVIRA | — | — | — | pending | sem dados geológicos |
| 0815 | VILA DO BISPO | — | — | — | pending | sem dados geológicos |
| 0816 | VILA REAL DE SANTO ANTÓNIO | — | — | — | pending | sem dados geológicos |
| 0901 | AGUIAR DA BEIRA | — | — | — | pending | sem dados geológicos |
| 0902 | ALMEIDA | — | — | — | pending | sem dados geológicos |
| 0903 | CELORICO DA BEIRA | — | — | — | pending | sem dados geológicos |
| 0904 | FIGUEIRA DE CASTELO RODRIGO | — | — | — | pending | sem dados geológicos |
| 0905 | FORNOS DE ALGODRES | — | — | — | pending | sem dados geológicos |
| 0906 | GOUVEIA | — | — | — | pending | sem dados geológicos |
| 0907 | GUARDA | — | — | — | pending | sem dados geológicos |
| 0908 | MANTEIGAS | — | — | — | pending | sem dados geológicos |
| 0909 | MÊDA | — | — | — | pending | sem dados geológicos |
| 0910 | PINHEL | — | — | — | pending | sem dados geológicos |
| 0911 | SABUGAL | — | — | — | pending | sem dados geológicos |
| 0912 | SEIA | — | — | — | pending | sem dados geológicos |
| 0913 | TRANCOSO | — | — | — | pending | sem dados geológicos |
| 0914 | VILA NOVA DE FOZ CÔA | — | — | — | pending | sem dados geológicos |
| 1001 | ALCOBAÇA | — | — | — | pending | sem dados geológicos |
| 1002 | ALVAIÁZERE | — | — | — | pending | sem dados geológicos |
| 1003 | ANSIÃO | — | — | — | pending | sem dados geológicos |
| 1004 | BATALHA | — | — | — | pending | sem dados geológicos |
| 1005 | BOMBARRAL | — | — | — | pending | sem dados geológicos |
| 1006 | CALDAS DA RAINHA | — | — | — | pending | sem dados geológicos |
| 1007 | CASTANHEIRA DE PÊRA | — | — | — | pending | sem dados geológicos |
| 1008 | FIGUEIRÓ DOS VINHOS | — | — | — | pending | sem dados geológicos |
| 1009 | LEIRIA | — | — | — | pending | sem dados geológicos |
| 1010 | MARINHA GRANDE | — | — | — | pending | sem dados geológicos |
| 1011 | NAZARÉ | — | — | — | pending | sem dados geológicos |
| 1012 | ÓBIDOS | — | — | — | pending | sem dados geológicos |
| 1013 | PEDRÓGÃO GRANDE | — | — | — | pending | sem dados geológicos |
| 1014 | PENICHE | — | — | — | pending | sem dados geológicos |
| 1015 | POMBAL | — | — | — | pending | sem dados geológicos |
| 1016 | PORTO DE MÓS | — | — | — | pending | sem dados geológicos |
| 1101 | ALENQUER | — | — | — | pending | sem dados geológicos |
| 1102 | ARRUDA DOS VINHOS | — | — | — | pending | sem dados geológicos |
| 1103 | AZAMBUJA | — | — | — | pending | sem dados geológicos |
| 1104 | CADAVAL | — | — | — | pending | sem dados geológicos |
| 1105 | CASCAIS | — | — | — | pending | sem dados geológicos |
| 1106 | LISBOA | — | — | — | pending | sem dados geológicos |
| 1107 | LOURES | — | — | — | pending | sem dados geológicos |
| 1108 | LOURINHÃ | — | — | — | pending | sem dados geológicos |
| 1109 | MAFRA | — | — | — | pending | sem dados geológicos |
| 1110 | OEIRAS | — | — | — | pending | sem dados geológicos |
| 1111 | SINTRA | — | — | — | pending | sem dados geológicos |
| 1112 | SOBRAL DE MONTE AGRAÇO | — | — | — | pending | sem dados geológicos |
| 1113 | TORRES VEDRAS | — | — | — | pending | sem dados geológicos |
| 1114 | VILA FRANCA DE XIRA | — | — | — | pending | sem dados geológicos |
| 1115 | AMADORA | — | — | — | pending | sem dados geológicos |
| 1116 | ODIVELAS | — | — | — | pending | sem dados geológicos |
| 1201 | ALTER DO CHÃO | — | — | — | pending | sem dados geológicos |
| 1202 | ARRONCHES | — | — | — | pending | sem dados geológicos |
| 1203 | AVIS | — | — | — | pending | sem dados geológicos |
| 1204 | CAMPO MAIOR | — | — | — | pending | sem dados geológicos |
| 1205 | CASTELO DE VIDE | — | — | — | pending | sem dados geológicos |
| 1206 | CRATO | — | — | — | pending | sem dados geológicos |
| 1207 | ELVAS | — | — | — | pending | sem dados geológicos |
| 1208 | FRONTEIRA | — | — | — | pending | sem dados geológicos |
| 1209 | GAVIÃO | — | — | — | pending | sem dados geológicos |
| 1210 | MARVÃO | — | — | — | pending | sem dados geológicos |
| 1211 | MONFORTE | — | — | — | pending | sem dados geológicos |
| 1212 | NISA | — | — | — | pending | sem dados geológicos |
| 1213 | PONTE DE SOR | — | — | — | pending | sem dados geológicos |
| 1214 | PORTALEGRE | — | — | — | pending | sem dados geológicos |
| 1215 | SOUSEL | — | — | — | pending | sem dados geológicos |
| 1301 | AMARANTE | — | — | — | pending | sem dados geológicos |
| 1302 | BAIÃO | — | — | — | pending | sem dados geológicos |
| 1303 | FELGUEIRAS | — | — | — | pending | sem dados geológicos |
| 1304 | GONDOMAR | — | — | — | pending | sem dados geológicos |
| 1305 | LOUSADA | — | — | — | pending | sem dados geológicos |
| 1306 | MAIA | — | — | — | pending | sem dados geológicos |
| 1307 | MARCO DE CANAVESES | — | — | — | pending | sem dados geológicos |
| 1308 | MATOSINHOS | — | — | — | pending | sem dados geológicos |
| 1309 | PAÇOS DE FERREIRA | — | — | — | pending | sem dados geológicos |
| 1310 | PAREDES | — | — | — | pending | sem dados geológicos |
| 1311 | PENAFIEL | — | — | — | pending | sem dados geológicos |
| 1312 | PORTO | — | — | — | pending | sem dados geológicos |
| 1313 | PÓVOA DE VARZIM | — | — | — | pending | sem dados geológicos |
| 1314 | SANTO TIRSO | — | — | — | pending | sem dados geológicos |
| 1315 | VALONGO | — | — | — | pending | sem dados geológicos |
| 1316 | VILA DO CONDE | — | — | — | pending | sem dados geológicos |
| 1317 | VILA NOVA DE GAIA | — | — | — | pending | sem dados geológicos |
| 1318 | TROFA | — | — | — | pending | sem dados geológicos |
| 1401 | ABRANTES | — | — | — | pending | sem dados geológicos |
| 1402 | ALCANENA | — | — | — | pending | sem dados geológicos |
| 1403 | ALMEIRIM | — | — | — | pending | sem dados geológicos |
| 1404 | ALPIARÇA | — | — | — | pending | sem dados geológicos |
| 1405 | BENAVENTE | — | — | — | pending | sem dados geológicos |
| 1406 | CARTAXO | — | — | — | pending | sem dados geológicos |
| 1407 | CHAMUSCA | — | — | — | pending | sem dados geológicos |
| 1408 | CONSTÂNCIA | — | — | — | pending | sem dados geológicos |
| 1409 | CORUCHE | — | — | — | pending | sem dados geológicos |
| 1410 | ENTRONCAMENTO | — | — | — | pending | sem dados geológicos |
| 1411 | FERREIRA DO ZÊZERE | — | — | — | pending | sem dados geológicos |
| 1412 | GOLEGÃ | — | — | — | pending | sem dados geológicos |
| 1413 | MAÇÃO | — | — | — | pending | sem dados geológicos |
| 1414 | RIO MAIOR | — | — | — | pending | sem dados geológicos |
| 1415 | SALVATERRA DE MAGOS | — | — | — | pending | sem dados geológicos |
| 1416 | SANTARÉM | — | — | — | pending | sem dados geológicos |
| 1417 | SARDOAL | — | — | — | pending | sem dados geológicos |
| 1418 | TOMAR | — | — | — | pending | sem dados geológicos |
| 1419 | TORRES NOVAS | — | — | — | pending | sem dados geológicos |
| 1420 | VILA NOVA DA BARQUINHA | — | — | — | pending | sem dados geológicos |
| 1421 | OURÉM | — | — | — | pending | sem dados geológicos |
| 1501 | ALCÁCER DO SAL | — | — | — | pending | sem dados geológicos |
| 1502 | ALCOCHETE | — | — | — | pending | sem dados geológicos |
| 1503 | ALMADA | — | — | — | pending | sem dados geológicos |
| 1504 | BARREIRO | — | — | — | pending | sem dados geológicos |
| 1505 | GRÂNDOLA | — | — | — | pending | sem dados geológicos |
| 1506 | MOITA | — | — | — | pending | sem dados geológicos |
| 1507 | MONTIJO | — | — | — | pending | sem dados geológicos |
| 1508 | PALMELA | — | — | — | pending | sem dados geológicos |
| 1509 | SANTIAGO DO CACÉM | — | — | — | pending | sem dados geológicos |
| 1510 | SEIXAL | — | — | — | pending | sem dados geológicos |
| 1511 | SESIMBRA | — | — | — | pending | sem dados geológicos |
| 1512 | SETÚBAL | — | — | — | pending | sem dados geológicos |
| 1513 | SINES | — | — | — | pending | sem dados geológicos |
| 1601 | ARCOS DE VALDEVEZ | — | — | — | pending | sem dados geológicos |
| 1602 | CAMINHA | — | — | — | pending | sem dados geológicos |
| 1603 | MELGAÇO | — | — | — | pending | sem dados geológicos |
| 1604 | MONÇÃO | — | — | — | pending | sem dados geológicos |
| 1605 | PAREDES DE COURA | — | — | — | pending | sem dados geológicos |
| 1606 | PONTE DA BARCA | — | — | — | pending | sem dados geológicos |
| 1607 | PONTE DE LIMA | — | — | — | pending | sem dados geológicos |
| 1608 | VALENÇA | — | — | — | pending | sem dados geológicos |
| 1609 | VIANA DO CASTELO | — | — | — | pending | sem dados geológicos |
| 1610 | VILA NOVA DE CERVEIRA | — | — | — | pending | sem dados geológicos |
| 1701 | ALIJÓ | — | — | — | pending | sem dados geológicos |
| 1702 | BOTICAS | — | — | — | pending | sem dados geológicos |
| 1703 | CHAVES | — | — | — | pending | sem dados geológicos |
| 1704 | MESÃO FRIO | — | — | — | pending | sem dados geológicos |
| 1705 | MONDIM DE BASTO | — | — | — | pending | sem dados geológicos |
| 1706 | MONTALEGRE | — | — | — | pending | sem dados geológicos |
| 1707 | MURÇA | — | — | — | pending | sem dados geológicos |
| 1708 | PESO DA RÉGUA | — | — | — | pending | sem dados geológicos |
| 1709 | RIBEIRA DE PENA | — | — | — | pending | sem dados geológicos |
| 1710 | SABROSA | — | — | — | pending | sem dados geológicos |
| 1711 | SANTA MARTA DE PENAGUIÃO | — | — | — | pending | sem dados geológicos |
| 1712 | VALPAÇOS | — | — | — | pending | sem dados geológicos |
| 1713 | VILA POUCA DE AGUIAR | — | — | — | pending | sem dados geológicos |
| 1714 | VILA REAL | — | — | — | pending | sem dados geológicos |
| 1801 | ARMAMAR | — | — | — | pending | sem dados geológicos |
| 1802 | CARREGAL DO SAL | — | — | — | pending | sem dados geológicos |
| 1803 | CASTRO DAIRE | — | — | — | pending | sem dados geológicos |
| 1804 | CINFÃES | — | — | — | pending | sem dados geológicos |
| 1805 | LAMEGO | — | — | — | pending | sem dados geológicos |
| 1806 | MANGUALDE | — | — | — | pending | sem dados geológicos |
| 1807 | MOIMENTA DA BEIRA | — | — | — | pending | sem dados geológicos |
| 1808 | MORTÁGUA | — | — | — | pending | sem dados geológicos |
| 1809 | NELAS | — | — | — | pending | sem dados geológicos |
| 1810 | OLIVEIRA DE FRADES | — | — | — | pending | sem dados geológicos |
| 1811 | PENALVA DO CASTELO | — | — | — | pending | sem dados geológicos |
| 1812 | PENEDONO | — | — | — | pending | sem dados geológicos |
| 1813 | RESENDE | — | — | — | pending | sem dados geológicos |
| 1814 | SANTA COMBA DÃO | — | — | — | pending | sem dados geológicos |
| 1815 | SÃO JOÃO DA PESQUEIRA | — | — | — | pending | sem dados geológicos |
| 1816 | SÃO PEDRO DO SUL | — | — | — | pending | sem dados geológicos |
| 1817 | SÁTÃO | — | — | — | pending | sem dados geológicos |
| 1818 | SERNANCELHE | — | — | — | pending | sem dados geológicos |
| 1819 | TABUAÇO | — | — | — | pending | sem dados geológicos |
| 1820 | TAROUCA | — | — | — | pending | sem dados geológicos |
| 1821 | TONDELA | — | — | — | pending | sem dados geológicos |
| 1822 | VILA NOVA DE PAIVA | — | — | — | pending | sem dados geológicos |
| 1823 | VISEU | — | — | — | pending | sem dados geológicos |
| 1824 | VOUZELA | — | — | — | pending | sem dados geológicos |
| 3101 | Calheta | — | — | — | pending | sem dados geológicos |
| 3102 | Câmara de Lobos | — | — | — | pending | sem dados geológicos |
| 3103 | Funchal | — | — | — | pending | sem dados geológicos |
| 3104 | Machico | — | — | — | pending | sem dados geológicos |
| 3105 | Ponta do Sol | — | — | — | pending | sem dados geológicos |
| 3106 | Porto Moniz | — | — | — | pending | sem dados geológicos |
| 3107 | Ribeira Brava | — | — | — | pending | sem dados geológicos |
| 3108 | Santa Cruz | — | — | — | pending | sem dados geológicos |
| 3109 | Santana | — | — | — | pending | sem dados geológicos |
| 3110 | São Vicente | — | — | — | pending | sem dados geológicos |
| 3201 | Porto Santo | — | — | — | pending | sem dados geológicos |
| 4101 | Vila do Porto | — | — | — | pending | sem dados geológicos |
| 4201 | Lagoa | — | — | — | pending | sem dados geológicos |
| 4202 | Nordeste | — | — | — | pending | sem dados geológicos |
| 4203 | Ponta Delgada | — | — | — | pending | sem dados geológicos |
| 4204 | Povoação | — | — | — | pending | sem dados geológicos |
| 4205 | Ribeira Grande | — | — | — | pending | sem dados geológicos |
| 4206 | Vila Franca do Campo | — | — | — | pending | sem dados geológicos |
| 4301 | Angra do Heroísmo | — | — | — | pending | sem dados geológicos |
| 4302 | Praia da Vitória | — | — | — | pending | sem dados geológicos |
| 4401 | Santa Cruz da Graciosa | — | — | — | pending | sem dados geológicos |
| 4501 | Calheta | — | — | — | pending | sem dados geológicos |
| 4502 | Velas | — | — | — | pending | sem dados geológicos |
| 4601 | Lajes do Pico | — | — | — | pending | sem dados geológicos |
| 4602 | Madalena | — | — | — | pending | sem dados geológicos |
| 4603 | São Roque do Pico | — | — | — | pending | sem dados geológicos |
| 4701 | Horta | — | — | — | pending | sem dados geológicos |
| 4801 | Lajes das Flores | — | — | — | pending | sem dados geológicos |
| 4802 | Santa Cruz das Flores | — | — | — | pending | sem dados geológicos |
| 4901 | Corvo | — | — | — | pending | sem dados geológicos |
