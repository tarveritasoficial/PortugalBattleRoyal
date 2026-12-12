(() => {
"use strict";
const CONFIG = Object.freeze({
  initialRelationship: 0,
  durations: { nap: 180, alliance: 240, peace: 180 },
  proposalLifetime: 30,
  proposalCooldown: 45,
  aiInterval: 8,
  modifiers: { acceptNap: 10, acceptAlliance: 15, acceptPeace: 10, reject: -2, breakNap: -25, breakAlliance: -35, attackAlly: -50, declareWar: -12, successfulAlliance: 1 },
  thresholds: { nap: 5, alliance: 28, peace: -5 },
  maxPendingPerFaction: 3
});
const $ = id => document.getElementById(id);
const pairKey = (a,b) => [String(a),String(b)].sort().join("::");
const clamp = n => Math.max(-100, Math.min(100, n));
const esc = value => window.PBR?.esc ? window.PBR.esc(String(value ?? "")) : String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const TYPES = { nap:"Pacto de não-agressão", alliance:"Aliança militar", peace:"Tratado de paz" };
const LABELS = { hostile:"Hostil", unfriendly:"Desfavorável", neutral:"Neutro", friendly:"Amigável", allied:"Aliado" };
const state = { relations:new Map(), treaties:new Map(), proposals:[], wars:new Set(), history:[], cooldowns:new Map(), brokenTreaties:new Map(), lastAiAt:0, aiCursor:0, serial:0, selected:null, filter:"all", neighboursOnly:true, search:"", territoryFilter:"all", notice:null, noticeTimer:null, initialized:false };
const game = () => window.PBR?.s;
const factions = () => {
  const s=game(); if(!s) return [];
  return [...new Set([...s.owners.values()])].filter(Boolean);
};
const name = id => { const s=game(); const f=s?.byId.get(id); return f ? window.PBR.nm(f) : String(id); };
const relation = (a,b) => a===b ? 100 : (state.relations.get(pairKey(a,b)) ?? CONFIG.initialRelationship);
const category = score => score<=-60?"hostile":score<=-20?"unfriendly":score<20?"neutral":score<60?"friendly":"allied";
const adjust = (a,b,delta) => {
  if(!a||!b||a===b)return;
  const key=pairKey(a,b); state.relations.set(key,clamp(relation(a,b)+delta)); persist();
};
const treaty = (a,b) => { const current=state.treaties.get(pairKey(a,b)); return current&&Number(current.expiresAt)>elapsed()?current:null; };
const atWar = (a,b) => state.wars.has(pairKey(a,b));
const canAttack = (a,b) => !a || !b || a===b || !treaty(a,b);
const elapsed = () => Number(game()?.elapsed)||0;
const notify = message => {
  let el=$("diplomacyNotice");
  if(!el){el=document.createElement("div");el.id="diplomacyNotice";el.className="diplomacy-notice";($("noticeDock")||document.body).appendChild(el)}
  el.textContent=message;el.classList.add("show");clearTimeout(state.noticeTimer);
  state.noticeTimer=setTimeout(()=>el.classList.remove("show"),3200);
};
// One attack touches many relationships: write the save once after the batch, not once per change.
let persistQueued=false;
const persist = () => {
  if(persistQueued)return;
  persistQueued=true;Promise.resolve().then(flushSave);
};
const flushSave = () => {
  persistQueued=false;
  try {
    localStorage.setItem("pbr:diplomacy:v1",JSON.stringify({
      version:1, player:game()?.player, elapsed:elapsed(),
      relations:[...state.relations], treaties:[...state.treaties], proposals:state.proposals.slice(-100),
      wars:[...state.wars], history:state.history.slice(-100), cooldowns:[...state.cooldowns], brokenTreaties:[...state.brokenTreaties], lastAiAt:state.lastAiAt, serial:state.serial
    }));
    window.PBR?.saveGame?.();
  } catch(error) { console.warn("Diplomacy state could not be persisted",error); }
};
const record = (event,details={}) => {
  state.history.push({at:elapsed(),event,...details});
  if(state.history.length>200)state.history.splice(0,state.history.length-200);
  persist();
};
const initialize = () => {
  const s=game(); if(!s?.running)return;
  document.body.classList.add("diplomacy-active");
  state.relations.clear();state.treaties.clear();state.proposals=[];state.wars.clear();state.history=[];state.cooldowns.clear();state.brokenTreaties.clear();state.lastAiAt=elapsed();state.serial=0;state.selected=null;state.filter="all";state.search="";state.initialized=true;
  // Neutral/default relationships are implicit; only changed pairs are stored.
  persist(); render();
};
let mainlandFeatureCache=null;
const mainlandFeatures = () => {
  const s=game();if(!s?.features)return [];
  if(mainlandFeatureCache)return mainlandFeatureCache;
  return mainlandFeatureCache=s.features.filter(feature=>{
    const coordinates=feature?.geometry?.coordinates;if(!coordinates)return false;
    let minLng=Infinity,maxLng=-Infinity,minLat=Infinity,maxLat=-Infinity;
    const stack=[coordinates];
    while(stack.length){const node=stack.pop();if(!Array.isArray(node))continue;
      if(typeof node[0]==="number"&&typeof node[1]==="number"){const [lng,lat]=node;minLng=Math.min(minLng,lng);maxLng=Math.max(maxLng,lng);minLat=Math.min(minLat,lat);maxLat=Math.max(maxLat,lat);}
      else for(const child of node)stack.push(child);
    }
    return minLng>=-9.8&&maxLng<=-5.7&&minLat>=36.6&&maxLat<=42.4;
  });
};
const factionTerritoryStats = faction => {
  const s=game(),mainland=mainlandFeatures(),ids=new Set(mainland.map(feature=>window.PBR.id(feature)));
  const owned=mainland.filter(feature=>s.owners.get(window.PBR.id(feature))===faction);
  const remaining=new Set(owned.map(feature=>window.PBR.id(feature)));let components=0;
  while(remaining.size){components++;const first=remaining.values().next().value,queue=[first];remaining.delete(first);
    while(queue.length){const current=queue.shift();for(const next of s.neighbors?.get(current)||[]){if(remaining.has(next)&&ids.has(next)){remaining.delete(next);queue.push(next);}}}
  }
  return {count:owned.length,total:mainland.length,percentage:mainland.length?owned.length/mainland.length*100:0,components};
};
const territoryFilterFactions = (filter=state.territoryFilter) => {
  const counts=territoryCounts();
  return factions().filter(id=>{
    if(filter==="mine")return id===game()?.player;
    if(id===game()?.player)return filter==="all";
    const status=getDiplomaticStatus(game()?.player,id);
    return filter==="all"||(filter==="alliance"&&status==="alliance")||(filter==="peace"&&status==="peace")||(filter==="nap"&&status==="nap")||(filter==="war"&&status==="war");
  }).sort((a,b)=>(counts.get(b)||0)-(counts.get(a)||0)||name(a).localeCompare(name(b),"pt-PT"));
};
const mainlandCounts = () => {
  const s=game(),result=new Map();
  for(const feature of mainlandFeatures()){const owner=s.owners.get(window.PBR.id(feature));result.set(owner,(result.get(owner)||0)+1);}
  return result;
};
const territoryFactionRow = (id,counts) => {
  const player=game()?.player,selected=game()?.diplomaticFaction===id;
  const status=id===player?"A TUA FACÇÃO":getDiplomaticStatus(player,id)==="war"?"EM GUERRA":getDiplomaticStatus(player,id)==="alliance"?"ALIADA":getDiplomaticStatus(player,id)==="nap"?"NÃO-AGRESSÃO":"EM PAZ";
  return '<button type="button" class="dip-territory-faction'+(selected?' selected':'')+'" data-dip="territory-select" data-id="'+esc(id)+'"><i style="background:'+esc(window.PBR.col(id))+'"></i><span><strong>'+esc(name(id))+'</strong><small>'+status+'</small></span><b>'+(counts.get(id)||0)+'</b></button>';
};
const territoryCounts = () => {
  const result=new Map();const s=game();
  for(const owner of s.owners.values())result.set(owner,(result.get(owner)||0)+1);
  return result;
};
// Faction -> neighbouring faction -> ids of that neighbour's municipalities touching it (land borders and sea routes).
const factionBorders = faction => {
  const s=game(),result=new Map();
  for(const [id,owner] of s.owners){
    if(owner!==faction)continue;
    for(const next of s.neighbors?.get(id)||[]){
      const other=s.owners.get(next);
      if(!other||other===faction)continue;
      if(!result.has(other))result.set(other,new Set());
      result.get(other).add(next);
    }
  }
  return result;
};
const militaryStrength = faction => {
  const s=game();let total=0;
  for(const [id,owner] of s.owners)if(owner===faction)total+=Number(s.military.get(id)||0);
  return total;
};
const powerProfile = faction => ({territories:territoryCounts().get(faction)||0,military:militaryStrength(faction)});
const commonEnemy = (a,b) => {
  const enemies=faction=>new Set([...state.wars].map(key=>key.split("::")).filter(pair=>pair.includes(faction)).map(pair=>pair.find(id=>id!==faction)));
  const left=enemies(a);return [...enemies(b)].some(id=>left.has(id));
};
const hasPending = (a,b,type) => state.proposals.some(p=>p.status==="pending"&&pairKey(p.sender,p.recipient)===pairKey(a,b)&&(!type||p.type===type));
const createProposal = (sender,recipient,type) => {
  if(!TYPES[type]||sender===recipient||treaty(sender,recipient)||hasPending(sender,recipient))return null;
  if((type==="peace")!==atWar(sender,recipient))return null;
  const p={id:"dip-"+(++state.serial),sender,recipient,type,createdAt:elapsed(),expiresAt:elapsed()+CONFIG.proposalLifetime,status:"pending"};
  state.proposals.push(p);if(state.proposals.length>500)state.proposals.splice(0,state.proposals.length-500);record("proposal-sent",{proposalId:p.id,sender,recipient,type});
  return p;
};
const applyTreaty = (a,b,type) => {
  const key=pairKey(a,b),duration=CONFIG.durations[type];
  state.treaties.set(key,{id:"treaty-"+(++state.serial),a,b,type,createdAt:elapsed(),expiresAt:elapsed()+duration});
  if(type==="peace")state.wars.delete(key);
  const modifier=type==="nap"?CONFIG.modifiers.acceptNap:type==="alliance"?CONFIG.modifiers.acceptAlliance:CONFIG.modifiers.acceptPeace;
  adjust(a,b,modifier);
  record("treaty-created",{a,b,type,expiresAt:elapsed()+duration});
  if(a===game()?.player||b===game()?.player)notify(TYPES[type]+" estabelecido entre "+name(a)+" e "+name(b)+".");
  notifyDiplomacyChange();render();return true;
};
const proposalDecision = p => {
  const receiver=p.recipient,sender=p.sender;
  const score=relation(receiver,sender),own=powerProfile(receiver),other=powerProfile(sender);
  const wars=[...state.wars].filter(key=>key.split("::").includes(receiver)).length;
  const ratio=own.military/Math.max(1,other.military);
  const countRatio=own.territories/Math.max(1,other.territories);
  if(p.type==="peace")return atWar(sender,receiver)&&(score>=-12||wars>=2||ratio<0.7);
  if(p.type==="nap")return score>=CONFIG.thresholds.nap||wars>=2||ratio<1.15;
  return (score>=CONFIG.thresholds.alliance&&ratio<2.8&&countRatio<3.5) || score>=55 || (commonEnemy(receiver,sender)&&score>=0&&ratio<2.5);
};
const cancelProposal = (proposalId,byFaction=game()?.player) => {
  const p=state.proposals.find(item=>item.id===proposalId&&item.status==="pending");
  if(!p||p.sender!==byFaction)return false;
  p.status="cancelled";p.cancelledAt=elapsed();record("proposal-cancelled",{proposalId:p.id,sender:p.sender,recipient:p.recipient});render();return true;
};
const respond = (proposalId,accept,byPlayer=false) => {
  const p=state.proposals.find(item=>item.id===proposalId&&item.status==="pending");
  if(!p)return false;
  // The situation may have changed since the proposal was sent (war, elimination, expiry).
  const alive=factions();
  if(!alive.includes(p.sender)||!alive.includes(p.recipient)||(accept&&(p.type==="peace")!==atWar(p.sender,p.recipient))){p.status="expired";persist();if(byPlayer)notify("Esta proposta já não é válida.");render();return false}
  p.status=accept?"accepted":"rejected";p.respondedAt=elapsed();
  if(accept)applyTreaty(p.sender,p.recipient,p.type);
  else {adjust(p.sender,p.recipient,CONFIG.modifiers.reject);record("proposal-rejected",{proposalId:p.id,sender:p.sender,recipient:p.recipient,type:p.type});}
  if(byPlayer)notify(accept?"Proposta aceite.":"Proposta recusada.");
  else if(p.sender===game()?.player||p.recipient===game()?.player)notify(name(p.recipient)+(accept?" aceitou: ":" recusou: ")+TYPES[p.type]+".");
  render();return true;
};
const propose = (recipient,type) => {
  const s=game(),sender=s?.player;
  if(!s?.running||!sender||!factions().includes(recipient)||recipient===sender){notify("Não é possível negociar com esta facção.");return false}
  if(treaty(sender,recipient)){notify("Já existe um acordo ativo com esta facção.");return false}
  if(type==="peace"&&!atWar(sender,recipient)){notify("Não existe uma guerra ativa com esta facção.");return false}
  if(type!=="peace"&&atWar(sender,recipient)){notify("Em guerra só podes propor um tratado de paz.");return false}
  if(hasPending(sender,recipient)){notify("Já existe uma proposta pendente.");return false}
  const wait=Math.ceil((state.cooldowns.get(pairKey(sender,recipient))||0)-elapsed());
  if(wait>0&&state.proposals.some(p=>p.status==="rejected"&&p.sender===sender&&p.recipient===recipient&&p.type===type)){notify("Aguarda "+wait+"s antes de repetir a proposta.");return false}
  const p=createProposal(sender,recipient,type);if(!p)return false;
  const cooldownKey=pairKey(sender,recipient);state.cooldowns.set(cooldownKey,elapsed()+CONFIG.proposalCooldown);
  if(recipient===s.player)return false;
  const accepted=proposalDecision(p);
  respond(p.id,accepted,false);
  return true;
};
const breakTreaty = (a,b,byPlayer=false) => {
  const key=pairKey(a,b),active=state.treaties.get(key);if(!active)return false;
  state.treaties.delete(key);state.brokenTreaties.set(key,{breaker:byPlayer?game()?.player:a,type:active.type,expiresAt:elapsed()+30});
  adjust(a,b,active.type==="alliance"?CONFIG.modifiers.breakAlliance:CONFIG.modifiers.breakNap);
  if(active.type==="peace")state.wars.add(key);
  record("treaty-broken",{a,b,type:active.type,breaker:byPlayer?game()?.player:a});
  if(a===game()?.player||b===game()?.player)notify(active.type==="peace"?"Tratado de paz quebrado. A guerra recomeçou entre "+name(a)+" e "+name(b)+".":TYPES[active.type]+" quebrado entre "+name(a)+" e "+name(b)+".");
  notifyDiplomacyChange();render();return true;
};
const noteAttack = (attacker,defender) => {
  if(!attacker||!defender||attacker===defender)return;
  const key=pairKey(attacker,defender),active=treaty(attacker,defender),broken=state.brokenTreaties.get(key);
  if(active){breakTreaty(attacker,defender,false);adjust(attacker,defender,CONFIG.modifiers.attackAlly);}
  else if(broken&&broken.breaker===attacker&&elapsed()<=broken.expiresAt){
    adjust(attacker,defender,CONFIG.modifiers.attackAlly);state.brokenTreaties.delete(key);
    for(const other of factions())if(other!==attacker&&other!==defender)state.relations.set(pairKey(attacker,other),clamp(relation(attacker,other)-2));
    persist();record("third-party-reaction",{breaker:attacker,target:defender});
  }
  if(!state.wars.has(key)){for(const p of state.proposals)if(p.status==="pending"&&p.type!=="peace"&&pairKey(p.sender,p.recipient)===key)p.status="cancelled";state.wars.add(key);if(defender===game()?.player)notify(name(attacker)+" declarou-te guerra.");adjust(attacker,defender,CONFIG.modifiers.declareWar);record("war-started",{attacker,defender});notifyDiplomacyChange();}
};
// Factions without territory can no longer hold wars, treaties or proposals.
const prune = () => {
  if(!game()?.owners?.size)return false;
  const alive=new Set(factions()),gone=key=>key.split("::").some(id=>!alive.has(id));
  let changed=false;
  for(const map of [state.relations,state.treaties,state.cooldowns,state.brokenTreaties])for(const key of map.keys())if(gone(key)){map.delete(key);changed=true;}
  for(const key of state.wars)if(gone(key)){state.wars.delete(key);changed=true;}
  const kept=state.proposals.filter(p=>alive.has(p.sender)&&alive.has(p.recipient));
  if(kept.length!==state.proposals.length){state.proposals=kept;changed=true;}
  // Older saves could hold a war and a pact at the same time: the pact wins, it already blocks attacks.
  for(const [key,t] of state.treaties)if(t.type!=="peace"&&state.wars.delete(key))changed=true;
  return changed;
};
const expire = () => {
  let changed=prune(),now=elapsed();
  for(const [key,t] of state.treaties){
    if(t.type==="alliance"&&now-(t.lastBonusAt??t.createdAt)>=60){t.lastBonusAt=now;adjust(t.a,t.b,CONFIG.modifiers.successfulAlliance);record("alliance-maintained",{a:t.a,b:t.b});}
    if(now>=t.expiresAt){state.treaties.delete(key);if(t.type==="peace")state.wars.add(key);record("treaty-expired",{a:t.a,b:t.b,type:t.type});if(t.a===game()?.player||t.b===game()?.player)notify(t.type==="peace"?"Tratado de paz expirou. A guerra recomeçou entre "+name(t.a)+" e "+name(t.b)+".":TYPES[t.type]+" expirou entre "+name(t.a)+" e "+name(t.b)+".");changed=true;}
  }
  for(const [key,item] of state.brokenTreaties)if(now>=item.expiresAt)state.brokenTreaties.delete(key);
  for(const p of state.proposals)if(p.status==="pending"&&now>=p.expiresAt){p.status="expired";record("proposal-expired",{proposalId:p.id});changed=true;}
  if(changed){notifyDiplomacyChange();render();}
};
// A pact with every neighbour leaves a faction with nobody it may attack, and the war stops.
const keepsAnOpening = (faction,partner) => [...factionBorders(faction).keys()].some(other=>other!==partner&&!treaty(faction,other));
const aiCycle = () => {
  const s=game();if(!s?.running||s.paused||elapsed()-state.lastAiAt<CONFIG.aiInterval)return;
  state.lastAiAt=elapsed();expire();
  const allIds=factions(),ids=allIds.filter(id=>id!==s.player);let proposalsThisCycle=0;
  // Start where the last cycle stopped, so every faction gets to negotiate, not only the first ones.
  const start=ids.length?(state.aiCursor||0)%ids.length:0;
  for(const faction of [...ids.slice(start),...ids.slice(0,start)]){
    if(proposalsThisCycle>=4)break;
    state.aiCursor=ids.indexOf(faction)+1;
    const pending=state.proposals.filter(p=>p.status==="pending"&&(p.sender===faction||p.recipient===faction)).length;
    if(pending>=CONFIG.maxPendingPerFaction)continue;
    let brokeTreaty=false;
    for(const [key,t] of state.treaties){
      if(t.a!==faction&&t.b!==faction)continue;
      const other=t.a===faction?t.b:t.a,fronts=[...state.wars].filter(war=>war.split("::").includes(faction)).length;
      if(fronts>=2&&militaryStrength(faction)<militaryStrength(other)*0.45&&t.expiresAt-elapsed()>15){breakTreaty(faction,other,false);proposalsThisCycle++;brokeTreaty=true;break;}
    }
    if(brokeTreaty||proposalsThisCycle>=4)continue;
    const near=factionBorders(faction);
    const candidates=allIds.filter(other=>other!==faction&&(near.has(other)||atWar(faction,other))&&!treaty(faction,other)&&!hasPending(faction,other)&&!hasPending(other,faction));
    if(!candidates.length)continue;
    candidates.sort((a,b)=>relation(faction,b)-relation(faction,a));
    const selected=candidates.slice(0,Math.min(3,candidates.length));
    for(const other of selected){
      const cd=state.cooldowns.get(pairKey(faction,other))||0;if(elapsed()<cd)continue;
      const wars=[...state.wars].filter(key=>key.split("::").includes(faction)).length;
      let type=null;
      if(atWar(faction,other))type="peace";
      else if((relation(faction,other)>=CONFIG.thresholds.alliance||commonEnemy(faction,other))&&militaryStrength(faction)<militaryStrength(other)*1.25)type="alliance";
      else if(wars>=2||militaryStrength(faction)<militaryStrength(other)*0.6)type="nap";
      if(!type)continue;
      // Normal and Hard never close their own last front. In a war only the stronger side minds:
      // peace is a good deal for the weaker one.
      if(window.PBR?.getDifficultyConfig?.().smartAi){
        const stronger=militaryStrength(faction)>=militaryStrength(other)?faction:other;
        const mustStayFree=type==="peace"?[stronger]:[faction,other];
        if(mustStayFree.some(me=>me!==s.player&&!keepsAnOpening(me,me===faction?other:faction)))continue;
      }
      const p=createProposal(faction,other,type);if(!p)continue;
      proposalsThisCycle++;
      state.cooldowns.set(pairKey(faction,other),elapsed()+CONFIG.proposalCooldown);
      if(other===s.player){state.selected=faction;notify(name(faction)+" propõe "+TYPES[type].toLowerCase()+".");render();break;}
      respond(p.id,proposalDecision(p),false);break;
    }
  }
};
const getDiplomaticStatus = (a,b) => {
  if(!a||!b||a===b)return "peace";
  if(atWar(a,b))return "war";
  const stored=state.treaties.get(pairKey(a,b));
  if(stored&&Number(stored.expiresAt)<=elapsed()&&stored.type==="peace")return "war";
  const active=treaty(a,b);
  if(active&&Number(active.expiresAt)>elapsed()){
    if(active.type==="alliance")return "alliance";
    if(active.type==="nap")return "nap";
  }
  return "peace";
};
const getDiplomaticCounts = () => {
  const counts={all:factions().filter(id=>id!==game()?.player).length,war:0,peace:0,nap:0,alliance:0};
  for(const id of factions()){
    if(id===game()?.player)continue;
    const status=getDiplomaticStatus(game()?.player,id);
    if(Object.prototype.hasOwnProperty.call(counts,status))counts[status]++;
  }
  return counts;
};
const neighbouringFactionCounts = () => {
  const s=game(),members=new Map();
  if(!s?.player)return new Map();
  for(const [territory,owner] of s.owners){
    if(owner!==s.player)continue;
    for(const neighbour of s.neighbors?.get(territory)||[]){
      const faction=s.owners.get(neighbour);
      if(!faction||faction===s.player)continue;
      if(!members.has(faction))members.set(faction,new Set());
      members.get(faction).add(neighbour);
    }
  }
  return new Map([...members].map(([faction,territories])=>[faction,territories.size]));
};
const getNeighbouringFactions = () => {
  const counts=neighbouringFactionCounts(),territories=territoryCounts();
  return [...counts].map(([id,adjacentMunicipalities])=>({id,adjacentMunicipalities,territories:territories.get(id)||0,status:getDiplomaticStatus(game()?.player,id)}))
    .sort((a,b)=>b.adjacentMunicipalities-a.adjacentMunicipalities||name(a.id).localeCompare(name(b.id),"pt-PT"));
};
const filterFactionsByDiplomaticStatus = (status="all",query="",neighboursOnly=false) => {
  const neighbours=neighboursOnly?neighbouringFactionCounts():null;
  const q=String(query||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-PT");
  return factions().filter(id=>{
    if(id===game()?.player)return false;
    if(neighbours&&!neighbours.has(id))return false;
    const matchesStatus=status==="all"||getDiplomaticStatus(game()?.player,id)===status;
    const label=name(id).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-PT");
    return matchesStatus&&(!q||label.includes(q));
  }).sort((a,b)=>relation(game()?.player,b)-relation(game()?.player,a)||name(a).localeCompare(name(b),"pt-PT"));
};
const getDiplomaticMapColor = id => {
  const player=game()?.player;
  if(id===player)return window.PBR?.col(id)||"#4d91c6";
  const status=getDiplomaticStatus(player,id);
  return status==="war"?"#d94f54":status==="alliance"?"#43b581":status==="nap"?"#d6a64f":"#8492a6";
};
const notifyDiplomacyChange = () => {
  window.PBR?.refreshDiplomaticMap?.();
  document.dispatchEvent(new CustomEvent("pbr:diplomacy-change"));
};
const relationshipStatus = (a,b) => {
  const status=getDiplomaticStatus(a,b);
  return status==="war"?"Em guerra":status==="alliance"?"Aliança militar":status==="nap"?"Pacto de não-agressão":LABELS[category(relation(a,b))];
};
const activeProposalsForPlayer = () => state.proposals.filter(p=>p.status==="pending"&&(p.recipient===game()?.player||p.sender===game()?.player));
const factionRow = (id,counts,neighbours) => {
  const player=game()?.player,score=relation(player,id),status=getDiplomaticStatus(player,id),t=treaty(player,id),pending=activeProposalsForPlayer().filter(p=>p.sender===id||p.recipient===id),territories=counts.get(id)||0,adjacent=neighbours.get(id)||0;
  const remaining=t&&Number(t.expiresAt)>elapsed()?Math.max(0,Math.ceil(t.expiresAt-elapsed())):0;
  const label=status==="war"?"EM GUERRA":status==="alliance"?"ALIANÇA":status==="nap"?"NÃO-AGRESSÃO":"PAZ";
  return '<button class="dip-faction '+status+(state.selected===id?' selected':'')+'" data-dip="select" data-id="'+esc(id)+'"><span class="dip-faction-dot" style="background:'+esc(window.PBR.col(id))+'"></span><span class="dip-faction-name"><strong>'+esc(name(id))+'</strong><small>'+label+' · '+territories+' territórios · '+adjacent+' municípios adjacentes'+(pending.length?' · Proposta pendente':'')+'</small></span><span class="dip-faction-meta"><b>'+((score>0?"+":"")+score)+'</b>'+(remaining?'<small>'+remaining+'s</small>':'')+'</span></button>';
};
const detailsHTML = id => {
  const player=game()?.player,t=treaty(player,id),score=relation(player,id),profile=powerProfile(id),mine=profile.territories;
  const pending=activeProposalsForPlayer().filter(p=>p.sender===id||p.recipient===id),adjacent=neighbouringFactionCounts().get(id)||0;
  const incoming=pending.filter(p=>p.recipient===player),outgoing=pending.filter(p=>p.sender===player);
  let actions="";
  if(t)actions+='<button class="dip-btn danger" data-dip="break" data-id="'+esc(id)+'">Quebrar acordo</button>';
  else if(incoming.length)actions+=incoming.map(p=>'<div class="dip-proposal"><strong>'+esc(TYPES[p.type])+'</strong><small>'+esc(name(p.sender))+' enviou uma proposta</small><div><button class="dip-btn" data-dip="accept" data-proposal="'+esc(p.id)+'">Aceitar</button><button class="dip-btn danger" data-dip="reject" data-proposal="'+esc(p.id)+'">Recusar</button></div></div>').join("");
  else if(outgoing.length)actions+=outgoing.map(p=>'<div class="dip-proposal"><strong>'+esc(TYPES[p.type])+'</strong><small>Proposta enviada · aguarda resposta</small><button class="dip-btn danger" data-dip="cancel-proposal" data-proposal="'+esc(p.id)+'">Cancelar proposta</button></div>').join("");
  else {
    actions+='<button class="dip-btn" data-dip="propose" data-type="nap" data-id="'+esc(id)+'">Propor não-agressão · 180s</button>';
    actions+='<button class="dip-btn" data-dip="propose" data-type="alliance" data-id="'+esc(id)+'">Propor aliança · 240s</button>';
    if(atWar(player,id))actions+='<button class="dip-btn" data-dip="propose" data-type="peace" data-id="'+esc(id)+'">Propor paz · 180s</button>';
  }
  return '<div class="dip-details"><div class="dip-detail-head"><span class="dip-faction-dot large" style="background:'+esc(window.PBR.col(id))+'"></span><div><h3>'+esc(name(id))+'</h3><small>'+esc(relationshipStatus(player,id))+'</small></div></div>'+
    '<div class="dip-score"><strong>'+(score>0?"+":"")+score+'</strong><span>'+esc(LABELS[category(score)])+'</span></div>'+
    '<div class="dip-stats"><div><small>Territórios</small><b>'+profile.territories+'</b></div><div><small>Municípios adjacentes</small><b>'+adjacent+'</b></div><div><small>Força militar</small><b>'+Math.round(profile.military)+'</b></div><div><small>Estado</small><b>'+(atWar(player,id)?"Em guerra":"Sem guerra")+'</b></div></div>'+
    (t?'<div class="dip-active"><strong>'+esc(TYPES[t.type])+'</strong><span>Termina em '+Math.max(0,Math.ceil(t.expiresAt-elapsed()))+'s de jogo</span></div>':"")+
    '<div class="dip-actions">'+actions+'</div></div>';
};
const lastMarkup = new Map();
let territoryRenderKey="";
const setMarkup = (id,html) => { const el=$(id); if(lastMarkup.get(el)!==html){lastMarkup.set(el,html);el.innerHTML=html;} };
const renderTerritoryControls = () => {
  const s=game();if(!s?.running)return;
  const ownershipKey=[...s.owners].map(([id,owner])=>id+"="+owner).join(",");
  // The list lives in the diplomacy panel and the picker on the diplomatic map: build neither while hidden.
  const panelOpen=!!$("diplomacyPanel")?.classList.contains("open"),diplomatic=s.mapMode==="diplomatic";
  const renderKey=[s.mapMode,panelOpen,s.diplomaticFaction||"",state.territoryFilter,state.search,ownershipKey].join("::");
  if(renderKey===territoryRenderKey)return;
  territoryRenderKey=renderKey;
  if(!panelOpen&&!diplomatic){
    $("dipMapFactionSelect")?.closest(".dip-map-picker")?.classList.add("hidden");
    $("dipMapTerritorySummary")?.classList.add("hidden");
    return;
  }
  const ids=territoryFilterFactions(),query=state.search.trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(),visibleIds=query?ids.filter(id=>name(id).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().includes(query)):ids,list=$("dipTerritoryFactionList");
  document.querySelectorAll?.(".dip-territory-filters [data-filter]")?.forEach(button=>button.classList.toggle("active",button.dataset.filter===state.territoryFilter));
  const counts=panelOpen?mainlandCounts():null;
  if(list&&panelOpen)list.innerHTML=visibleIds.length?visibleIds.map(id=>territoryFactionRow(id,counts)).join(""):'<p class="dip-empty">Nenhuma facção neste filtro ou pesquisa.</p>';
  const select=$("dipMapFactionSelect"),selected=s.diplomaticFaction||"";
  select?.closest(".dip-map-picker")?.classList.toggle("hidden",s.mapMode!=="diplomatic");
  if(select&&diplomatic&&document.activeElement!==select){const options=ids.slice();if(selected&&!options.includes(selected))options.unshift(selected);
    select.innerHTML='<option value="">Visão diplomática completa</option>'+options.map(id=>'<option value="'+esc(id)+'">'+esc(name(id))+'</option>').join("");
    select.value=selected;
  }
  const summary=$("dipMapTerritorySummary");
  if(summary){if(!selected||s.mapMode!=="diplomatic"){summary.classList.add("hidden");if(!selected)summary.innerHTML="";}else{
    const stats=factionTerritoryStats(selected);
    summary.innerHTML='<div class="dip-map-summary-head"><i style="background:'+esc(window.PBR.col(selected))+'"></i><span><small>FAÇÃO EM DESTAQUE</small><strong>'+esc(name(selected))+'</strong></span><button type="button" data-dip-clear-map aria-label="Mostrar todas as facções">×</button></div><div class="dip-map-summary-stats"><span><b>'+stats.count+'</b><small>municípios</small></span><span><b>'+stats.percentage.toFixed(1)+'%</b><small>do continente</small></span><span><b>'+stats.components+'</b><small>áreas ligadas</small></span></div>';
    summary.classList.remove("hidden");
  }}
};
const render = () => {
  const s=game(),root=$("diplomacyPanel");if(!root||!s?.running)return;
  const counts=getDiplomaticCounts(),neighbours=neighbouringFactionCounts(),ids=filterFactionsByDiplomaticStatus(state.filter,state.search,state.neighboursOnly),territories=territoryCounts();
  if(!ids.length)state.selected=null;else if(!state.selected||!ids.includes(state.selected))state.selected=ids[0];
  $("dipCountAll").textContent=counts.all;
  const neighbourButton=$("dipNeighboursFilter");
  if(neighbourButton){neighbourButton.classList.toggle("active",state.neighboursOnly);neighbourButton.setAttribute("aria-pressed",String(state.neighboursOnly));neighbourButton.innerHTML='VIZINHAS <b>'+neighbours.size+'</b>';}
  const neighbourHint=$("dipNeighbourHint");
  if(neighbourHint)neighbourHint.textContent=state.neighboursOnly
    ?"A mostrar facções com pelo menos um município adjacente ao teu território. Inclui ligações terrestres e marítimas."
    :"Filtro VIZINHAS desligado; a lista segue o filtro diplomático selecionado. Os municípios adjacentes continuam identificados em cada linha.";
  for(const key of ["war","peace","nap","alliance"]){$("dipCount-"+key).textContent=counts[key];$("dipCount-"+key+"-tab").textContent=counts[key];}
  root.querySelectorAll("[data-dip-filter]").forEach(button=>{const active=!state.neighboursOnly&&button.dataset.dipFilter===state.filter;button.classList.toggle("active",active);button.setAttribute("aria-pressed",String(active));});
  const search=$("dipFactionSearch");if(search&&search.value!==state.search)search.value=state.search;
  setMarkup("dipFactionList",ids.length?ids.map(id=>factionRow(id,territories,neighbours)).join(""):'<p class="dip-empty">Nenhuma facção corresponde a este filtro.</p>');
  setMarkup("dipFactionDetails",state.selected?detailsHTML(state.selected):'<p class="dip-muted">Não existem outras facções.</p>');
  $("dipPendingCount").textContent=activeProposalsForPlayer().filter(p=>p.recipient===s.player).length;
  renderTerritoryControls();
  setMarkup("dipHistory",state.history.slice(-8).reverse().map(item=>'<li>'+esc(item.event.replace(/-/g," "))+' · '+Math.floor(item.at)+'s</li>').join("")||'<li>Sem eventos diplomáticos.</li>');
  root.classList.toggle("hidden",!root.classList.contains("open"));
};
const open = () => {const root=$("diplomacyPanel");if(!root)return;state.neighboursOnly=true;state.filter="all";state.search="";root.classList.add("open");root.classList.remove("hidden");render();$("dipOpenBtn")?.classList.add("active");};
const close = () => {const root=$("diplomacyPanel");root?.classList.remove("open");root?.classList.add("hidden");$("dipOpenBtn")?.classList.remove("active");};
const handle = event => {
  const button=event.target.closest("[data-dip]");if(!button||button.disabled)return;
  const action=button.dataset.dip,id=button.dataset.id,player=game()?.player;
  if(action==="select"){state.selected=id;render();}
  if(action==="territory-select"){if(window.PBR?.setDiplomaticFaction?.(id)){close();renderTerritoryControls();}}
  if(action==="territory-filter"){state.territoryFilter=button.dataset.filter||"all";renderTerritoryControls();}
  if(action==="filter"){const filter=button.dataset.filter||"all";if(filter==="neighbours"){state.neighboursOnly=!state.neighboursOnly;if(state.neighboursOnly)state.filter="all";}else{state.neighboursOnly=false;state.filter=filter;}render();}
  if(action==="propose"){propose(id,button.dataset.type);}
  if(action==="accept"||action==="reject")respond(button.dataset.proposal,action==="accept",true);
  if(action==="cancel-proposal")cancelProposal(button.dataset.proposal,player);
  if(action==="break")breakTreaty(player,id,true);
};
const inspectTerritory = id => {
  const s=game(),feature=s?.byId.get(id),owner=s?.owners.get(id),panel=$("diplomaticTerritoryInfo");
  if(!s?.running||!feature||!owner||!panel)return;
  const player=s.player,status=owner===player?"player":getDiplomaticStatus(player,owner),t=treaty(player,owner),active=t&&Number(t.expiresAt)>elapsed()?t:null;
  const labels={player:"Em paz",war:"Em guerra",alliance:"Aliança militar",nap:"Pacto de não-agressão",peace:"Em paz"};
  const role=owner===player?"A tua facção":status==="alliance"?"Aliada":status==="war"?"Inimiga":"Outra facção";
  const treatyLabel=active?TYPES[active.type]:"Sem tratado ativo";
  panel.innerHTML='<div class="dip-territory-heading"><span class="dip-owner-heading"><i style="background:'+esc(window.PBR.col(owner))+'"></i><span><small>INFORMAÇÃO DIPLOMÁTICA</small><strong>'+esc(name(owner))+'</strong></span></span><button type="button" data-dip-territory-close aria-label="Fechar">×</button></div><div class="dip-territory-grid"><span>Município</span><b>'+esc(window.PBR.nm(feature))+'</b><span>Controlo</span><b>'+role+'</b><span>Relação</span><b class="status-'+status+'">'+labels[status]+'</b><span>Pontuação</span><b>'+relation(player,owner)+'</b><span>Tratado</span><b>'+esc(treatyLabel)+'</b>'+(active?'<span>Termina em</span><b>'+Math.max(0,Math.ceil(active.expiresAt-elapsed()))+'s de jogo</b>':'')+'</div>';
  panel.classList.remove("hidden");
};
const closeTerritoryInfo = () => $("diplomaticTerritoryInfo")?.classList.add("hidden");
const mount = () => {
  const top=$("topbar"),dock=$("mobileBottomDock");
  if(top&&!$("dipOpenBtn")){const b=document.createElement("button");b.id="dipOpenBtn";b.type="button";b.className="diplomacy-open-btn";b.textContent="Diplomacia";b.addEventListener("click",open);top.appendChild(b);}
  if(dock&&!$("dockDiplomacy")){const b=document.createElement("button");b.id="dockDiplomacy";b.type="button";b.className="dock-item";b.innerHTML="<span>⚖</span><small>Diplomacia</small>";b.addEventListener("click",open);dock.appendChild(b);}
  if(!$("diplomaticTerritoryInfo")){const info=document.createElement("aside");info.id="diplomaticTerritoryInfo";info.className="dip-territory-info hidden";document.querySelector(".map-wrap")?.appendChild(info);info.addEventListener("click",e=>{if(e.target.closest("[data-dip-territory-close]"))closeTerritoryInfo();});}
  if(!$("diplomacyPanel")){
    const panel=document.createElement("aside");panel.id="diplomacyPanel";panel.className="diplomacy-panel hidden";
    panel.innerHTML='<header><div><small>DIPLOMACIA · PORTUGAL BR</small><h2>Relações entre facções</h2></div><button type="button" class="dip-close" data-dip-close aria-label="Fechar">×</button></header>'+
      '<div class="dip-summary dip-overview"><div><small>GUERRA</small><b id="dipCount-war">0</b></div><div><small>PAZ</small><b id="dipCount-peace">0</b></div><div><small>NÃO-AGRESSÃO</small><b id="dipCount-nap">0</b></div><div><small>ALIANÇAS</small><b id="dipCount-alliance">0</b></div><div class="dip-pending"><small>PROPOSTAS</small><b id="dipPendingCount">0</b></div></div>'+
      '<div class="dip-filter-bar"><div class="dip-filter-tabs"><button id="dipNeighboursFilter" data-dip="filter" data-filter="neighbours" aria-pressed="true" class="active">VIZINHAS <b>0</b></button><button data-dip="filter" data-filter="all" data-dip-filter="all" aria-pressed="false">TODAS <b id="dipCountAll">0</b></button><button data-dip="filter" data-filter="war" data-dip-filter="war" aria-pressed="false">GUERRA <b id="dipCount-war-tab">0</b></button><button data-dip="filter" data-filter="peace" data-dip-filter="peace" aria-pressed="false">PAZ <b id="dipCount-peace-tab">0</b></button><button data-dip="filter" data-filter="nap" data-dip-filter="nap" aria-pressed="false">NÃO-AGRESSÃO <b id="dipCount-nap-tab">0</b></button><button data-dip="filter" data-filter="alliance" data-dip-filter="alliance" aria-pressed="false">ALIANÇA <b id="dipCount-alliance-tab">0</b></button></div><input id="dipFactionSearch" type="search" placeholder="Pesquisar facção…" autocomplete="off" aria-label="Pesquisar facção"></div>'+
      '<p id="dipNeighbourHint" class="dip-neighbour-hint">A mostrar facções com municípios adjacentes ao teu território.</p><div class="dip-layout"><section><h3>Facções</h3><div id="dipFactionList" class="dip-faction-list"></div></section><section><h3>Negociação</h3><div id="dipFactionDetails"></div><h3>Histórico</h3><ul id="dipHistory" class="dip-history"></ul></section></div>';
    document.body.appendChild(panel);panel.addEventListener("click",e=>{if(e.target.closest("[data-dip-close]"))close();else handle(e);});panel.addEventListener("input",e=>{if(e.target.id==="dipFactionSearch"){state.search=e.target.value;render();const field=$("dipFactionSearch");field?.focus();field?.setSelectionRange?.(state.search.length,state.search.length);}});
  }
  if(!$("dipTerritoryFactionList")){
    const panel=$("diplomacyPanel");
    const section=document.createElement("section");section.className="dip-territory-section";
    section.innerHTML='<h3>TERRITÓRIOS DAS FACÇÕES</h3><div class="dip-territory-filters"><button type="button" data-dip="territory-filter" data-filter="all" class="active">TODAS</button><button type="button" data-dip="territory-filter" data-filter="mine">MINHA</button><button type="button" data-dip="territory-filter" data-filter="alliance">ALIADAS</button><button type="button" data-dip="territory-filter" data-filter="peace">PAZ</button><button type="button" data-dip="territory-filter" data-filter="nap">NÃO-AGRESSÃO</button><button type="button" data-dip="territory-filter" data-filter="war">GUERRA</button></div><div id="dipTerritoryFactionList" class="dip-territory-faction-list"></div>';
    panel.querySelector(".dip-layout")?.appendChild(section);
  }
  const toolbar=document.querySelector(".map-toolbar");
  if(toolbar&&!$("dipMapFactionSelect")){
    const picker=document.createElement("label");picker.className="dip-map-picker";
    picker.innerHTML='<span>FAÇÃO</span><select id="dipMapFactionSelect" aria-label="Selecionar facção no mapa"><option value="">Visão diplomática completa</option></select>';
    toolbar.appendChild(picker);
    picker.querySelector("select").addEventListener("change",e=>{const value=e.target.value||null;e.target.blur?.();if(window.PBR?.setDiplomaticFaction?.(value))renderTerritoryControls();});
  }
  const mapWrap=document.querySelector(".map-wrap");
  if(mapWrap&&!$("dipMapTerritorySummary")){
    const summary=document.createElement("aside");summary.id="dipMapTerritorySummary";summary.className="dip-map-territory-summary hidden";mapWrap.appendChild(summary);
    summary.addEventListener("click",e=>{if(e.target.closest("[data-dip-clear-map]")){window.PBR?.clearDiplomaticFaction?.();renderTerritoryControls();}});
  }
};
document.addEventListener("pbr:update",()=>{if(game()?.running){expire();renderTerritoryControls();if($("diplomacyPanel")?.classList.contains("open"))render();}});
document.addEventListener("pbr:inspect",event=>{if(game()?.running&&game()?.mapMode==="diplomatic"&&event.detail?.id)inspectTerritory(event.detail.id);});
document.addEventListener("pbr:diplomacy-change",()=>{territoryRenderKey="";if(game()?.running&&$("diplomacyPanel")?.classList.contains("open"))render();if(game()?.running)renderTerritoryControls();if(game()?.mapMode==="diplomatic"&&game()?.inspected)inspectTerritory(game().inspected);});
document.addEventListener("pbr:map-mode",event=>{if(event.detail?.mode==="diplomatic"&&game()?.inspected)inspectTerritory(game().inspected);else closeTerritoryInfo();renderTerritoryControls();});
document.addEventListener("pbr:reset",()=>{close();territoryRenderKey="";state.territoryFilter="all";document.body.classList.remove("diplomacy-active");state.initialized=false;state.relations.clear();state.treaties.clear();state.proposals=[];state.wars.clear();state.history=[];state.cooldowns.clear();state.brokenTreaties.clear();try{localStorage.removeItem("pbr:diplomacy:v1")}catch{};});
const api={config:CONFIG,factionBorders,initialize,relation,category,treaty,atWar,canAttack,propose,respond,cancelProposal,breakTreaty,noteAttack,expire,aiCycle,getDiplomaticStatus,getDiplomaticCounts,getNeighbouringFactionCounts:neighbouringFactionCounts,getNeighbouringFactions,filterFactionsByDiplomaticStatus,getDiplomaticMapColor,inspectTerritory,closeTerritoryInfo,factionTerritoryStats,renderTerritoryControls,exportState:()=>JSON.stringify({relations:[...state.relations],treaties:[...state.treaties],proposals:state.proposals,wars:[...state.wars],history:state.history,cooldowns:[...state.cooldowns],brokenTreaties:[...state.brokenTreaties],lastAiAt:state.lastAiAt,serial:state.serial}),importState:data=>{try{const x=typeof data==="string"?JSON.parse(data):data;if(!x||!Array.isArray(x.relations)||!Array.isArray(x.treaties))return false;state.relations=new Map(x.relations);state.treaties=new Map(x.treaties);state.proposals=Array.isArray(x.proposals)?x.proposals:[];state.wars=new Set(x.wars||[]);state.history=Array.isArray(x.history)?x.history:[];state.cooldowns=new Map(x.cooldowns||[]);state.brokenTreaties=new Map(x.brokenTreaties||[]);state.lastAiAt=Number(x.lastAiAt)||elapsed();state.serial=Number(x.serial)||state.proposals.length;prune();territoryRenderKey="";render();return true}catch{return false}},render,open,close};
mount();
window.PBR.diplomacy=api;
window.PBR.diplomacyCanAttack=canAttack;
window.PBR.diplomacyNoteAttack=noteAttack;
})();