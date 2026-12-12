/* Region picker and summary for the NUTS III and NUTS II views. Read-only: it reads ownership from
   PBR and opens a municipality through the same PBR.mapClick a tap on the map uses. */
(()=>{"use strict";
const wrap=document.querySelector(".map-wrap");
if(!wrap)return;
const LEVELS={
 nuts:{label:"NUTS III",prop:"NUTIII_DSG",members:s=>s.regionMembers},
 nuts2:{label:"NUTS II",prop:"NUTII_DSG",members:s=>s.nuts2Members}
};
const card=document.createElement("section");
card.id="regionCard";card.className="region-card";card.hidden=true;card.setAttribute("aria-label","Região selecionada");
card.innerHTML='<div class="region-head"><select id="regionSelect"></select><b id="regionCount"></b><button type="button" id="regionToggle" aria-expanded="false" aria-controls="regionBody">Ver</button></div>'
 +'<div id="regionBody" class="region-body" hidden><dl><div><dt>Teus municípios</dt><dd data-stat="mine"></dd></div><div><dt>Tuas tropas</dt><dd data-stat="troops"></dd></div><div><dt>Controlo</dt><dd data-stat="holder"></dd></div></dl><p data-stat="bonus"></p><div id="regionList"></div></div>';
wrap.appendChild(card);
const select=card.querySelector("#regionSelect"),count=card.querySelector("#regionCount"),toggle=card.querySelector("#regionToggle"),body=card.querySelector("#regionBody"),list=card.querySelector("#regionList");
const stat=Object.fromEntries([...card.querySelectorAll("[data-stat]")].map(el=>[el.dataset.stat,el]));
for(const type of ["pointerdown","touchstart","wheel","dblclick"])card.addEventListener(type,e=>e.stopPropagation(),{passive:true});

const chosen={nuts:null,nuts2:null};
let level=null,listHtml="",focus=null,focusKey="";
const upper=name=>name.toLocaleUpperCase("pt-PT");
const write=(el,text)=>{if(el.textContent!==String(text))el.textContent=text};
const regionOf=(view,k)=>[...LEVELS[view].members(window.PBR.s)].find(([,members])=>members.includes(k))?.[0]||null;
const mineIn=(s,members)=>members.filter(k=>s.owners.get(k)===s.player);

// A gold dashed outline on the selected region, above the region borders and below the municipality selection.
function outline(view,name){
 const {s}=window.PBR,set=view&&s.regionSets[view],key=set?.layer&&name?view+"|"+name:"";
 if(key===focusKey)return;
 focusKey=key;
 if(!focus){if(!key)return;const pane=s.map.createPane("regionFocus");pane.style.zIndex=562;pane.style.pointerEvents="none";focus=L.geoJSON(null,{pane:"regionFocus",interactive:false,renderer:L.canvas({pane:"regionFocus"}),style:{color:"#ffd66b",weight:3,opacity:1,fillOpacity:0,dashArray:"8 5"}}).addTo(s.map)}
 focus.clearLayers();
 if(key)set.layer.eachLayer(l=>{if(l.feature.properties[LEVELS[view].prop]===name)focus.addData(l.feature)});
}
function fill(view){
 const names=[...LEVELS[view].members(window.PBR.s).keys()].sort((a,b)=>a.localeCompare(b,"pt-PT"));
 select.innerHTML=names.map(name=>'<option value="'+window.PBR.esc(name)+'">'+window.PBR.esc(upper(name))+'</option>').join("");
 select.setAttribute("aria-label","Selecionar região "+LEVELS[view].label);
}
function render(){
 const game=window.PBR,s=game?.s;
 const view=s?.running&&s.mapMode==="standard"&&LEVELS[s.view]?s.view:null;
 card.hidden=!view;
 if(!view){outline(null);return}
 const members=LEVELS[view].members(s);
 if(!members.has(chosen[view]))chosen[view]=regionOf(view,s.inspected||s.player)||regionOf(view,s.player);
 const name=chosen[view];
 if(level!==view){level=view;listHtml="";fill(view)}
 if(select.value!==name)select.value=name;
 outline(view,name);
 const keys=members.get(name)||[],mine=mineIn(s,keys),first=s.owners.get(keys[0]),holder=keys.every(k=>s.owners.get(k)===first)?first:null;
 const factions=new Set(keys.map(k=>s.owners.get(k))).size,faction=owner=>game.nm(s.byId.get(owner));
 write(count,mine.length+"/"+keys.length);
 count.setAttribute("aria-label","Tens "+mine.length+" de "+keys.length+" municípios");
 if(body.hidden)return;
 write(stat.mine,mine.length+" de "+keys.length);
 write(stat.troops,mine.reduce((sum,k)=>sum+Math.floor(s.military.get(k)||0),0).toLocaleString("pt-PT"));
 write(stat.holder,holder?(holder===s.player?"Tua":faction(holder)):"Dividida · "+factions+" facções");
 const bonus="+"+game.REGION_MILITARY_BONUS+"/s";
 write(stat.bonus,view==="nuts2"?"A NUTS II não tem bónus próprio: os bónus são por NUTS III."
  :holder===s.player?"Bónus regional "+bonus+" ativo nos teus municípios."
  :holder?"Bónus regional "+bonus+" ativo para "+faction(holder)+"."
  :"Faltam-te "+(keys.length-mine.length)+" municípios para ativar "+bonus+" em cada um.");
 let html="";
 if(view==="nuts2")html+="<h4>NUTS III</h4>"+[...s.regionMembers].filter(([,list])=>keys.includes(list[0])).map(([region,list])=>'<button type="button" data-region="'+game.esc(region)+'"><span>'+game.esc(upper(region))+'</span><small>'+mineIn(s,list).length+"/"+list.length+"</small></button>").join("");
 html+="<h4>Municípios</h4>"+[...keys].sort((a,b)=>faction(a).localeCompare(faction(b),"pt-PT")).map(k=>{const owner=s.owners.get(k);return '<button type="button" data-municipality="'+game.esc(k)+'"><i style="background:'+game.col(owner)+'"></i><span>'+game.esc(faction(k))+'</span><small>'+(owner===s.player?"Teu":game.esc(faction(owner)))+"</small></button>"}).join("");
 // Rebuilt only when ownership or the region changes, so buttons never move under a finger.
 if(html!==listHtml){listHtml=html;list.innerHTML=html}
}
function expand(open){body.hidden=!open;toggle.setAttribute("aria-expanded",String(open));toggle.textContent=open?"Fechar":"Ver";render()}
function zoomTo(keys){
 const {s}=window.PBR,bounds=L.geoJSON({type:"FeatureCollection",features:keys.map(k=>s.byId.get(k))}).getBounds();
 const height=s.map.getSize().y;
 s.map.fitBounds(bounds,{paddingTopLeft:[16,Math.min(150,height*.34)],paddingBottomRight:[16,Math.min(80,height*.2)],maxZoom:10});
}
toggle.addEventListener("click",()=>expand(body.hidden));
select.addEventListener("change",()=>{const {s}=window.PBR;chosen[level]=select.value;body.scrollTop=0;render();zoomTo(LEVELS[level].members(s).get(select.value))});
list.addEventListener("click",event=>{
 const region=event.target.closest("[data-region]"),municipality=event.target.closest("[data-municipality]");
 if(region){chosen.nuts=region.dataset.region;document.querySelector('.view-btn[data-view="nuts"]').click();zoomTo(window.PBR.s.regionMembers.get(chosen.nuts))}
 else if(municipality){expand(false);zoomTo([municipality.dataset.municipality]);window.PBR.mapClick(municipality.dataset.municipality)}
});
// Tapping a municipality on the map selects its region at both levels.
document.addEventListener("pbr:inspect",event=>{for(const view of Object.keys(LEVELS))chosen[view]=regionOf(view,event.detail.id);render()});
document.addEventListener("pbr:update",render);
document.addEventListener("pbr:regions",render);
document.addEventListener("pbr:map-mode",render);
document.addEventListener("pbr:reset",()=>{chosen.nuts=chosen.nuts2=level=null;expand(false);card.hidden=true;if(focus){focus.clearLayers();focusKey=""}});
})();
