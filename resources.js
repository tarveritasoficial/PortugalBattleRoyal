/* Livestock and agriculture resource maps.
   Observations are sourced from the JSON datasets; missing municipal values are never
   converted to zero or inferred from regional totals. Ownership always comes from PBR. */
(() => {
"use strict";
const CONFIG = {
  livestock: {url:"./data/livestock_resources.json", title:"Pecuária", unit:"animais", empty:"Não existem ainda observações municipais validadas para esta categoria."},
  agriculture: {url:"./data/agricultural_resources.json", title:"Especialização agrícola", unit:"especialização", empty:"Não existem municípios classificados para esta cultura."},
};
const MONOPOLY = Object.freeze({regenBonus: 0.10, stackFamilies: true});
const P=()=>window.PBR, $=id=>document.getElementById(id);
const esc=v=>P().esc(v);
const validObservation=row=>!!row&&(row.status==="classified"||(row.status!=="unavailable"&&row.value!==null&&row.value!==undefined&&Number.isFinite(Number(row.value))&&Number(row.value)>=0));
const dbs=new Map(), records=new Map(), members=new Map();
let activeCategory=null, panelOpen=false, expanded=null, held=null;
const bonusCache=new Map();
const rendered=new Map();
const setMarkup=(el,html)=>{if(rendered.get(el)!==html){rendered.set(el,html);el.innerHTML=html}};
const family=()=>P().s.mapMode==="livestock"?"livestock":"agriculture";
const db=()=>dbs.get(family());
const category=id=>db()?.categories.find(c=>c.id===id);
const rowsFor=k=>[...(records.get(family())?.get(k)?.values()||[])];
const record=(k,catId=activeCategory)=>{const rows=rowsFor(k);if(catId)return rows.find(row=>row.category_id===catId)||null;return rows.filter(validObservation).sort((a,b)=>(Number(b.value)||0)-(Number(a.value)||0))[0]||null};
const ownerName=o=>{const f=P().s.byId.get(o);return f?P().nm(f):"—"};
function prepare(f, data){
 const byId=new Map(), byCategory=new Map(data.categories.map(c=>[c.id,[]]));
 for(const row of data.municipalities||[]){
  // Do not depend on campaign GeoJSON readiness: resources.js and game.js load asynchronously.
  // Keep all validated municipality records; map features request their IDs when painted.
  if(!byCategory.has(row.category_id))continue;
  const k=String(row.municipality_id);
  if(!byId.has(k))byId.set(k,new Map());byId.get(k).set(row.category_id,row);if(validObservation(row))byCategory.get(row.category_id).push(k);
 }
 records.set(f,byId);members.set(f,byCategory);
}
function availableRows(f,catId){
 const byId=records.get(f);return (members.get(f)?.get(catId)||[]).map(k=>({id:k,row:byId.get(k)?.get(catId)})).filter(x=>validObservation(x.row));
}
function holder(f,catId){
 const ids=members.get(f)?.get(catId)||[];
 if(!ids.length)return null;
 const owners=P().s.owners, first=owners.get(ids[0]);
 return ids.every(k=>owners.get(k)===first)?first:null;
}
function monopoliesOf(f,owner){return (dbs.get(f)?.categories||[]).filter(c=>holder(f,c.id)===owner).map(c=>c.id)}
function regenBonus(owner){return !owner||!P().s.running?0:(bonusCache.get(owner)||0)}
function aiScore(faction,to,config={}){let score=0;for(const f of ["livestock","agriculture"]){const cats=dbs.get(f)?.categories||[];for(const c of cats){const ids=members.get(f)?.get(c.id)||[];if(!ids.length||!ids.includes(String(to)))continue;const mine=ids.filter(k=>P().s.owners.get(k)===faction).length;const weight=Number(config.geologyBonus)||0;score+=weight*(mine+1)/ids.length;if(mine+1>=ids.length)score+=weight;const current=holder(f,c.id);if(current&&current!==faction)score+=Number(config.geologyDenial)||0}}return score}
function isStrategic(k,owner){for(const f of ["livestock","agriculture"]){for(const c of dbs.get(f)?.categories||[]){const ids=members.get(f)?.get(c.id)||[];if(ids.includes(k)&&P().s.owners.get(k)===owner){const mine=ids.filter(id=>P().s.owners.get(id)===owner).length;if(mine===ids.length||(mine>=2&&mine/ids.length>=0.5))return true}}}return false}
function stats(f,catId){
 const ids=members.get(f)?.get(catId)||[], s=P().s, byOwner=new Map();
 for(const k of ids){const o=s.owners.get(k);byOwner.set(o,(byOwner.get(o)||0)+1)}
 const values=availableRows(f,catId), totalValue=values.reduce((sum,x)=>sum+Number(x.row.value),0);
 return {total:ids.length,player:ids.filter(k=>s.owners.get(k)===s.player).length,holder:holder(f,catId),
  leader:[...byOwner].filter(([o])=>o!==s.player).sort((a,b)=>b[1]-a[1])[0]||null,
  measured:values.length,totalValue,missing:ids.filter(k=>s.owners.get(k)!==s.player)};
}
function style(feature,selected){
 const {s,id}=P(),k=id(feature),row=record(k),valid=validObservation(row),cat=category(valid?row.category_id:null),owner=s.owners.get(k);
 const out={color:"#344357",weight:.65,opacity:1,fillColor:cat?.color||"#8994a3",fillOpacity:valid?0.88:0.22,dashArray:null};
 if(row?.status==="estimated")Object.assign(out,{dashArray:"3 2",weight:1.2});
 if(activeCategory){
  if(!valid||row?.category_id!==activeCategory)return {...out,color:"#9aa5b2",weight:.35,fillOpacity:.08};
  if(holder(family(),activeCategory)===owner)Object.assign(out,{color:"#ffca58",weight:2.7});
  if(owner===s.player)Object.assign(out,{color:"#ffffff",weight:2.1});
 }
 if(selected)Object.assign(out,{color:"#0b1422",weight:3.1,fillOpacity:1});
 return out;
}
function hoverText(k){
 const f=P().s.byId.get(k),row=record(k),cat=category(row?.category_id);
 const value=row?.status==="classified"?"especialização territorial":row&&validObservation(row)?Number(row.value).toLocaleString("pt-PT")+" "+(db()?.metadata?.measurement_unit||CONFIG[family()].unit):"sem classificação";
 return "<b>"+esc(P().nm(f))+"</b><br>"+esc(cat?.name_pt||"Sem observação") +" · "+esc(value);
}
function focus(catId,fit){
 activeCategory=activeCategory===catId?null:catId;
 if(activeCategory!==null)activeCategory=catId;
 renderLegend();renderPanel();P().refreshMap();
 if(fit){
  const ids=members.get(family())?.get(catId)||[],features=ids.map(k=>P().s.byId.get(k)).filter(Boolean);
  if(features.length)P().s.map.fitBounds(L.geoJSON(features).getBounds(),{paddingTopLeft:[12,110],paddingBottomRight:[12,130],maxZoom:9});
 }
}
function info(k){
 const box=$("resourceInfo"),s=P().s,f=s.byId.get(k);
 if(!box||!f)return;
 const owner=s.owners.get(k),unit=db()?.metadata?.measurement_unit||CONFIG[family()].unit;
 const rows=rowsFor(k).filter(row=>!activeCategory||row.category_id===activeCategory).sort((a,b)=>Number(b.value||0)-Number(a.value||0));
 const valid=rows.filter(validObservation);
 const observations=(valid.length?valid:rows).map(row=>{
  const cat=category(row.category_id),value=row.status==="classified"?"Especialização dominante":validObservation(row)?Number(row.value).toLocaleString("pt-PT")+" "+unit:"Não disponível";
  return '<div class="res-observation"><b>'+esc(cat?.name_pt||row.category_id)+'</b><span>'+esc(value)+'</span><small>'+esc(row.reference_year||"—")+" · "+esc(row.status==="classified"?"Classificação territorial":row.status==="estimated"?"Estimativa":row.status==="measured"?"Medido":"Sem dados")+" · "+esc(row.source||"Fonte não indicada")+'</small></div>';
 }).join("");
 const heading=activeCategory?(category(activeCategory)?.name_pt||CONFIG[family()].title):CONFIG[family()].title;
 box.dataset.id=k;box.classList.remove("hidden");
 setMarkup(box,'<div class="res-info-head"><i style="background:'+(category(activeCategory)?.color||"#8994a3")+'"></i><span><small>'+esc(heading)+'</small><strong>'+esc(P().nm(f))+'</strong></span><button type="button" data-res="close-info" aria-label="Fechar">×</button></div>'+
 '<dl><dt>Controlo político</dt><dd>'+esc(owner===s.player?"Tu":ownerName(owner))+'</dd></dl><div class="res-observations">'+(observations||'<p>Não disponível</p>')+'</div>'+
 '<p class="res-caveat">'+(valid.length?(valid.some(row=>row.status==="classified")?"Classificação territorial qualitativa para o jogo; não representa efetivos reais.":"Valores municipais publicados; as categorias são independentes."):"Município sem classificação.")+'</p>');
}
function closeInfo(){const el=$("resourceInfo");if(el){el.classList.add("hidden");delete el.dataset.id}}
function renderLegend(){
 const el=$("resourceLegend");if(!el)return;
 const f=family(),data=dbs.get(f),visible=P().s.running&&["livestock","agriculture"].includes(P().s.mapMode);
 el.classList.toggle("hidden",!visible);
 if(!visible){closeInfo();return}
 if(!data){setMarkup(el,'<strong>Não foi possível carregar os dados de recursos.</strong>');return}
 const cats=data.categories.map(c=>{
  const st=stats(f,c.id),selected=activeCategory===c.id;
  return '<button type="button" class="res-chip'+(selected?' active':'')+'" data-res="focus" data-category="'+esc(c.id)+'" aria-pressed="'+selected+'"><i style="background:'+c.color+'"></i>'+esc(c.name_pt)+' <b>'+st.total+'</b></button>';
 }).join("");
 const measured=[...data.categories].reduce((n,c)=>n+availableRows(f,c.id).length,0);
 setMarkup(el,'<div class="res-legend-head"><span>'+esc(data.title?.pt||CONFIG[f].title)+' · '+measured+' municípios classificados</span><button type="button" class="res-primary" data-res="panel">Monopólios</button></div><div class="res-chips">'+cats+'</div><p class="res-warning">'+(measured?(f==="livestock"?"Cada município tem uma única especialização pecuária atribuída. A classificação é qualitativa, não estatística.":"Classificação qualitativa de jogo: cada município tem uma especialização agrícola dominante. Não representa toneladas nem produção oficial. Seleciona uma categoria para filtrar o mapa."):"Dados municipais ainda não validados: o mapa permanece neutro.")+'</p>');
}
function card(c){
 const f=family(),st=stats(f,c.id),mine=st.holder===P().s.player,has=st.total>0;
 const status=!has?"Sem dados":mine?"MONOPÓLIO TEU":st.holder?"Monopólio de "+ownerName(st.holder):"Disputado";
 const source=(db()?.metadata?.preferred_source||"Fonte não indicada");
 const open=expanded===c.id;
 return '<article class="res-card'+(mine?" mine":st.holder?" rival":"")+'"><header><i style="background:'+c.color+'"></i><h3>'+esc(c.name_pt)+'</h3><span>'+status+'</span></header>'+
 '<div class="res-bar"><i style="width:'+(st.total?st.player/st.total*100:0)+'%"></i></div><dl><div><dt>Municípios</dt><dd>'+st.total+'</dd></div><div><dt>Teus</dt><dd>'+st.player+'</dd></div><div><dt>Observações</dt><dd>'+st.measured+'</dd></div><div><dt>'+(f==="livestock"?"Especialização":"Tipo de produção")+'</dt><dd>'+(f==="livestock"?"Uma por concelho":st.measured?"Qualitativa":"—")+'</dd></div></dl>'+
 '<p>Fonte de referência: '+esc(source)+'. '+(has?"O controlo é calculado pelos municípios classificados nesta categoria.":"Ainda não há municípios classificados com dados validados; não existe monopólio calculável.")+'</p>'+
 '<div class="res-actions"><button class="res-primary" type="button" data-res="highlight" data-category="'+esc(c.id)+'">Ver no mapa</button><button type="button" data-res="missing" data-category="'+esc(c.id)+'" '+(!st.missing.length?"disabled":"")+'>'+ (open?"Ocultar":"Municípios em falta")+' ('+st.missing.length+')</button></div>'+
 (open&&st.missing.length?'<div class="res-missing">'+st.missing.slice(0,40).map(k=>'<span>'+esc(P().nm(P().s.byId.get(k)))+' · '+esc(ownerName(P().s.owners.get(k)))+'</span>').join("")+'</div>':'')+'</article>';
}
function renderPanel(){
 const panel=$("resourcePanel");if(!panel)return;
 panel.classList.toggle("hidden",!panelOpen);if(!panelOpen)return;
 const data=db(),f=family(),active=monopoliesOf(f,P().s.player).length>0,bonus=Math.round(MONOPOLY.regenBonus*100);
 setMarkup(panel.querySelector(".res-panel-body"),'<p class="res-note">Cada família concede +'+bonus+'% de regeneração militar quando controlas pelo menos um monopólio dessa família. Monopólios da mesma família não acumulam; Pecuária e Agricultura acumulam entre si. A perda de um município retira imediatamente o monopólio.</p>'+
 '<p class="res-family-bonus">Bónus desta família: <strong>'+(active?"ATIVO · +"+bonus+"%":"INATIVO")+'</strong></p>'+
 (data?.categories||[]).map(card).join(""));
}
function openPanel(){panelOpen=true;renderPanel()}
function closePanel(){panelOpen=false;renderPanel()}
function notify(message,kind){const stack=$("resourceNotices"),el=document.createElement("div");el.className="res-notice "+kind;el.textContent=message;stack.appendChild(el);while(stack.children.length>3)stack.firstChild.remove();setTimeout(()=>el.remove(),4500)}
function checkMonopolies(){if(!P().s.running){bonusCache.clear();return}const now=new Map(["livestock","agriculture"].map(f=>[f,new Map((dbs.get(f)?.categories||[]).map(c=>[c.id,holder(f,c.id)]))]));const familyCount=new Map();for(const f of ["livestock","agriculture"]){const owners=new Set([...now.get(f).values()].filter(Boolean));for(const owner of owners)familyCount.set(owner,(familyCount.get(owner)||0)+1)}bonusCache.clear();for(const [owner,count] of familyCount)bonusCache.set(owner,MONOPOLY.regenBonus*(MONOPOLY.stackFamilies?count:Math.min(1,count)));if(!held){held=now;return}for(const f of ["livestock","agriculture"]){for(const c of dbs.get(f)?.categories||[]){const before=held.get(f)?.get(c.id)||null,after=now.get(f)?.get(c.id)||null;if(before===after)continue;if(before===P().s.player)notify("Perdeste o monopólio de "+c.name_pt+".","lost");if(after===P().s.player)notify("Monopólio de "+c.name_pt+"! +"+Math.round(MONOPOLY.regenBonus*100)+"% de regeneração da família.","gained");else if(after)notify(ownerName(after)+" obteve o monopólio de "+c.name_pt+".","rival")}}held=now}
function handle(e){
 const el=e.target.closest("[data-res]");if(!el)return;
 const action=el.dataset.res,cat=el.dataset.category;
 if(action==="panel")openPanel();
 else if(action==="close-panel")closePanel();
 else if(action==="close-info")closeInfo();
 else if(action==="focus"||action==="highlight"){
  const show=action==="highlight";activeCategory=!show&&activeCategory===cat?null:cat;
  if(show){closePanel();P().closeCommandPanel()}
  P().setMapMode(family());renderLegend();renderPanel();P().refreshMap();
  if(show){const ids=members.get(family())?.get(cat)||[],features=ids.map(k=>P().s.byId.get(k)).filter(Boolean);if(features.length)P().s.map.fitBounds(L.geoJSON(features).getBounds(),{paddingTopLeft:[12,110],paddingBottomRight:[12,130],maxZoom:9})}
 }
 else if(action==="missing"){expanded=expanded===cat?null:cat;renderPanel()}
}
function buildUI(){
 const wrap=document.querySelector(".map-wrap");
 for(const [id,cls] of [["resourceLegend","res-legend hidden"],["resourceInfo","res-info hidden"]]){
  const el=document.createElement("aside");el.id=id;el.className=cls;wrap.appendChild(el);el.addEventListener("click",handle);
  for(const type of ["pointerdown","touchstart","wheel","dblclick"])el.addEventListener(type,e=>e.stopPropagation(),{passive:true});
 }
 const notices=document.createElement("div");notices.id="resourceNotices";notices.className="res-notices";notices.setAttribute("role","status");document.body.appendChild(notices);
 const panel=document.createElement("div");panel.id="resourcePanel";panel.className="res-panel hidden";
 panel.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="resPanelTitle"><header><h2 id="resPanelTitle">Monopólios de recursos</h2><button type="button" data-res="close-panel" aria-label="Fechar">×</button></header><div class="res-panel-body"></div></section>';
 panel.addEventListener("click",e=>e.target===panel?closePanel():handle(e));document.body.appendChild(panel);
 document.addEventListener("pbr:inspect",e=>{if(["livestock","agriculture"].includes(P().s.mapMode))info(e.detail.id)});
 document.addEventListener("pbr:update",()=>{checkMonopolies();renderLegend();renderPanel();const k=$("resourceInfo")?.dataset.id;if(k)info(k)});
 let currentFamily=null;
 document.addEventListener("pbr:map-mode",e=>{const nextFamily=["livestock","agriculture"].includes(e.detail.mode)?e.detail.mode:null;if(nextFamily!==currentFamily){activeCategory=null;expanded=null;closeInfo();closePanel();currentFamily=nextFamily}renderLegend()});
 document.addEventListener("pbr:reset",()=>{activeCategory=null;expanded=null;held=null;bonusCache.clear();closePanel();closeInfo();renderLegend();$("resourceNotices").textContent=""});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&panelOpen)closePanel()});
}
async function load(){
 for(const f of Object.keys(CONFIG)){
  try{const response=await fetch(CONFIG[f].url);if(!response.ok)throw Error("HTTP "+response.status);const data=await response.json();if(!Array.isArray(data.categories)||!Array.isArray(data.municipalities))throw Error("Formato de dados inválido");dbs.set(f,data);prepare(f,data)}
  catch(error){console.error("Resource data load failed:",f,error)}
 }
 if(P().s.running)checkMonopolies();
 renderLegend();
 // Resource data may finish loading after the campaign map has already been drawn.
 // Force Leaflet to repaint every municipality so the selected resource layer is visible.
 if(P().s.map)P().refreshMap();
}
if(window.PBR){buildUI();window.PBR.resources={CONFIG,dbs,records,members,prepare,rowsFor,record,stats,holder,monopoliesOf,regenBonus,aiScore,isStrategic,checkMonopolies,style,hoverText,ready:load()}}
})();
