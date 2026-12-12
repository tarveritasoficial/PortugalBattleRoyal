/* Presentation only: the player's totals, read from the engine, and small visual feedback. */
(()=>{"use strict";
const card=document.querySelector("#gameControls .player-card");
if(!card)return;
const strip=document.createElement("div");
strip.id="resourceStrip";strip.className="resource-strip";
strip.innerHTML=[["troops","Tropas"],["regen","Regeneração"],["full","No limite"]].map(([key,label])=>'<div data-stat="'+key+'"><small>'+label+'</small><strong>—</strong></div>').join("");
card.after(strip);
const cells=Object.fromEntries([...strip.children].map(el=>[el.dataset.stat,el.querySelector("strong")]));
function set(key,text){if(cells[key].textContent!==text)cells[key].textContent=text}
// Restart a CSS animation on an element.
function play(el,name){if(!el)return;el.classList.remove(name);void el.offsetWidth;el.classList.add(name)}
let selected=null,owned=null;
function render(){
 const game=window.PBR,s=game?.s;
 if(!s?.running||!s.player)return;
 const stats=game.factionCapacityStats(s.player);
 if(s.inspected!==selected){selected=s.inspected;play(s.map.getPane("selection"),"pulse")}
 if(owned!==null&&stats.owned!==owned){const tone=stats.owned>owned?"gain":"loss";for(const el of [document.getElementById("ownedStat"),document.getElementById("panelOwned"),cells.troops]){el?.classList.remove("gain","loss");play(el,tone)}}
 owned=stats.owned;
 let troops=0,cap=0,regen=0;
 for(const [k,owner] of s.owners){if(owner!==s.player)continue;const power=s.military.get(k)||0,max=game.maxMilitary(k);troops+=Math.floor(power);cap+=max;if(power<max)regen+=game.regenRate(k,stats).total}
 set("troops",troops.toLocaleString("pt-PT")+" / "+cap.toLocaleString("pt-PT"));
 set("regen","+"+Number(regen.toFixed(1)).toLocaleString("pt-PT")+"/s");
 set("full",stats.atCapacity+" / "+stats.owned);
}
document.addEventListener("pbr:update",render);
document.addEventListener("pbr:reset",()=>{selected=owned=null});
render();
})();
