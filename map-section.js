/* Collapsible "Territory Map" section. The choice is remembered for the browser session. */
(()=>{"use strict";
const KEY="pbr:map-collapsed",shell=document.querySelector(".game-shell"),wrap=document.querySelector(".map-wrap"),toggle=document.getElementById("mapToggle"),hint=document.getElementById("mapToggleHint");
if(!shell||!wrap||!toggle)return;
const stored=()=>{try{return sessionStorage.getItem(KEY)==="1"}catch{return false}};
const collapsed=()=>shell.classList.contains("map-collapsed");
function resizeMap(){window.PBR?.s?.map?.invalidateSize({pan:false})}
function apply(value){
 if(collapsed()===value)return;
 // The municipality panel lives inside the map, so it closes with it.
 if(value)document.querySelector('#muniDash:not(.hidden) [data-act="close"]')?.click();
 shell.classList.toggle("map-collapsed",value);
 toggle.setAttribute("aria-expanded",String(!value));
 hint.textContent=value?"Mostrar":"Ocultar";
 if(!value)resizeMap();
}
function choose(value){try{sessionStorage.setItem(KEY,value?"1":"0")}catch{}apply(value)}
toggle.addEventListener("click",()=>choose(!collapsed()));
// Anything that needs the map opens it first (capture phase: before the action itself runs).
document.addEventListener("click",event=>{
 if(collapsed()&&event.target.closest?.('#dockMap,#dockRegions,[data-geo="highlight"],[data-geo="focus"],[data-geo="show"],[data-res="highlight"],[data-res="focus"]'))choose(false);
},true);
new MutationObserver(()=>{if(collapsed()&&wrap.classList.contains("dash-open"))choose(false)}).observe(wrap,{attributes:true,attributeFilter:["class"]});
// Restore the choice once a campaign is running; picking a base always needs the map.
let running=false;
document.addEventListener("pbr:update",()=>{const now=Boolean(window.PBR?.s?.running);if(now===running)return;running=now;if(now&&stored())apply(true)});
document.addEventListener("pbr:reset",()=>{running=false;apply(false)});
})();
