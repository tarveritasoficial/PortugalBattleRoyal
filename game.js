(() => {
"use strict";
const DATA_URL="./data/portugal-municipalities-render.geojson", NUTS_URL="./data/portugal-nuts3.geojson", NUTS2_URL="./data/portugal-nuts2.geojson", NUTS2_GROUPS_URL="./data/nuts2.json", SEA_URL="./data/sea-routes.json", $=id=>document.getElementById(id);
const s={features:[],byId:new Map(),neighbors:new Map(),owners:new Map(),colors:new Map(),idByFeature:new WeakMap(),player:null,selected:null,inspected:null,chosenStart:null,view:"municipality",mapMode:"standard",running:false,paused:false,speed:1,elapsed:0,tickTimer:null,aiTimer:null,layer:null,regionSets:{},seaLinks:new Set(),regionMembers:new Map(),nuts2Members:new Map(),military:new Map(),militaryCaps:new Map(),militaryCapSince:new Map(),militaryTransferTarget:new Map(),generated:new Map(),spent:new Map(),received:new Map(),attackSources:new Set(),attackCommitment:70,attackMode:"combined",attackCooldownUntil:0,difficulty:"normal",lastAttacker:null,diplomaticFaction:null,map:null,playerHalo:null,playerOutline:null,playerHighlightKey:""};
const palette=["#d66b65","#4d91c6","#d9a64e","#8c72c5","#58a58b","#c36e9f","#8d9b4c","#d28b54","#5c9d9a","#a47d60","#7f8fc7","#c26c6c","#6baf75","#ba8e42","#8a72a8","#4f9bba"];
const MILITARY_MAX=100, MILITARY_UPGRADE_COST=80, MILITARY_CAP_INCREASE=1, MILITARY_BASE_REGEN=1, REGION_MILITARY_BONUS=1;
const ATTACK_COMMITMENT_MIN=10,ATTACK_COMMITMENT_MAX=100,ATTACK_COMMITMENT_STEP=5,ATTACK_COMMITMENT_DEFAULT=70;
const DIFFICULTIES=Object.freeze({
 easy:{label:"FÁCIL",description:"Adversários começam com 20–35 tropas por município. A IA expande mais devagar e compromete uma percentagem menor das forças.",aiIntervalMs:2800,maxFactionsPerCycle:48,minCommitment:40,maxCommitment:60,initialMilitaryMin:20,initialMilitaryRange:16,targetMode:"simple",completionBonus:5,regionBonus:3,playerTargetBonus:0,geologyBonus:3,geologyDenial:0,supportBonus:0,frontierBonus:0,smartAi:false,tactic:"defensive"},
 normal:{label:"NORMAL",description:"Uma experiência equilibrada: a IA procura completar regiões NUTS III e mantém reservas locais quando pode vencer com um único município.",aiIntervalMs:1700,maxFactionsPerCycle:96,minCommitment:65,maxCommitment:85,targetMode:"balanced",completionBonus:24,regionBonus:14,playerTargetBonus:4,geologyBonus:14,geologyDenial:8,supportBonus:1,frontierBonus:1,smartAi:true,tactic:"balanced"},
 hard:{label:"DIFÍCIL",description:"A IA decide mais depressa, compromete mais tropas e procura oportunidades estratégicas sem receber tropas extra.",aiIntervalMs:1050,maxFactionsPerCycle:128,minCommitment:85,maxCommitment:100,targetMode:"advanced",completionBonus:38,regionBonus:22,playerTargetBonus:12,geologyBonus:26,geologyDenial:18,supportBonus:2,frontierBonus:2,smartAi:true,tactic:"aggressive"}
});
function getDifficultyConfig(level=s.difficulty){return DIFFICULTIES[level]||DIFFICULTIES.normal}
function setDifficulty(level){if(!Object.prototype.hasOwnProperty.call(DIFFICULTIES,level))return s.difficulty;if(s.running)return s.difficulty;s.difficulty=level;document.querySelectorAll("[data-difficulty]").forEach(button=>{const active=button.dataset.difficulty===level;button.classList.toggle("active",active);button.setAttribute("aria-pressed",String(active))});const description=$("difficultyDescription");if(description)description.textContent=getDifficultyConfig().description;return s.difficulty}
function aiInterval(){return Math.max(160,getDifficultyConfig().aiIntervalMs/s.speed)}
function maxMilitary(k){return s.militaryCaps.get(k)||MILITARY_MAX}
// One definition of a municipality's regeneration, shared by the engine and by every panel that displays it.
function regenRate(k,capacityStats){
 const f=s.byId.get(k),owner=s.owners.get(k),region=reg(f),regionComplete=!!(f&&regionCompletedBy(region,owner));
 const regionBonus=regionComplete?REGION_MILITARY_BONUS:0,stats=capacityStats||factionCapacityStats(owner);
 const multiplier=Number.isFinite(stats.multiplier)?Math.max(1,Math.min(2,stats.multiplier)):1;
 const rawTotal=MILITARY_BASE_REGEN+regionBonus,saturationBonus=rawTotal*(multiplier-1);
 const geologyBonus=window.PBR?.geology?.regenBonus(owner)||0,resourceBonus=window.PBR?.resources?.regenBonus(owner)||0;
 const otherBonus=(rawTotal+saturationBonus)*(geologyBonus+resourceBonus),total=rawTotal+saturationBonus+otherBonus;
 return{base:MILITARY_BASE_REGEN,bonus:regionBonus,regionBonus,regionComplete,region,rawTotal,multiplier,owned:stats.owned,atCapacity:stats.atCapacity,percentageAtCapacity:stats.percentageAtCapacity,saturationBonus,otherBonus,total,breakdown:{base:MILITARY_BASE_REGEN,region:regionBonus,saturation:saturationBonus,other:otherBonus,total,geology:(rawTotal+saturationBonus)*geologyBonus,resources:(rawTotal+saturationBonus)*resourceBonus},geologyBonus,resourceBonus};
}
function factionRegionStats(owner){
 const completed=[],incomplete=[];
 for(const [name,members] of s.regionMembers){
  if(!members.length)continue;
  const mine=members.reduce((n,k)=>n+(s.owners.get(k)===owner?1:0),0);
  if(mine===members.length)completed.push({name,mine,total:members.length});
  else incomplete.push({name,mine,total:members.length,remaining:members.length-mine,percentage:mine/members.length});
 }
 incomplete.sort((a,b)=>b.percentage-a.percentage||a.name.localeCompare(b.name,"pt-PT"));
 completed.sort((a,b)=>a.name.localeCompare(b.name,"pt-PT"));
 return{completed,total:s.regionMembers.size,completedCount:completed.length,incomplete,localBonus:REGION_MILITARY_BONUS,localBonusPercent:MILITARY_BASE_REGEN?REGION_MILITARY_BONUS/MILITARY_BASE_REGEN*100:0};
}
function resetStats(){s.generated.clear();s.spent.clear();s.received.clear()}
const addStat=(map,k,n)=>{if(n)map.set(k,(map.get(k)||0)+n)};
const p=f=>f.properties||{}, nm=f=>p(f).Concelho||p(f).MUNICIPIO||p(f).name||"Município", reg=f=>p(f).NUTIII_DSG||p(f).NUT3_DSG||"Sem região", idOf=(f,i)=>String(p(f).DICO||p(f).DTMN||f.id||i), id=f=>s.idByFeature.get(f)||idOf(f,0), col=o=>s.running&&o===s.player?"#f2bd45":s.colors.get(o)||"#8290a2";
function factionCapacityStats(owner){let owned=0,atCapacity=0;for(const feature of s.features){const k=id(feature);if(s.owners.get(k)!==owner)continue;owned++;const power=s.military.get(k)||0,cap=maxMilitary(k);if(Number.isFinite(power)&&Number.isFinite(cap)&&power>=cap-1e-9)atCapacity++}const percentageAtCapacity=owned?Math.max(0,Math.min(1,atCapacity/owned)):0;return{owned,atCapacity,percentageAtCapacity,multiplier:Math.max(1,Math.min(2,1+percentageAtCapacity))}}
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let toastTimer=null;
function toast(m){$("toast").textContent=m;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2200)}
const fold=v=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-PT");
function selectFaction(k){const f=s.byId.get(k);if(!f)return;s.chosenStart=k;$("startChoice").textContent=nm(f)+" · "+reg(f);$("factionSelectedName").textContent=nm(f);$("factionSelectedRegion").textContent=reg(f)+" · Portugal";$("factionSelectedSwatch").style.background=col(k);$("factionStartBtn").disabled=false;$("startBtn").disabled=false;document.querySelectorAll(".faction-option").forEach(b=>b.classList.toggle("active",b.dataset.faction===k));}
function renderFactionPicker(){const regions=[...new Set(s.features.map(reg))].sort((a,b)=>a.localeCompare(b,"pt-PT"));$("factionRegion").innerHTML='<option value="">Todas as regiões</option>'+regions.map(r=>'<option value="'+esc(r)+'">'+esc(r)+'</option>').join("");const sorted=[...s.features].sort((a,b)=>nm(a).localeCompare(nm(b),"pt-PT"));$("factionCount").textContent=sorted.length+" / 308 facções";const draw=()=>{const q=fold($("factionSearch").value.trim()),region=$("factionRegion").value;const found=sorted.filter(f=>(!region||reg(f)===region)&&(!q||fold(nm(f)).includes(q)));$("factionCount").textContent=found.length+" / 308 facções";$("factionList").innerHTML=found.length?found.map(f=>{const k=id(f);return '<button type="button" class="faction-option'+(s.chosenStart===k?' active':'')+'" data-faction="'+esc(k)+'"><i style="background:'+col(k)+'"></i><span><strong>'+esc(nm(f))+'</strong><small>'+esc(reg(f))+'</small></span></button>'}).join(""):'<div class="faction-empty">Nenhum município encontrado. Experimenta outra pesquisa.</div>';};$("factionSearch").addEventListener("input",draw);$("factionRegion").addEventListener("change",draw);$("factionList").addEventListener("click",e=>{const b=e.target.closest("[data-faction]");if(b)selectFaction(b.dataset.faction)});$("factionStartBtn").addEventListener("click",start);draw();if(s.chosenStart)selectFaction(s.chosenStart);}

function initMap(){s.map=L.map("map",{zoomControl:false,preferCanvas:true,minZoom:4,maxZoom:13,zoomSnap:.25,zoomDelta:.5,worldCopyJump:false}).setView([39.55,-8.05],6);s.map.createPane("municipalities");s.map.getPane("municipalities").style.zIndex=450;s.map.createPane("regions");s.map.getPane("regions").style.zIndex=520;s.map.createPane("playerHalo");s.map.getPane("playerHalo").style.zIndex=565;s.map.getPane("playerHalo").style.pointerEvents="none";s.map.createPane("playerOutline");s.map.getPane("playerOutline").style.zIndex=566;s.map.getPane("playerOutline").style.pointerEvents="none";s.map.createPane("selection");s.map.getPane("selection").style.zIndex=568;s.map.getPane("selection").style.pointerEvents="none";s.map.createPane("nationalFrontier");s.map.getPane("nationalFrontier").style.zIndex=560;s.map.createPane("historicalLabels");s.map.getPane("historicalLabels").style.zIndex=580;s.layer=L.geoJSON(null,{pane:"municipalities",style:styleFeature,onEachFeature:bindFeature,renderer:L.canvas()}).addTo(s.map);s.playerHalo=L.geoJSON(null,{pane:"playerHalo",style:{color:"#101827",weight:7,opacity:.98,fillOpacity:0,lineCap:"round",lineJoin:"round"},interactive:false,renderer:L.canvas({pane:"playerHalo"})}).addTo(s.map);s.playerOutline=L.geoJSON(null,{pane:"playerOutline",style:{color:"#ffffff",weight:3.2,opacity:1,fillOpacity:0,dashArray:"5 2",lineCap:"round",lineJoin:"round"},interactive:false,renderer:L.canvas({pane:"playerOutline"})}).addTo(s.map);s.selHalo=L.geoJSON(null,{pane:"selection",style:{color:"#0b1422",weight:9,opacity:.95,fillOpacity:0},interactive:false,renderer:L.canvas({pane:"selection"})}).addTo(s.map);s.selRing=L.geoJSON(null,{pane:"selection",style:{color:"#f5d47f",weight:4,opacity:1,fillOpacity:.12,fillColor:"#f5d47f"},interactive:false,renderer:L.canvas({pane:"selection"})}).addTo(s.map);L.control.zoom({position:"bottomright"}).addTo(s.map);s.map.attributionControl.setPrefix("Leaflet");s.map.on("zoomend",paintRegions);s.map.on("moveend",paintNames);loadHistoricalFrontiers()}
let nameLayer=null;
function paintNames(){if(!nameLayer)nameLayer=L.layerGroup().addTo(s.map);nameLayer.clearLayers();if(s.map.getZoom()<10||!s.layer)return;const view=s.map.getBounds();s.layer.eachLayer(l=>{const at=l.getBounds().getCenter();if(view.contains(at))L.marker(at,{pane:"historicalLabels",interactive:false,keyboard:false,icon:L.divIcon({className:"muni-label",iconSize:[0,0],html:"<span>"+esc(nm(l.feature))+"</span>"})}).addTo(nameLayer)})}
function loadHistoricalFrontiers(){/* Fronteiras externas removidas: os dados do jogo são locais. */}
function styleFeature(f){const k=id(f),owner=s.owners.get(k),selected=(s.running&&s.inspected===k)||(!s.running&&s.chosenStart===k);if(s.running&&s.mapMode==="geology"&&window.PBR?.geology)return window.PBR.geology.style(f,selected);if(s.running&&(s.mapMode==="livestock"||s.mapMode==="agriculture")&&window.PBR?.resources)return window.PBR.resources.style(f,selected);const diplomatic=s.running&&s.mapMode==="diplomatic",focused=diplomatic&&!!s.diplomaticFaction,faded=focused&&owner!==s.diplomaticFaction,fill=focused?col(owner):diplomatic?(owner===s.player?col(owner):(window.PBR?.diplomacy?.getDiplomaticMapColor?.(owner)||col(owner))):col(owner),fillOpacity=selected?1:focused?(faded?.16:.96):diplomatic?.92:.82;if(s.view!=="municipality")return{color:selected?"#172235":focused&&!faded?"#ffffff":diplomatic?"#26384d":"#101b2b",dashArray:null,weight:selected?2.8:focused&&!faded?1.8:diplomatic?1:.6,opacity:selected?1:diplomatic?.95:.8,fillColor:fill,fillOpacity};return{color:selected?"#172235":focused&&!faded?"#ffffff":diplomatic?"#26384d":"#101b2b",dashArray:null,weight:selected?2.8:focused&&!faded?1.8:diplomatic?1:.75,opacity:1,fillColor:fill,fillOpacity}}
function hoverInfo(k){const f=s.byId.get(k),o=s.owners.get(k);if(!s.running||!f)return esc(nm(f));if(s.mapMode==="geology"&&window.PBR?.geology)return window.PBR.geology.hoverText(k);if((s.mapMode==="livestock"||s.mapMode==="agriculture")&&window.PBR?.resources)return window.PBR.resources.hoverText(k);if(o!==s.player)return s.mapMode==="diplomatic"?"Toca para consultar a situação diplomática":"Território inimigo · Toca para abrir o painel de ataque";return "<b>"+esc(nm(f))+"</b><br>Teu · "+Math.floor(s.military.get(k)||0)+"/"+maxMilitary(k)+" · +"+Number(regenRate(k).total.toFixed(2))+"/s"}
function bindFeature(f,l){const k=id(f);l.on("click",()=>mapClick(k));if(window.matchMedia("(hover: hover)").matches){l.bindTooltip(()=>hoverInfo(k),{sticky:true,direction:"top"});l.on("mouseover",()=>l.setStyle({color:"#fff4d2",weight:2.4,fillOpacity:1}));l.on("mouseout",()=>l.setStyle(styleFeature(f)))}}
// Outlines drawn over the municipalities, one set per regional level. Display only: bonuses stay NUTS III.
const REGION_LEVELS=Object.freeze({
 nuts:{label:"NUTS III",url:NUTS_URL,prop:"NUTIII_DSG",members:()=>s.regionMembers},
 nuts2:{label:"NUTS II",url:NUTS2_URL,prop:"NUTII_DSG",members:()=>s.nuts2Members}
});
const isView=v=>v==="municipality"||Object.prototype.hasOwnProperty.call(REGION_LEVELS,v);
async function buildRegions(view){const level=REGION_LEVELS[view];if(!level||s.regionSets[view])return;const set=s.regionSets[view]={halo:null,layer:null,paint:""};try{const response=await fetch(level.url);if(!response.ok)throw Error("HTTP "+response.status);const out=await response.json();set.halo=L.geoJSON(out,{pane:"regions",style:{fillOpacity:0},interactive:false});set.layer=L.geoJSON(out,{pane:"regions",style:{fillOpacity:0},interactive:false});setRegionBoundaryVisibility(s.view!=="municipality");paintRegions();document.dispatchEvent(new CustomEvent("pbr:regions"))}catch(e){delete s.regionSets[view];console.error(level.label+" boundaries could not be loaded",e);toast("Não foi possível desenhar as fronteiras "+level.label+".")}}
// The faction holding every municipality of a region, or null while the region is divided.
function regionHolder(members=[]){const first=s.owners.get(members[0]);return members.length&&members.every(k=>s.owners.get(k)===first)?first:null}
// A fully conquered region gets its border in the conqueror's colour, on a dark casing so it
// stands out against the same colour inside. Borders are thinner when zoomed out.
function paintRegions(){const level=REGION_LEVELS[s.view],set=s.regionSets[s.view];if(!set?.layer)return;const members=level.members(),wide=s.map.getZoom()>=8,holders=new Map([...members].map(([r,list])=>[r,regionHolder(list)])),key=JSON.stringify([wide,[...holders]]);if(key===set.paint)return;set.paint=key;const taken=layer=>holders.get(layer.feature.properties[level.prop]);set.halo.eachLayer(l=>l.setStyle(taken(l)?{color:"#0b1422",weight:wide?10:6.5,opacity:1}:{color:"#f5e6c6",weight:wide?7:3.5,opacity:.98}));set.layer.eachLayer(l=>l.setStyle(taken(l)?{color:col(taken(l)),weight:wide?6:3.5,opacity:1}:{color:"#24384d",weight:wide?4:1.8,opacity:1}));
 // Neighbouring regions share edges: draw conquered borders last so they are not painted over.
 for(const group of [set.halo,set.layer])group.eachLayer(l=>{if(taken(l))l.bringToFront()})}
function setRegionBoundaryVisibility(visible){for(const [view,set] of Object.entries(s.regionSets)){const show=visible&&view===s.view;[set.halo,set.layer].forEach(layer=>{if(!layer||!s.map)return;if(show&&!s.map.hasLayer(layer)){layer.addTo(s.map);set.paint=""}else if(!show&&s.map.hasLayer(layer))s.map.removeLayer(layer)})}}
// Redraw only territories whose look changed; restyling all 308 on every tick is costly on phones.
function restyleChanged(){s.layer.eachLayer(l=>{const style=styleFeature(l.feature),key=[style.fillColor,style.color,style.weight,style.opacity,style.fillOpacity,style.dashArray].join("|");if(l.gameStyle!==key){l.gameStyle=key;l.setStyle(style)}})}
// Rewriting identical markup would replace buttons under the player's finger and lose taps.
const rendered=new Map();
function setHTML(elementId,html){if(rendered.get(elementId)!==html){rendered.set(elementId,html);$(elementId).innerHTML=html}}
function syncPlayerHighlight(){if(!s.player||!s.playerOutline||!s.playerHalo)return;const owned=s.features.filter(f=>s.owners.get(id(f))===s.player),key=owned.map(id).sort().join("|");if(key===s.playerHighlightKey)return;s.playerHighlightKey=key;s.playerHalo.clearLayers();s.playerOutline.clearLayers();if(owned.length){const collection={type:"FeatureCollection",features:owned};s.playerHalo.addData(collection);s.playerOutline.addData(collection)}}
let selectionKey="";
function syncSelection(){const k=s.running?s.inspected:null;if(k===selectionKey||!s.selRing)return;selectionKey=k;s.selHalo.clearLayers();s.selRing.clearLayers();const f=k&&s.byId.get(k);if(f){s.selHalo.addData(f);s.selRing.addData(f)}}
function setMapMode(mode,persistPreference=true){if(!["standard","diplomatic","geology","livestock","agriculture"].includes(mode))return s.mapMode;s.mapMode=mode;const selector=$("mapModeSelect");if(selector){selector.value=mode;selector.disabled=!s.running}const legend=$("diplomaticMapLegend");if(legend){legend.classList.toggle("hidden",mode!=="diplomatic"||!s.running);const playerSwatch=legend.querySelector(".player");if(playerSwatch&&s.player)playerSwatch.style.background=col(s.player)}document.querySelector(".map-legend")?.classList.toggle("hidden",mode!=="standard"&&s.running);document.dispatchEvent(new CustomEvent("pbr:map-mode",{detail:{mode}}));if(persistPreference){try{localStorage.setItem("pbr:ui:mapMode",mode)}catch{}}restyleChanged();return s.mapMode}
function refreshDiplomaticMap(){if(s.running&&s.mapMode==="diplomatic")restyleChanged()}
function setDiplomaticFaction(faction){if(!s.running)return false;if(faction!==null&&![...new Set(s.owners.values())].includes(faction))return false;s.diplomaticFaction=faction;setMapMode("diplomatic");refresh();return true}
function clearDiplomaticFaction(){return setDiplomaticFaction(null)}
function refresh(){if(s.selected&&s.owners.get(s.selected)!==s.player)s.selected=null;restyleChanged();syncPlayerHighlight();syncSelection();setRegionBoundaryVisibility(s.view!=="municipality");paintRegions();updateUI();saveGame()}
function saveGame(){
 if(!s.running||!s.player)return;
 const snapshot={version:1,player:s.player,difficulty:s.difficulty,elapsed:s.elapsed,speed:s.speed,attackCommitment:s.attackCommitment,attackMode:s.attackMode,selected:s.selected,inspected:s.inspected,lastAttacker:s.lastAttacker,view:s.view,owners:[...s.owners],military:[...s.military],militaryCaps:[...s.militaryCaps],militaryCapSince:[...s.militaryCapSince],militaryTransferTarget:[...s.militaryTransferTarget],generated:[...s.generated],spent:[...s.spent],received:[...s.received],diplomacy:window.PBR?.diplomacy?.exportState?.()||null};
 try{localStorage.setItem("pbr:save:v1",JSON.stringify(snapshot))}catch(error){console.warn("Game autosave failed",error)}
}
function updateContinueButton(){const button=$("continueCampaignBtn");if(!button)return;let available=false;try{const saved=JSON.parse(localStorage.getItem("pbr:save:v1")||"null");available=!!(saved&&saved.version===1&&saved.player)}catch{}button.classList.toggle("hidden",!available)}
 function continueSavedGame(){if(!restoreSavedGame()){try{localStorage.removeItem("pbr:save:v1")}catch{}updateContinueButton();toast("Não foi possível recuperar a campanha guardada.");return false}return true}
 function restoreSavedGame(){
 let saved;
 try{saved=JSON.parse(localStorage.getItem("pbr:save:v1")||"null")}catch{return false}
 if(!saved||saved.version!==1||!s.byId.has(saved.player)||!Array.isArray(saved.owners)||saved.owners.length!==s.features.length||!Array.isArray(saved.military)||saved.military.length!==s.features.length)return false;
 const validEntries=(entries,allowNegative=false)=>Array.isArray(entries)&&entries.every(row=>Array.isArray(row)&&row.length===2&&s.byId.has(row[0])&&Number.isFinite(Number(row[1]))&&(allowNegative||Number(row[1])>=0));
 if(saved.owners.some(row=>!Array.isArray(row)||row.length!==2||!s.byId.has(row[0])||!s.byId.has(row[1]))||new Map(saved.owners).size!==s.features.length||!validEntries(saved.military)||new Map(saved.military).size!==s.features.length||!validEntries(saved.militaryCaps)||new Map(saved.militaryCaps).size!==s.features.length)return false;
 s.player=saved.player;s.diplomaticFaction=null;s.difficulty=Object.prototype.hasOwnProperty.call(DIFFICULTIES,saved.difficulty)?saved.difficulty:"normal";
 s.elapsed=Math.max(0,Number(saved.elapsed)||0);s.speed=[1,2,4,8].includes(Number(saved.speed))?Number(saved.speed):1;
 s.attackCommitment=normaliseCommitment(saved.attackCommitment);s.attackMode=saved.attackMode==="individual"?"individual":"combined";
 s.owners=new Map(saved.owners);s.military=new Map(saved.military);s.militaryCaps=new Map(saved.militaryCaps);
 s.militaryCapSince=new Map(validEntries(saved.militaryCapSince||[])?saved.militaryCapSince:[]);
 s.militaryTransferTarget=new Map((Array.isArray(saved.militaryTransferTarget)?saved.militaryTransferTarget:[]).filter(row=>Array.isArray(row)&&row.length===2&&s.byId.has(row[0])&&s.byId.has(row[1])));
 s.generated=new Map(validEntries(saved.generated||[])?saved.generated:[]);s.spent=new Map(validEntries(saved.spent||[])?saved.spent:[]);s.received=new Map(validEntries(saved.received||[])?saved.received:[]);
 s.view=isView(saved.view)?saved.view:"municipality";s.selected=s.owners.get(saved.selected)===s.player?saved.selected:s.player;
 s.inspected=s.byId.has(saved.inspected)?saved.inspected:s.player;s.lastAttacker=s.byId.has(saved.lastAttacker)?saved.lastAttacker:null;
 s.running=true;s.paused=true;document.body.classList.add("diplomacy-active");
 $("difficultyBadge").classList.remove("hidden");$("difficultyName").textContent=getDifficultyConfig().label;
 $("factionScreen").classList.add("is-hidden");$("mapInstruction").classList.add("hidden");
 $("setupCard").classList.add("hidden");$("gameControls").classList.remove("hidden");
 $("playerName").textContent=nm(s.byId.get(s.player));$("playerColor").style.background=col(s.player);
 document.querySelector(".player-dot").style.background=col(s.player);
 $("speedSelect").value=String(s.speed);$("pauseBtn").textContent="▶ Continuar";
 $("turnStat").textContent="DIA "+(Math.floor(s.elapsed/60)+1);
 syncViewButtons();buildRegions(s.view);
 const diplomacyRestored=!!(saved.diplomacy&&window.PBR?.diplomacy?.importState?.(saved.diplomacy));
 if(!diplomacyRestored)window.PBR?.diplomacy?.initialize?.();
 setMapMode(s.mapMode,false);
 refresh();clearInterval(s.tickTimer);clearInterval(s.aiTimer);
 s.tickTimer=setInterval(tick,1000);s.aiTimer=setInterval(ai,aiInterval());
 toast("Campanha restaurada · partida em pausa.");
 return true;
}
function openCommandPanel(){$("sidePanel").classList.add("open");document.querySelector(".map-wrap").classList.add("panel-open");$("dockCommand").classList.add("active");$("dockMap").classList.remove("active")}
function closeCommandPanel(){$("sidePanel").classList.remove("open");document.querySelector(".map-wrap").classList.remove("panel-open");$("dockMap").classList.add("active");$("dockCommand").classList.remove("active");setTimeout(()=>s.map&&s.map.invalidateSize({pan:false}),260)}
function mapClick(k){
 const f=s.byId.get(k);if(!f){toast("Não foi possível identificar este município. Tenta novamente.");return}
 const owner=s.owners.get(k);
 if(!s.running){selectFaction(k);$("mapInstruction").textContent="Base escolhida: "+nm(f)+" · confirma no Centro de operações";$("startBtn").disabled=false;refresh();if(window.matchMedia("(max-width: 850px), (max-height: 500px) and (orientation: landscape) and (pointer: coarse)").matches)openCommandPanel();return}
 if(s.mapMode!=="standard"){s.attackSources.clear();s.selected=null;s.inspected=k;refresh();document.dispatchEvent(new CustomEvent("pbr:inspect",{detail:{id:k}}));return}
 s.attackSources.clear();
 if(owner===s.player){s.selected=k;s.inspected=k}
 else{s.selected=null;s.inspected=k;buildAttackPlan(k,s.player).sources.forEach(source=>s.attackSources.add(source))}
 refresh();document.dispatchEvent(new CustomEvent("pbr:inspect",{detail:{id:k}}));
 if(owner===s.player)toast(nm(f)+" · estatísticas do teu município.");
 else{const plan=buildAttackPlan(k,s.player),treatyBlocks=window.PBR?.diplomacyCanAttack&&!window.PBR.diplomacyCanAttack(s.player,owner);toast(treatyBlocks?"Ataque bloqueado: há um acordo ativo com esta facção.":plan.sources.length?"Escolhe Individual ou Combinado no painel de ataque.":"Ataque indisponível: não há tropas elegíveis neste momento.")}
}
function landConnectedForOwner(from,endpoint,owner){
 if(from===endpoint)return true;
 // The walk only steps onto the owner's municipalities, so a port it does not hold is never reached.
 if(s.owners.get(endpoint)!==owner)return false;
 const seen=new Set([from]),queue=[from];
 while(queue.length){const current=queue.shift();for(const next of s.neighbors.get(current)||[]){if(byDirectSeaRoute(current,next)||s.owners.get(next)!==owner||seen.has(next))continue;if(next===endpoint)return true;seen.add(next);queue.push(next)}}
 return false;
}
function canAttackFrom(from,to,owner){
 if((s.neighbors.get(from)||new Set()).has(to))return true;
 for(const link of s.seaLinks){const [port,target]=link.split(">");if(target===to&&landConnectedForOwner(from,port,owner))return true}
 return false;
}
function targetsForOwner(from,owner){
 const result=new Set(s.neighbors.get(from)||[]);
 for(const link of s.seaLinks){const [port,target]=link.split(">");if(landConnectedForOwner(from,port,owner))result.add(target)}
 return [...result].filter(to=>s.owners.get(to)!==owner);
}
function targets(k){return s.owners.get(k)===s.player?targetsForOwner(k,s.player):[]}
function resetMilitaryTransfer(k){s.militaryCapSince.delete(k);s.militaryTransferTarget.delete(k)}
function attackSourcesForTarget(to,attacker=s.player){
 if(window.PBR?.diplomacyCanAttack&&!window.PBR.diplomacyCanAttack(attacker,s.owners.get(to)))return [];
 const candidates=[];for(const f of s.features){const k=id(f);if(s.owners.get(k)!==attacker||(s.military.get(k)||0)<=0)continue;if(canAttackFrom(k,to,attacker))candidates.push(k)}
 return candidates.sort((a,b)=>(s.military.get(b)||0)-(s.military.get(a)||0)||nm(s.byId.get(a)).localeCompare(nm(s.byId.get(b)),"pt-PT"));
}
function normaliseCommitment(value){
 const numeric=Number(value);if(!Number.isFinite(numeric))return ATTACK_COMMITMENT_DEFAULT;
 const clamped=Math.max(ATTACK_COMMITMENT_MIN,Math.min(ATTACK_COMMITMENT_MAX,numeric));
 return Math.round(clamped/ATTACK_COMMITMENT_STEP)*ATTACK_COMMITMENT_STEP;
}
function setAttackCommitment(value){s.attackCommitment=normaliseCommitment(value);if(s.running)refresh();return s.attackCommitment}
function setAttackMode(mode){if(mode!=="individual"&&mode!=="combined")return s.attackMode;s.attackMode=mode;if(s.running)refresh();return s.attackMode}
function buildAttackPlan(to,attacker=s.player,percentage=s.attackCommitment,sourceIds=null,mode=s.attackMode){
 const commitment=normaliseCommitment(percentage),defence=Math.max(0,Math.floor(s.military.get(to)||0)),targetOwner=s.owners.get(to);
 const eligibleAll=attackSourcesForTarget(to,attacker),allowed=sourceIds?new Set(sourceIds):null;
 let participants=eligibleAll.filter(source=>!allowed||allowed.has(source)),selectedSource=null,tieBreak=false,tiedSources=[];
 if(mode==="individual"&&participants.length){
  const strongest=Math.max(...participants.map(source=>Math.max(0,Math.floor(s.military.get(source)||0))));
  tiedSources=participants.filter(source=>Math.max(0,Math.floor(s.military.get(source)||0))===strongest);
  tieBreak=tiedSources.length>1;
  selectedSource=tiedSources[Math.floor(Math.random()*tiedSources.length)];
  participants=[selectedSource];
 }else if(mode!=="combined"){mode="combined"}
 const breakdown=participants.map(source=>{
  const available=Math.max(0,Math.floor(s.military.get(source)||0)),committed=Math.floor(available*commitment/100);
  return{id:source,available,committed,remaining:available-committed};
 });
 const available=breakdown.reduce((sum,row)=>sum+row.available,0),total=breakdown.reduce((sum,row)=>sum+row.committed,0);
 const sources=breakdown.filter(row=>row.committed>0).map(row=>row.id);
 return{target:to,targetOwner,attacker,commitment,mode,sources,eligible:eligibleAll,eligibleAll,participants:participants.slice(),selectedSource,tieBreak,tiedSources,breakdown,available,total,defence,wins:total>defence,needed:Math.max(0,defence+1-total)};
}
function validateAttackBeforeExecution(to,attacker,plan){
 if(!plan||plan.target!==to||plan.attacker!==attacker||!s.byId.has(to))return{valid:false,reason:"invalid-target"};
 const currentEligible=attackSourcesForTarget(to,attacker);
 if(currentEligible.length!==plan.eligibleAll.length||currentEligible.some((id,i)=>id!==plan.eligibleAll[i]))return{valid:false,reason:"eligibility-changed"};
 if(s.owners.get(to)!==plan.targetOwner||s.owners.get(to)===attacker||Math.floor(s.military.get(to)||0)!==plan.defence)return{valid:false,reason:"target-changed"};
 if(plan.mode==="individual"){
  if(plan.breakdown.length!==1||plan.breakdown[0].id!==plan.selectedSource)return{valid:false,reason:"invalid-individual-plan"};
  const strongest=Math.max(0,...currentEligible.map(id=>Math.floor(s.military.get(id)||0)));
  if(Math.floor(s.military.get(plan.selectedSource)||0)!==strongest)return{valid:false,reason:"strongest-source-changed"};
 }else if(plan.mode==="combined"){
  if(plan.breakdown.length!==plan.eligibleAll.length||plan.breakdown.some((row,i)=>row.id!==plan.eligibleAll[i]))return{valid:false,reason:"combined-sources-changed"};
 }else return{valid:false,reason:"invalid-mode"};
 const ids=new Set(),rows=plan.breakdown;
 if(rows.some(row=>{
  if(ids.has(row.id))return true;ids.add(row.id);
  const available=Math.max(0,Math.floor(s.military.get(row.id)||0));
  return s.owners.get(row.id)!==attacker||!canAttackFrom(row.id,to,attacker)||available!==row.available||row.committed!==Math.floor(available*plan.commitment/100)||row.remaining!==available-row.committed||row.committed>available;
 }))return{valid:false,reason:"source-troops-changed"};
 const committed=rows.reduce((sum,row)=>sum+row.committed,0),sources=rows.filter(row=>row.committed>0).map(row=>row.id);
 if(committed!==plan.total||sources.length!==plan.sources.length||sources.some((id,i)=>id!==plan.sources[i])||plan.wins!==(plan.total>plan.defence)||plan.needed!==Math.max(0,plan.defence+1-plan.total))return{valid:false,reason:"forecast-mismatch"};
 return{valid:true};
}
function executeCombinedAttack(to,attacker,plan){
 const defender=s.owners.get(to);
 if(window.PBR?.diplomacyCanAttack&&!window.PBR.diplomacyCanAttack(attacker,defender))return{captured:false,blocked:true,reason:"active-treaty"};
 const validation=validateAttackBeforeExecution(to,attacker,plan);
 if(!validation.valid)return{captured:false,stale:true,reason:validation.reason};
 window.PBR?.diplomacyNoteAttack?.(attacker,defender);
 const rows=plan.breakdown.filter(row=>row.committed>0);
 for(const row of rows){resetMilitaryTransfer(row.id);s.military.set(row.id,Math.max(0,row.remaining));addStat(s.spent,row.id,row.committed)}
 if(plan.total<=plan.defence)return{captured:false,failed:true,losses:plan.total,defenders:plan.defence};
 resetMilitaryTransfer(to);
 const survivors=Math.min(maxMilitary(to),plan.total-plan.defence);
 s.military.set(to,survivors);s.owners.set(to,attacker);
 return{captured:true,survivors,overflow:Math.max(0,plan.total-plan.defence-survivors)};
}
function combinedAttack(to,percentage=s.attackCommitment,mode=s.attackMode,expectedPlan=null){
 if(!s.running||s.paused){toast(s.paused?"Partida em pausa. Retoma para atacar.":"A partida ainda não começou.");return}
 if(Date.now()<s.attackCooldownUntil){toast("Aguarda um instante antes de repetir o ataque.");return}
 if(!s.byId.has(to)||s.owners.get(to)===s.player||s.inspected!==to){toast("O alvo mudou de proprietário ou deixou de ser válido. Seleciona-o novamente.");return}
 s.attackCooldownUntil=Date.now()+500;
 const plan=expectedPlan||buildAttackPlan(to,s.player,percentage,null,mode);
 if(plan.target!==to||plan.attacker!==s.player||plan.commitment!==normaliseCommitment(percentage)||plan.mode!==mode){toast("O plano de ataque mudou. Revê a previsão antes de confirmar.");refresh();return}
 if(!plan.sources.length){toast("Nenhuma tropa seria mobilizada com "+plan.commitment+"%. Aumenta a percentagem ou espera pela regeneração.");refresh();return}
 const result=executeCombinedAttack(to,s.player,plan);
 if(result.stale){toast("O plano ficou desatualizado. Revê as tropas e confirma novamente.");refresh();return}
 s.attackSources.clear();
 if(result.failed){s.selected=null;s.inspected=to;refresh();toast("Ataque repelido! Perdeste "+result.losses+" soldados; a defesa de "+nm(s.byId.get(to))+" manteve-se em "+result.defenders+".");return false}
 if(!result.captured){toast("Não foi possível resolver este ataque.");refresh();return}
 s.selected=to;s.inspected=to;refresh();toast(nm(s.byId.get(to))+" conquistado! "+result.survivors+" soldados sobreviveram.");winner();return true;
}
function initialMilitary(){const config=getDifficultyConfig(),minimum=config.initialMilitaryMin??40,range=config.initialMilitaryRange??21;return minimum+Math.floor(Math.random()*range)}
function start(){if(!s.chosenStart||!s.byId.has(s.chosenStart)){toast("Seleciona primeiro um município válido no mapa.");return}s.player=s.chosenStart;s.diplomaticFaction=null;s.attackCommitment=ATTACK_COMMITMENT_DEFAULT;s.attackCooldownUntil=0;s.features.forEach(f=>{const k=id(f);s.owners.set(k,k);s.military.set(k,k===s.player?50:initialMilitary());s.militaryCaps.set(k,MILITARY_MAX)});s.selected=s.player;s.inspected=s.player;s.militaryCapSince.clear();s.militaryTransferTarget.clear();resetStats();s.running=true;setMapMode(s.mapMode,false);window.PBR?.diplomacy?.initialize?.();$("difficultyBadge").classList.remove("hidden");$("difficultyName").textContent=getDifficultyConfig().label;$("factionScreen").classList.add("is-hidden");$("mapInstruction").classList.add("hidden");$("playerColor").style.background=col(s.player);document.querySelector(".player-dot").style.background=col(s.player);$("setupCard").classList.add("hidden");$("gameControls").classList.remove("hidden");$("playerName").textContent=nm(s.byId.get(s.player));$("playerColor").style.background=col(s.player);s.paused=false;s.elapsed=0;s.lastAttacker=null;resetClockUI();closeCommandPanel();refresh();clearInterval(s.tickTimer);clearInterval(s.aiTimer);s.tickTimer=setInterval(tick,1000);s.aiTimer=setInterval(ai,aiInterval());toast("A batalha começou · dificuldade "+getDifficultyConfig().label.toLowerCase()+". Conquista os municípios vizinhos!")}
function resetClockUI(){s.speed=1;$("speedSelect").value="1";$("pauseBtn").textContent="Ⅱ Pausar";$("turnStat").textContent="DIA 1"}
function resetGame(){clearInterval(s.tickTimer);clearInterval(s.aiTimer);try{localStorage.removeItem("pbr:save:v1")}catch{};updateContinueButton();resetStats();document.dispatchEvent(new CustomEvent("pbr:reset"));s.militaryCapSince.clear();s.militaryTransferTarget.clear();s.running=false;s.paused=false;s.selected=null;s.inspected=null;s.diplomaticFaction=null;s.chosenStart=null;s.player=null;s.elapsed=0;resetClockUI();closeCommandPanel();setMapMode(s.mapMode,false);$("difficultyBadge").classList.add("hidden");$("factionScreen").classList.remove("is-hidden");$("factionSearch").value="";$("factionRegion").value="";$("factionSelectedName").textContent="Nenhuma facção escolhida";$("factionSelectedRegion").textContent="Escolhe um município para continuar";$("factionSelectedSwatch").style.background="#64758a";$("factionStartBtn").disabled=true;$("factionCount").textContent="308 / 308 facções";$("factionRegion").dispatchEvent(new Event("change"));s.features.forEach(f=>{const k=id(f);s.owners.set(k,k);s.military.set(k,initialMilitary());s.militaryCaps.set(k,MILITARY_MAX)});$("mapInstruction").classList.remove("hidden");$("mapInstruction").textContent="Toca num município para escolher a tua base";$("setupCard").classList.remove("hidden");$("gameControls").classList.add("hidden");$("startBtn").disabled=true;$("startChoice").textContent="Nenhum município selecionado";$("resultModal").classList.add("hidden");refresh()}
function regionCompletedBy(region,owner){const members=s.regionMembers.get(region)||[];return members.length>0&&members.every(k=>s.owners.get(k)===owner)}
function regenerateMilitary(){const capacityByFaction=new Map();for(const f of s.features){const owner=s.owners.get(id(f));if(!capacityByFaction.has(owner))capacityByFaction.set(owner,factionCapacityStats(owner))}for(const f of s.features){const k=id(f),owner=s.owners.get(k),rate=regenRate(k,capacityByFaction.get(owner)).total,current=s.military.get(k)||0,cap=maxMilitary(k),next=Number.isFinite(current)&&Number.isFinite(cap)?Math.max(0,Math.min(cap,current+rate*s.speed)):Math.max(0,Number.isFinite(cap)?cap:0);s.military.set(k,next);addStat(s.generated,k,next-current)}}
// A full, undisturbed municipality can channel its overflow into exactly one allied neighbour.
const MILITARY_CAP_WAIT=60, MILITARY_TRANSFER_RATE=1;
const strategic=(k,owner)=>owner!==s.player&&getDifficultyConfig().targetMode!=="simple"&&(window.PBR?.geology?.isStrategic(k,owner)||window.PBR?.resources?.isStrategic(k,owner))?1:0;
function updateMilitaryTransfers(){for(const f of s.features){const from=id(f),owner=s.owners.get(from),power=s.military.get(from)||0;if(power<maxMilitary(from)){s.militaryCapSince.delete(from);s.militaryTransferTarget.delete(from);continue}if(!s.militaryCapSince.has(from)){s.militaryCapSince.set(from,s.elapsed);continue}if(s.elapsed-s.militaryCapSince.get(from)<MILITARY_CAP_WAIT)continue;let target=s.militaryTransferTarget.get(from);if(!target||s.owners.get(target)!==owner||(s.military.get(target)||0)>=maxMilitary(target)||!(s.neighbors.get(from)||new Set()).has(target)){const candidates=[...(s.neighbors.get(from)||[])].filter(k=>s.owners.get(k)===owner&&(s.military.get(k)||0)<maxMilitary(k)).sort((a,b)=>strategic(b,owner)-strategic(a,owner)||(s.military.get(a)||0)-(s.military.get(b)||0)||a.localeCompare(b));target=candidates[0];if(target)s.militaryTransferTarget.set(from,target);else s.militaryTransferTarget.delete(from)}if(!target)continue;const current=s.military.get(target)||0,amount=Math.min(MILITARY_TRANSFER_RATE*s.speed,maxMilitary(target)-current);s.military.set(target,current+amount);addStat(s.received,target,amount);if(current+amount>=maxMilitary(target))s.militaryTransferTarget.delete(from)}}
function tick(){if(!s.running||s.paused||document.hidden)return;s.elapsed+=s.speed;window.PBR?.diplomacy?.expire?.();regenerateMilitary();updateMilitaryTransfers();const day="DIA "+(Math.floor(s.elapsed/60)+1);if($("turnStat").textContent!==day)$("turnStat").textContent=day;refresh()}
function counts(){const c=new Map();s.owners.forEach(o=>c.set(o,(c.get(o)||0)+1));return c}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function aiPlanForTarget(faction,to){
 const eligible=attackSourcesForTarget(to,faction);if(!eligible.length)return null;
 const config=getDifficultyConfig();
 // Preserve local reserves with the strongest source whenever it can win; otherwise coordinate all eligible municipalities.
 for(let percentage=config.minCommitment;percentage<=config.maxCommitment;percentage+=ATTACK_COMMITMENT_STEP){
  const individual=buildAttackPlan(to,faction,percentage,null,"individual");
  if(individual.wins&&individual.sources.length)return individual;
 }
 for(let percentage=config.minCommitment;percentage<=config.maxCommitment;percentage+=ATTACK_COMMITMENT_STEP){
  const combined=buildAttackPlan(to,faction,percentage,null,"combined");
  if(combined.wins&&combined.sources.length)return combined;
 }
 return null;
}
function aiTactic(faction){return getDifficultyConfig().tactic}
function aiCommitment(faction,to){return aiPlanForTarget(faction,to)?.commitment??null}
function aiTargetScore(faction,to,plan){
 const config=getDifficultyConfig(),region=reg(s.byId.get(to)),members=s.regionMembers.get(region)||[];
 const ownedInRegion=members.reduce((n,k)=>n+(s.owners.get(k)===faction?1:0),0);
 const completesRegion=members.length>0&&ownedInRegion+1>=members.length;
 const adjacent=[...(s.neighbors.get(to)||[])],friendly=adjacent.filter(k=>s.owners.get(k)===faction).length;
 const hostile=adjacent.filter(k=>s.owners.get(k)!==faction).length;
 const geology=window.PBR?.geology?.aiScore(faction,to,config)||0,resources=window.PBR?.resources?.aiScore(faction,to,config)||0;
 if(config.targetMode==="simple")return 100-plan.defence+geology+resources+Math.random()*4;
 const vulnerability=Math.max(0,18-plan.defence*.18)+Math.min(12,(plan.total/Math.max(1,plan.defence+1))*4);
 return vulnerability+geology+resources+(completesRegion?config.completionBonus:0)+(members.length?ownedInRegion/members.length*config.regionBonus:0)+(s.owners.get(to)===s.player?config.playerTargetBonus:0)+Math.min(3,friendly)*config.supportBonus+Math.min(5,hostile)*config.frontierBonus;
}
function chooseAiTarget(faction,ownedFeatures,opts,plans=new Map()){
 const config=getDifficultyConfig(),ranked=opts.map(to=>({to,score:aiTargetScore(faction,to,plans.get(to)||buildAttackPlan(to,faction,config.maxCommitment))}));
 ranked.sort((a,b)=>b.score-a.score);
 const shortlist=config.targetMode==="simple"?Math.max(1,Math.ceil(ranked.length*.35)):config.targetMode==="balanced"?Math.min(3,ranked.length):Math.min(2,ranked.length);
 return ranked[Math.floor(Math.random()*shortlist)]?.to;
}
// An upgrade burns 80 defenders for +1 capacity. On Normal and Hard the AI only pays when the troops
// are surplus: the municipality is full, no other faction borders it and no friendly neighbour has room.
function aiShouldUpgrade(k){
 const owner=s.owners.get(k),power=s.military.get(k)||0;
 if(owner===s.player||power<MILITARY_UPGRADE_COST)return false;
 if(!getDifficultyConfig().smartAi)return true;
 return power>=maxMilitary(k)&&[...(s.neighbors.get(k)||[])].every(n=>s.owners.get(n)===owner&&(s.military.get(n)||0)>=maxMilitary(n));
}
function ai(){
 if(!s.running||s.paused||document.hidden)return;
 window.PBR?.diplomacy?.aiCycle?.();
 const config=getDifficultyConfig();
 for(const f of s.features){const k=id(f);if(s.owners.get(k)!==s.player&&aiShouldUpgrade(k))upgradeMunicipality(k,true)}
 const members=new Map();s.features.forEach(f=>{const owner=s.owners.get(id(f));if(!members.has(owner))members.set(owner,[]);members.get(owner).push(f)});
 const active=shuffle([...members.keys()].filter(k=>k!==s.player));
 for(const faction of active.slice(0,Math.min(config.maxFactionsPerCycle,active.length))){
  const owned=members.get(faction)||[],targets=new Set();
  for(const f of owned){const from=id(f);if(s.owners.get(from)!==faction)continue;for(const to of targetsForOwner(from,faction))targets.add(to)}
  const viable=[...targets].map(to=>{const plan=aiPlanForTarget(faction,to);return plan?{to,plan}:null}).filter(Boolean);
  if(!viable.length)continue;
  const plans=new Map(viable.map(item=>[item.to,item.plan]));
  const preferred=chooseAiTarget(faction,owned,viable.map(item=>item.to),plans),move=viable.find(item=>item.to===preferred);
  if(!move)continue;
  const wasPlayerTarget=s.owners.get(move.to)===s.player,result=executeCombinedAttack(move.to,faction,move.plan);
  if(result.captured&&wasPlayerTarget)s.lastAttacker=faction;
 }
 refresh();winner();
}
function winner(){const c=counts();if(s.running&&s.player&&!c.has(s.player)){finishGame(false,s.lastAttacker);return}if(c.size===1)finishGame([...c.keys()][0]===s.player,[...c.keys()][0])}
function finishGame(won,w){s.running=false;s.paused=false;clearInterval(s.tickTimer);clearInterval(s.aiTimer);try{localStorage.removeItem("pbr:save:v1")}catch{}$("pauseBtn").textContent="Ⅱ Pausar";$("resultTitle").textContent=won?"Vitória!":"Derrota";$("resultText").textContent=won?"A tua facção controla os 308 municípios de Portugal.":(w?"A facção de "+nm(s.byId.get(w))+" eliminou a tua facção.":"A tua facção foi eliminada.");$("resultModal").classList.remove("hidden")}
function renderAttackTargets(){
 if(s.selected&&s.owners.get(s.selected)===s.player){
  const k=s.selected,targets=targetsForOwner(k,s.player),power=Math.floor(s.military.get(k)||0);
  let html='<div class="empty-state">Tropas locais: <strong>'+power+'/'+maxMilitary(k)+'</strong><br>Escolhe um alvo acessível.</div>';
  if(targets.length)html+='<div class="combined-source-list">'+targets.map(to=>{const sea=s.seaLinks.has(k+">"+to)||s.seaLinks.has(to+">"+k);return '<button type="button" class="target-btn source-select" data-target="'+esc(to)+'"><span><strong>'+esc(nm(s.byId.get(to)))+'</strong><small>'+(sea?"POR MAR":"POR TERRA")+'</small></span><b>PREPARAR ATAQUE →</b></button>'}).join("")+'</div>';
  return html;
 }
 const to=s.inspected;if(!to||s.owners.get(to)===s.player)return '<div class="empty-state">Seleciona um município teu no mapa.</div>';
 return '<div class="empty-state">Painel de ataque aberto. Escolhe Individual ou Combinado.</div>';
}
function upgradeMunicipality(k,automatic){
 const owner=s.owners.get(k),power=s.military.get(k)||0,currentCap=maxMilitary(k);
 if(!s.byId.has(k)||(!automatic&&owner!==s.player)||(automatic&&owner===s.player)||!Number.isFinite(power)||power<MILITARY_UPGRADE_COST||!Number.isSafeInteger(currentCap)||currentCap<MILITARY_MAX)return false;
 const nextCap=currentCap+MILITARY_CAP_INCREASE;if(!Number.isSafeInteger(nextCap)||nextCap<=currentCap)return false;
 s.military.set(k,power-MILITARY_UPGRADE_COST);addStat(s.spent,k,MILITARY_UPGRADE_COST);
 s.militaryCaps.set(k,nextCap);
 resetMilitaryTransfer(k);
 if(!automatic)toast(nm(s.byId.get(k))+" melhorado: limite máximo aumentado para "+maxMilitary(k)+".");
 return true;
}
function updateUI(){
 if(!s.features.length)return;
 const c=counts(),own=c.get(s.player)||0;$("ownedStat").textContent=s.running?own:"—";$("factionsStat").textContent=s.running?c.size:308;
 if(!s.running)return;$("panelOwned").textContent=own;
 if(s.mapMode==="diplomatic"){
  $("selectedTitle").textContent="Mapa diplomático";
  $("selectedHint").textContent=s.diplomaticFaction?"Territórios de "+nm(s.byId.get(s.diplomaticFaction))+" em destaque.":"Seleciona um município para consultar o seu controlo e estado diplomático.";
 }else if(s.mapMode==="geology"){
  $("selectedTitle").textContent="Mapa geológico";
  $("selectedHint").textContent="Toca num município para ver a rocha predominante e quem o controla.";
 }else if(s.mapMode==="livestock"||s.mapMode==="agriculture"){
  $("selectedTitle").textContent=s.mapMode==="livestock"?"Mapa pecuário":"Mapa agrícola";
  $("selectedHint").textContent="Toca num município para ver a sua especialização e quem o controla.";
 }else if(s.selected&&s.owners.get(s.selected)===s.player){
  const k=s.selected,f=s.byId.get(k),rate=regenRate(k),capacity=rate.atCapacity+"/"+rate.owned+" no limite ("+Math.round(rate.percentageAtCapacity*100)+"%)";
  $("selectedTitle").textContent=nm(f)+" · O teu município";
  let hint="Região: "+reg(f)+" · Força militar: "+Math.floor(s.military.get(k)||0)+"/"+maxMilitary(k)+" (+"+rate.total.toFixed(2)+"/s) · "+capacity+" · regeneração ×"+rate.multiplier.toFixed(2)+" · "+own+" municípios controlados.";
  const transfer=s.militaryTransferTarget.get(k),since=s.militaryCapSince.get(k);
  if(transfer)hint+=" Transferência automática para "+nm(s.byId.get(transfer))+".";
  else if(since!==undefined&&(s.military.get(k)||0)>=maxMilitary(k))hint+=" No limite: transferência automática em "+Math.max(0,MILITARY_CAP_WAIT-(s.elapsed-since))+"s.";
  $("selectedHint").textContent=hint;
 }else if(s.inspected){
  $("selectedTitle").textContent="Painel de ataque";
  $("selectedHint").textContent="Escolhe Individual ou Combinado para preparar o ataque.";
 }else{$("selectedTitle").textContent="Seleciona um município";$("selectedHint").textContent="Toca num território teu para consultar as tuas estatísticas."}
 setHTML("attackTargets",s.mapMode!=="standard"?'<div class="empty-state">Modo de inspeção · sem ações de ataque</div>':renderAttackTargets());
 const top=[...c].sort((a,b)=>b[1]-a[1]).slice(0,5);
document.dispatchEvent(new CustomEvent("pbr:update"));
 setHTML("ranking",top.map(([k,n])=>'<div class="rank-row"><span class="swatch" style="background:'+col(k)+'"></span><span>'+(k===s.player?"★ ":"")+esc(nm(s.byId.get(k)))+'</span><b>'+n+'</b></div>').join(""));
}
function syncViewButtons(){document.querySelectorAll(".view-btn").forEach(b=>{const active=b.dataset.view===s.view;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))});$("dockRegions").classList.toggle("active",s.view!=="municipality")}
function setView(v){if(!isView(v))return;if(s.view===v){refresh();return}s.view=v;syncViewButtons();buildRegions(v);refresh();if(s.map)requestAnimationFrame(()=>s.map.invalidateSize({pan:false}))}
function zoomArea(a){
 // On phones keep the target clear of the top toolbar and the bottom navigation.
 const phone=window.matchMedia("(max-width: 850px), (max-height: 500px) and (orientation: landscape) and (pointer: coarse)").matches;
 const options={paddingTopLeft:phone?[8,window.innerHeight<=500?56:112]:[20,20],paddingBottomRight:phone?[8,window.innerHeight<=500?60:88]:[20,20],maxZoom:a==="all"?6:a==="mainland"?8:a==="madeira"?10:8};
 const bounds={mainland:[[36.95,-9.55],[42.16,-6.18]],azores:[[36.9,-31.3],[39.75,-25]],madeira:[[32.38,-17.3],[33.13,-16.25]]};
 s.map.fitBounds(bounds[a]||[[32.4,-31.3],[42.16,-6.18]],options)
}
async function adjacency(){
  const response=await fetch("./data/municipality-adjacency.json");
  if(!response.ok)throw Error("Não foi possível carregar a rede local de fronteiras municipais.");
  const data=await response.json();
  if(data.municipalityCount!==s.features.length||!data.neighbors)throw Error("A rede de fronteiras não corresponde aos 308 municípios.");
  const ids=new Set(s.features.map(f=>id(f)));
  const next=new Map();
  for(const [municipality,neighbors] of Object.entries(data.neighbors)){
    if(!ids.has(municipality)||!Array.isArray(neighbors))throw Error("Dados de adjacência inválidos para "+municipality+".");
    const valid=new Set();
    for(const neighbor of neighbors){
      if(!ids.has(neighbor)||neighbor===municipality)throw Error("Vizinho municipal inválido: "+neighbor+".");
      valid.add(neighbor);
    }
    next.set(municipality,valid);
  }
  if(next.size!==s.features.length)throw Error("A rede local não contém todos os 308 municípios.");
  for(const [municipality,neighbors] of next){
    for(const neighbor of neighbors){
      if(!next.get(neighbor)?.has(municipality))throw Error("A fronteira entre "+municipality+" e "+neighbor+" não é simétrica.");
    }
  }
  s.neighbors=next;
  const links=[...next.values()].reduce((sum,set)=>sum+set.size,0)/2;
  console.info("Local municipality adjacency loaded:",{municipalities:next.size,links});
}
// Sea routes join the islands to each other and to the mainland; they count as neighbours.
const byDirectSeaRoute=(a,b)=>s.seaLinks.has(a+">"+b);
async function seaRoutes(){
  const response=await fetch(SEA_URL);
  if(!response.ok)throw Error("Não foi possível carregar as rotas marítimas.");
  const {routes}=await response.json();
  // Drawn under the territories, so the lines never intercept taps.
  s.map.createPane("seaRoutes").style.zIndex=380;
  s.map.getPane("seaRoutes").style.pointerEvents="none";
  const renderer=L.canvas({pane:"seaRoutes"});
  for(const {from,to,path} of routes){
    if(!s.neighbors.has(from)||!s.neighbors.has(to))throw Error("Rota marítima inválida: "+from+" – "+to+".");
    s.neighbors.get(from).add(to);s.neighbors.get(to).add(from);
    s.seaLinks.add(from+">"+to).add(to+">"+from);
    L.polyline(path,{pane:"seaRoutes",renderer,color:"#7fb0d4",weight:1.8,opacity:.7,dashArray:"5 7",interactive:false}).addTo(s.map);
  }
}
async function renderMunicipalitiesProgressively(features){const batchSize=24;for(let i=0;i<features.length;i+=batchSize){s.layer.addData({type:"FeatureCollection",features:features.slice(i,i+batchSize)});const done=Math.min(i+batchSize,features.length);$("loadingText").textContent="A desenhar municípios · "+done+" / "+features.length;await new Promise(resolve=>requestAnimationFrame(()=>resolve()));}}
function showFactionError(){$("factionCount").textContent="Erro";$("factionList").innerHTML='<div class="faction-empty">Não foi possível carregar o mapa.<br><button type="button" class="secondary-btn" onclick="location.reload()">Tentar novamente</button></div>'}
async function load(){try{$("loadingText").textContent="A carregar dados geográficos locais";const geoResponse=await fetch(DATA_URL);if(!geoResponse.ok)throw Error("Não foi possível ler os dados geográficos locais.");const geo=await geoResponse.json();if(!geo.features||geo.features.length!==308)throw Error("O conjunto de dados não contém os 308 municípios esperados.");s.features=geo.features;await adjacency();await seaRoutes();const groups=await (await fetch(NUTS2_GROUPS_URL)).json();s.features.forEach((f,i)=>{const k=idOf(f,i),region=reg(f);s.idByFeature.set(f,k);s.byId.set(k,f);s.owners.set(k,k);s.colors.set(k,"hsl("+((62+(i*137.508)%335)%360).toFixed(2)+" "+(36+i%3*7)+"% "+(48+i%4*4)+"%)");if(!s.regionMembers.has(region))s.regionMembers.set(region,[]);s.regionMembers.get(region).push(k)});for(const [name,regions] of Object.entries(groups))s.nuts2Members.set(name,regions.flatMap(r=>s.regionMembers.get(r)||[]));zoomArea("mainland");await renderMunicipalitiesProgressively(geo.features);renderFactionPicker();$("loading").classList.add("hidden");updateUI();updateContinueButton();setMapMode((()=>{try{return localStorage.getItem("pbr:ui:mapMode")||"standard"}catch{return "standard"}})(),false)}catch(e){console.error(e);const message=e.name==="AbortError"?"A ligação demorou demasiado tempo. Verifica a internet e tenta novamente.":e.message;$("loading").innerHTML='<strong>Não foi possível carregar o mapa.</strong><span>'+esc(message)+'</span><button class="secondary-btn" onclick="location.reload()">Tentar novamente</button>';showFactionError()}}
if(!window.L){$("loading").innerHTML='<strong>Não foi possível iniciar o mapa.</strong><span>Uma biblioteca essencial não carregou. Verifica a ligação à internet e tenta novamente.</span><button class="secondary-btn" onclick="location.reload()">Tentar novamente</button>';showFactionError()}else{initMap();/* PWA service worker is registered by app-shell.js. */document.querySelectorAll(".view-btn").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));$("mapModeSelect").addEventListener("change",e=>setMapMode(e.target.value));$("areaSelect").addEventListener("change",e=>zoomArea(e.target.value));$("startBtn").addEventListener("click",start);$("continueCampaignBtn").addEventListener("click",continueSavedGame);$("difficultyPicker").addEventListener("click",e=>{const button=e.target.closest("[data-difficulty]");if(button)setDifficulty(button.dataset.difficulty)});$("attackTargets").addEventListener("input",e=>{const slider=e.target.closest("[data-legacy-commitment]");if(slider)setAttackCommitment(slider.value)});$("attackTargets").addEventListener("click",e=>{const target=e.target.closest("[data-target]");if(target){mapClick(target.dataset.target);return}const mode=e.target.closest("[data-attack-mode]");if(mode){setAttackMode(mode.dataset.attackMode);return}const combined=e.target.closest("[data-combined-attack]");if(combined&&!combined.disabled)combinedAttack(combined.dataset.combinedAttack,s.attackCommitment,s.attackMode)});$("pauseBtn").addEventListener("click",()=>{s.paused=!s.paused;$("pauseBtn").textContent=s.paused?"▶ Continuar":"Ⅱ Pausar";toast(s.paused?"Partida pausada.":"Partida retomada.");updateUI()});$("speedSelect").addEventListener("change",e=>{s.speed=Number(e.target.value)||1;if(s.running){clearInterval(s.aiTimer);s.aiTimer=setInterval(ai,aiInterval());updateUI()}});$("restartBtn").addEventListener("click",()=>{if(confirm("Queres reiniciar a partida? Todo o progresso será perdido."))resetGame()});$("playAgainBtn").addEventListener("click",resetGame);$("menuToggle").addEventListener("click",()=>$("sidePanel").classList.contains("open")?closeCommandPanel():openCommandPanel());$("openPanelFab").addEventListener("click",openCommandPanel);$("dockCommand").addEventListener("click",openCommandPanel);$("dockMap").addEventListener("click",closeCommandPanel);$("dockRegions").addEventListener("click",()=>setView(s.view==="municipality"?"nuts":"municipality"));$("closePanel").addEventListener("click",closeCommandPanel);load();window.PBR={s,id,nm,reg,col,esc,setMapMode,refreshMap:restyleChanged,closeCommandPanel,refreshDiplomaticMap,setDiplomaticFaction,clearDiplomaticFaction,maxMilitary,regenRate,factionCapacityStats,factionRegionStats,regenerateMilitary,regionCompletedBy,buildAttackPlan,attackSourcesForTarget,targetsForOwner,canAttackFrom,validateAttackBeforeExecution,combinedAttack,setAttackCommitment,setAttackMode,normaliseCommitment,DIFFICULTIES,getDifficultyConfig,setDifficulty,aiInterval,aiPlanForTarget,aiShouldUpgrade,aiTargetScore,aiTactic,aiCommitment,executeCombinedAttack,upgradeMunicipality,mapClick,refresh,counts,MILITARY_MAX,MILITARY_UPGRADE_COST,MILITARY_CAP_INCREASE,MILITARY_BASE_REGEN,REGION_MILITARY_BONUS,MILITARY_CAP_WAIT,MILITARY_TRANSFER_RATE,ATTACK_COMMITMENT_MIN,ATTACK_COMMITMENT_MAX,ATTACK_COMMITMENT_STEP,ATTACK_COMMITMENT_DEFAULT,saveGame,continueSavedGame};}
})();