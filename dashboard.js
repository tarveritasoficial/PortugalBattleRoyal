/* Municipality dashboard.
   Pure view layer: every number comes from the engine through window.PBR (game.js) and every
   action goes back through the engine's own functions. Nothing here keeps a second copy of the game state. */
(() => {
"use strict";
const DISTRICTS = {"01":"Aveiro","02":"Beja","03":"Braga","04":"Bragança","05":"Castelo Branco","06":"Coimbra","07":"Évora","08":"Faro","09":"Guarda","10":"Leiria","11":"Lisboa","12":"Portalegre","13":"Porto","14":"Santarém","15":"Setúbal","16":"Viana do Castelo","17":"Vila Real","18":"Viseu","31":"Madeira","32":"Madeira · Porto Santo","41":"Açores · Santa Maria","42":"Açores · São Miguel","43":"Açores · Terceira","44":"Açores · Graciosa","45":"Açores · São Jorge","46":"Açores · Pico","47":"Açores · Faial","48":"Açores · Flores","49":"Açores · Corvo"};
const TABS = [["resumo","Resumo","info"],["eco","Economia","coin"],["mil","Militar","sword"],["def","Defesa","shield"],["reg","Região","map"]];
const ICONS = {
  info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.1"/>',
  coin:'<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>',
  sword:'<path d="M14 5l5-1-1 5-9.5 9.5L4.5 14.5z"/><path d="M4 20l3-3M11 14l-1.5-1.5"/>',
  shield:'<path d="M12 3l7 3v5.5c0 4.7-3 8-7 9.5-4-1.5-7-4.800-7-9.500V6z"/>',
  map:'<path d="M9 4L3 6.500v13.500l6-2.500 6 2.500 6-2.500V4.500L15 7z"/><path d="M9 4v13.500M15 7v13"/>',
  up:'<path d="M6 15l6-6 6 6"/>', close:'<path d="M6 6l12 12M18 6L6 18"/>'
};
const ico = n => '<svg class="md-svg" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[n] + '</svg>';

let root, modal, cur = null;
const P = () => window.PBR;
const phone = () => window.matchMedia("(max-width: 850px)").matches;
const fmt = n => Math.floor(n).toLocaleString("pt-PT");
const fmtRate = n => String(Number(Number(n).toFixed(2)));
function fmtTime(sec) {
  if (!isFinite(sec)) return "—";
  sec = Math.ceil(sec);
  if (sec >= 3600) return Math.floor(sec / 3600) + "h " + String(Math.floor(sec % 3600 / 60)).padStart(2, "0") + "m";
  if (sec >= 60) return Math.floor(sec / 60) + "m " + String(sec % 60).padStart(2, "0") + "s";
  return sec + "s";
}
const plural = (n, one, many) => n + " " + (n === 1 ? one : many);

/* ---------- derived values: read from the engine, never re-implemented ---------- */
function regionStats(k) {
  const {s, reg} = P(), f = s.byId.get(k), name = reg(f), members = s.regionMembers.get(name) || [];
  const byOwner = new Map();
  let troops = 0;
  for (const m of members) { const o = s.owners.get(m); byOwner.set(o, (byOwner.get(o) || 0) + 1); troops += Math.floor(s.military.get(m) || 0); }
  const owner = s.owners.get(k);
  return {name, members, total: members.length, byOwner, troops, mine: byOwner.get(s.player) || 0, ownerCount: byOwner.get(owner) || 0, factions: byOwner.size,
    holder: byOwner.size === 1 ? [...byOwner.keys()][0] : null};
}
function econ(k) {
  const {s, maxMilitary, regenRate, MILITARY_CAP_WAIT} = P();
  const mil = Math.floor(s.military.get(k) || 0), cap = maxMilitary(k), rr = regenRate(k), live = s.running && !s.paused;
  const perSec = rr.total * s.speed, full = mil >= cap;
  const since = s.militaryCapSince.get(k), target = s.militaryTransferTarget.get(k);
  return {mil, cap, rr, perSec, perMin: perSec * 60, pct: cap ? Math.min(100, mil / cap * 100) : 0, full, remaining: Math.max(0, cap - mil),
    eta: full ? 0 : live ? (cap - mil) / perSec : Infinity, paused: s.paused,
    generated: s.generated.get(k) || 0, received: s.received.get(k) || 0, spent: s.spent.get(k) || 0,
    transferTo: target, transferIn: since !== undefined && full && !target ? Math.max(0, MILITARY_CAP_WAIT - (s.elapsed - since)) : null};
}
function attackStateSignature(k, mode, percentage) {
  const {s,attackSourcesForTarget,maxMilitary}=P();
  const eligible=attackSourcesForTarget(k,s.player);
  return JSON.stringify({target:k,owner:s.owners.get(k),defence:Math.floor(s.military.get(k)||0),targetCapacity:maxMilitary(k),mode,percentage,paused:s.paused,sources:eligible.map(id=>[id,Math.floor(s.military.get(id)||0),maxMilitary(id)])});
}
function stableAttackPlan(k, mode, percentage) {
  const signature=attackStateSignature(k,mode,percentage);
  cur.planCache ||= new Map();
  cur.tieChoiceCache ||= new Map();
  const key=mode+"|"+signature;
  if(cur.planCache.has(key)) return {plan:cur.planCache.get(key),signature};
  const {s,attackSourcesForTarget,buildAttackPlan}=P();
  let plan;
  if(mode==="individual"){
    const eligible=attackSourcesForTarget(k,s.player);
    const strongest=Math.max(0,...eligible.map(id=>Math.floor(s.military.get(id)||0)));
    const tied=eligible.filter(id=>Math.floor(s.military.get(id)||0)===strongest);
    if(tied.length>1){
      const tieKey=JSON.stringify([k,s.owners.get(k),Math.floor(s.military.get(k)||0),tied.map(id=>[id,Math.floor(s.military.get(id)||0)])]);
      let selected=cur.tieChoiceCache.get(tieKey);
      if(!tied.includes(selected)){selected=tied[Math.floor(Math.random()*tied.length)];cur.tieChoiceCache.set(tieKey,selected);}
      plan=buildAttackPlan(k,s.player,percentage,[selected],mode);
      plan.selectedSource=selected;plan.tieBreak=true;plan.tiedSources=tied.slice();
    }else plan=buildAttackPlan(k,s.player,percentage,null,mode);
  }else plan=buildAttackPlan(k,s.player,percentage,null,mode);
  cur.planCache.set(key,plan);
  while(cur.planCache.size>12) cur.planCache.delete(cur.planCache.keys().next().value);
  while(cur.tieChoiceCache.size>40) cur.tieChoiceCache.delete(cur.tieChoiceCache.keys().next().value);
  return {plan,signature};
}
function calculateDefensiveExposure(plan) {
  const {s,nm,maxMilitary}=P();
  const rows=plan.breakdown.map(r=>{
    const remainingPct=r.available>0?r.remaining/r.available*100:0;
    const capacity=maxMilitary(r.id),capacityPct=capacity>0?r.remaining/capacity*100:0;
    const status=r.remaining===0?"UNDEFENDED":remainingPct>60?"SAFE":remainingPct>=20?"EXPOSED":"CRITICAL";
    return {id:r.id,name:nm(s.byId.get(r.id)),available:r.available,committed:r.committed,remaining:r.remaining,capacity,remainingPct,capacityPct,status};
  });
  const summary={SAFE:0,EXPOSED:0,CRITICAL:0,UNDEFENDED:0};
  rows.forEach(r=>summary[r.status]++);
  return {rows,summary};
}
function calculateAttackEfficiency(plan, exposure, survivors) {
  const losses=plan.total-Math.max(0,survivors||0),lossPct=plan.total>0?losses/plan.total*100:100,participants=plan.breakdown.length;
  const exposed=exposure.summary.EXPOSED+exposure.summary.CRITICAL+exposure.summary.UNDEFENDED;
  if(!plan.sources.length||!plan.wins) return {level:"INEFFICIENT",reason:!plan.sources.length?"Não há tropas comprometidas suficientes entre "+participants+" município(s) participante(s).":"O ataque com "+participants+" município(s) não supera a defesa; todas as tropas enviadas serão perdidas.",losses,lossPct,participants};
  if(lossPct>50) return {level:"INEFFICIENT",reason:"Vitória com "+participants+" município(s), mas as perdas previstas representam "+Math.round(lossPct)+"% da força comprometida.",losses,lossPct,participants};
  if(exposed>0) return {level:"RISKY",reason:"Vitória com "+participants+" município(s), mas "+exposed+" origem(ns) ficam com reservas vulneráveis.",losses,lossPct,participants};
  return {level:"EFFICIENT",reason:"Vitória com "+participants+" município(s) e todas as origens mantêm mais de 60% das tropas atuais.",losses,lossPct,participants};
}
function calculateAttackComparison(k, selectedMode, percentage) {
  return ["individual","combined"].map(mode=>{
    const {plan}=stableAttackPlan(k,mode,percentage),exposure=calculateDefensiveExposure(plan),survivors=plan.wins?Math.min(P().maxMilitary(k),plan.total-plan.defence):0,committed=new Map(plan.breakdown.map(r=>[r.id,r.committed]));
    const remainingFriendly=plan.eligibleAll.reduce((sum,id)=>sum+Math.max(0,Math.floor(P().s.military.get(id)||0)-(committed.get(id)||0)),0);
    return {mode,selected:mode===selectedMode,municipalities:plan.breakdown.length,available:plan.available,committed:plan.total,remaining:remainingFriendly,survivors,result:!plan.sources.length?"INSUFFICIENT TROOPS":plan.wins?"EXPECTED VICTORY":"EXPECTED DEFEAT",exposure};
  });
}
function calculateAttackIntelligence(k, mode=cur?.attackMode||"individual") {
  const {s,nm,maxMilitary}=P(),percentage=s.attackCommitment,{plan,signature}=stableAttackPlan(k,mode,percentage);
  const access=plan.eligibleAll.slice(),available=plan.available,total=plan.total,defence=plan.defence,can=plan.sources.length>0&&!s.paused;
  const cap=maxMilitary(k),survivors=plan.wins?Math.min(cap,total-defence):0,exposure=calculateDefensiveExposure(plan),efficiency=calculateAttackEfficiency(plan,exposure,survivors),committedBySource=new Map(plan.breakdown.map(r=>[r.id,r.committed])),remainingFriendly=plan.eligibleAll.reduce((sum,id)=>sum+Math.max(0,Math.floor(s.military.get(id)||0)-(committedBySource.get(id)||0)),0);
  const comparison=calculateAttackComparison(k,mode,percentage),region=regionStats(k),f=s.byId.get(k),completes=plan.wins&&region.mine===region.total-1&&region.members.includes(k);
  let reason="";
  if(s.paused)reason="O jogo está em pausa. Retoma para atacar.";
  else if(!access.length)reason="Nenhum município teu tem fronteira terrestre ou rota marítima com este alvo. Conquista um território vizinho primeiro.";
  else if(!plan.sources.length)reason="Com "+percentage+"%, nenhuma origem envia soldados (as tropas de municípios pequenos arredondam para zero). Aumenta a percentagem; faltam "+plan.needed+" soldados para superar a defesa.";
  else if(!plan.wins)reason="Ataque possível, mas insuficiente: faltam "+plan.needed+" soldados para superar a defesa. Se confirmares, as tropas comprometidas serão perdidas e os defensores permanecem no município.";
  const exposed=new Map();
  for(const row of plan.breakdown){const foes=[...(s.neighbors.get(row.id)||[])].filter(n=>s.owners.get(n)!==s.player&&n!==k);exposed.set(row.id,foes.length)}
  return {plan,signature,defence,available,total,remainingFriendly,can,access,survivors,overflow:plan.wins?Math.max(0,total-defence-cap):0,completes,reason,exposed,cap,name:nm(f),exposure,efficiency,comparison,losses:efficiency.losses};
}
function analyse(k, mode = cur?.attackMode || "individual") {
  const intelligence=calculateAttackIntelligence(k,mode);
  cur.latestPlan=intelligence.plan;cur.latestSignature=intelligence.signature;
  return intelligence;
}

/* ---------- HTML builders ---------- */
const sec = (key, title, body, open = true) => '<div class="md-sec' + (open !== cur.open.has(key) ? " open" : "") + '"><button type="button" class="md-sec-h" data-act="sec" data-sec="' + key + '"><span>' + title + '</span><i></i></button><div class="md-sec-b">' + body + '</div></div>';
const row = (l, v, hint) => '<div class="md-row"><span>' + l + (hint ? '<small>' + hint + '</small>' : '') + '</span><b>' + v + '</b></div>';
const tile = (l, v, sub, cls = "") => '<div class="md-tile ' + cls + '"><small>' + l + '</small><strong>' + v + '</strong>' + (sub ? '<em>' + sub + '</em>' : '') + '</div>';
const bar = (pct, cls = "") => '<div class="md-bar ' + cls + '"><i style="width:' + pct.toFixed(1) + '%"></i></div>';
const note = (t, cls = "") => '<p class="md-note ' + cls + '">' + t + '</p>';
const chip = (t, cls = "") => '<span class="md-chip ' + cls + '">' + t + '</span>';

function regenerationBreakdown(k) {
  const {s,regenRate}=P(),rr=regenRate(k),speed=s.speed||1,b=rr.breakdown;
  const pct=n=>rr.base?Math.round(n/rr.base*100):0;
  return '<div class="md-regen-breakdown">'+
    row("Base municipal","+"+fmtRate(b.base)+"/s","Regeneração base antes dos bónus")+
    row("Conclusão NUTS III",b.region?"+"+fmtRate(b.region)+"/s (+"+pct(b.region)+"%)":"inativo",rr.regionComplete?"A região está totalmente controlada; +1/s em cada município desta região":"Só ativa quando a facção controla todos os municípios desta região")+
    row("Saturação da facção","+"+fmtRate(b.saturation)+"/s (+"+Math.round((rr.multiplier-1)*100)+"%)","Aplicada multiplicativamente sobre a base + bónus regional")+
    row("Outros bónus","+"+fmtRate(b.other)+"/s","Outros modificadores atualmente ativos")+
    '<div class="md-total">'+row("Total calculado","+"+fmtRate(b.total)+"/s","(base + NUTS III) × "+rr.multiplier.toFixed(2))+
    row("Ritmo real do jogo","+"+fmtRate(b.total*speed)+"/s",speed!==1?"×"+speed+" velocidade":"velocidade 1×")+'</div>'+
    note("Os componentes são calculados pelo mesmo motor usado para adicionar tropas. A regeneração para no limite individual do município." )+
    '</div>';
}
function factionRegionSummary(owner) {
  const stats=P().factionRegionStats(owner),complete=stats.completed.map(r=>row(esc(r.name),"COMPLETA",r.mine+"/"+r.total+" municípios")).join("");
  const partial=stats.incomplete.map(r=>row(esc(r.name),r.mine+"/"+r.total,r.remaining+" em falta · "+Math.round(r.percentage*100)+"%")).join("");
  return sec("nuts-summary","Conquista NUTS III",
    row("Regiões completas",stats.completedCount+"/"+stats.total,"Controlo integral pela tua facção")+
    row("Bónus regional local","+"+stats.localBonus+"/s (+"+stats.localBonusPercent+"%)","Em cada município pertencente a uma região completa")+
    (complete?'<div class="md-subheading">Regiões completas</div>'+complete:'')+
    (partial?'<div class="md-subheading">Progresso nas regiões incompletas</div>'+partial:'')+
    note("A perda de um único município remove imediatamente o estado de região completa e o respetivo bónus."));
}
function bonusLines(k) {
  const {s, reg, MILITARY_BASE_REGEN, REGION_MILITARY_BONUS} = P(), e = econ(k), rs = regionStats(k), owner = s.owners.get(k);
  const done = P().regionCompletedBy(reg(s.byId.get(k)), owner), have = rs.byOwner.get(owner) || 0;
  return {done, lines:
    row("Município · base", "+" + MILITARY_BASE_REGEN + "/s", "Todo o município regenera tropas") +
    row("Região · NUTS III", done ? "+" + REGION_MILITARY_BONUS + "/s (+" + Math.round(REGION_MILITARY_BONUS / MILITARY_BASE_REGEN * 100) + "%)" : "inativo",
      done ? "Região completa: bónus ativo em todos os seus municípios" : "Faltam " + (rs.total - have) + " municípios de " + esc(rs.name) + " (" + have + "/" + rs.total + ")") +
    row("Saturação da facção", rsat(e.rr), "Municípios desta facção que já atingiram o próprio limite") +
    row("Multiplicador ativo", "×" + e.rr.multiplier.toFixed(2), "Acelera apenas municípios da facção ainda abaixo do limite")};
}
const rsat = rr => rr.atCapacity + "/" + rr.owned + " (" + Math.round(rr.percentageAtCapacity * 100) + "%)";
const esc = v => P().esc(v);

function headHTML(k, m) {
  const {s, nm, reg, col} = P(), f = s.byId.get(k), owner = s.owners.get(k), mine = owner === s.player, e = m.e;
  const label = mine ? "Tropas" : "Defesa";
  return '<div class="md-head"><i class="md-dot" style="background:' + col(owner) + '"></i><div class="md-title"><h2>' + esc(nm(f)) + '</h2><p>' + esc(m.district) + ' · ' + esc(reg(f)) + '</p></div>' +
    '<span class="md-badge ' + (mine ? "own" : "enemy") + '">' + (mine ? "TEU" : "INIMIGO") + '</span>' +
    '<button type="button" class="md-ico md-toggle" data-act="toggle" aria-label="Expandir ou reduzir">' + ico("up") + '</button>' +
    '<button type="button" class="md-ico" data-act="close" aria-label="Fechar painel">' + ico("close") + '</button></div>' +
    '<div class="md-live"><div class="md-live-top"><span class="md-live-l">' + label + '</span><b>' + fmt(e.mil) + '</b><span>/ ' + fmt(e.cap) + '</span><em class="' + (e.full ? "full" : "") + '">' + (e.full ? "NO LIMITE" : mine ? "+" + fmtRate(e.perSec) + "/s" : "AUTOMÁTICA") + '</em></div>' +
    bar(e.pct, e.full ? "full" : "") +
    '<div class="md-live-sub"><span>' + e.pct.toFixed(0) + '% da capacidade</span><span>' + (e.full ? "Capacidade máxima" : e.paused ? "Em pausa" : "Cheio em " + fmtTime(e.eta)) + '</span></div></div>' +
    (mine ? '<div class="md-faction-regen">Faction at capacity: ' + rsat(e.rr) + ' · regeneration ×' + e.rr.multiplier.toFixed(2) + '</div>' : '') +
    (mine ? '<div class="md-upgrade-cta"><div><strong>Increase Military Capacity</strong><small>Cost: 80 local soldiers · Effect: +1 maximum capacity · ' + fmt(e.cap) + ' → ' + fmt(e.cap + 1) + '</small></div><button type="button" class="md-btn" data-act="upgrade"' + (e.mil >= P().MILITARY_UPGRADE_COST ? "" : " disabled") + '>Upgrade · 80 soldiers</button></div>' : "");
}

function attackModeSelector(plan) {
  return '<div class="md-attack-mode-choice"><span>ESCOLHE O TIPO DE ATAQUE</span><div class="md-attack-modes" role="group" aria-label="Modo de ataque">'+
    '<button type="button" data-act="attack-mode" data-mode="individual" aria-label="Ataque individual: usar apenas o município elegível mais forte" class="'+(plan.mode==="individual"?"active":"")+'" aria-pressed="'+(plan.mode==="individual")+'"><strong>INDIVIDUAL</strong><small>Mais forte · 1 município</small></button>'+
    '<button type="button" data-act="attack-mode" data-mode="combined" aria-label="Ataque combinado: usar todos os municípios elegíveis" class="'+(plan.mode==="combined"?"active":"")+'" aria-pressed="'+(plan.mode==="combined")+'"><strong>COMBINADO</strong><small>Todos os elegíveis</small></button></div></div>';
}

function tabResumo(k, m) {
  const {s, nm, reg, counts} = P(), e = m.e, rs = m.rs, owner = s.owners.get(k), mine = owner === s.player, b = bonusLines(k);
  if (mine) {
    const targets = P().targetsForOwner(k, s.player).length;
    return '<div class="md-tiles">' + tile("Tropas locais", fmt(e.mil), "defesa e ataque") + tile("Capacidade", fmt(e.cap), "máximo atual") + tile("Regeneração", "+" + fmtRate(e.perSec) + "/s", e.rr.bonus ? "com bónus regional" : "sem bónus regional", e.rr.bonus ? "gold" : "") + tile("Região", rs.mine + "/" + rs.total, Math.round(rs.mine / rs.total * 100) + "% controlada") + '</div>' +
      sec("how", "MILITARY REGENERATION BREAKDOWN", regenerationBreakdown(k) + note("A regeneração para exatamente no limite de " + fmt(e.cap) + ". " + (e.transferTo ? "A sobra está a ser transferida para " + esc(nm(s.byId.get(e.transferTo))) + "." : e.transferIn !== null ? "Transferência automática da sobra em " + e.transferIn + "s." : ""))) +
      sec("own", "Propriedade", row("Dono", "O teu território") + row("Facção", esc(nm(s.byId.get(owner)))) + row("Municípios teus", counts().get(s.player) || 0, "de 308") + row("Alvos alcançáveis", targets, targets ? "vê-los no separador Militar" : "sem inimigos adjacentes")) +
      '<div class="md-actions"><button type="button" class="md-btn" data-act="tab" data-tab="mil">Gerir tropas →</button><button type="button" class="md-btn ghost" data-act="tab" data-tab="eco">Ver economia →</button></div>';
  }
  const a=m.a,cnt=counts().get(owner)||0,breakdown=a.plan.breakdown;
  const slider='<div class="md-commitment"><label for="attackCommitment">Compromisso de ataque <strong>'+a.plan.commitment+'%</strong></label><input id="attackCommitment" type="range" min="10" max="100" step="5" value="'+a.plan.commitment+'" data-act="commitment" aria-label="Percentagem de tropas a comprometer"><div class="md-range-labels"><span>10% · Reserva máxima</span><span>100% · Tudo</span></div></div>';
  const rows=breakdown.length?'<div class="md-srcs">'+breakdown.map(r=>'<div class="md-src"><span>'+esc(nm(s.byId.get(r.id)))+' <small>'+fmt(r.available)+' disponíveis</small></span><b>'+fmt(r.committed)+' enviados · '+fmt(r.remaining)+' ficam</b></div>').join('')+'</div>':'<p class="md-note">Nenhum município com acesso e tropas disponíveis.</p>';
  const verdict=a.plan.wins?'<div class="md-verdict ok"><strong>PODES CONQUISTAR</strong><span>'+fmt(a.total)+' contra '+fmt(a.defence)+'. Sobrevivem '+fmt(a.survivors)+' soldados.</span></div>':a.can?'<div class="md-verdict no"><strong>ATAQUE INSUFICIENTE</strong><span>Faltam '+fmt(a.plan.needed)+' soldados. Se confirmares, perdes as tropas enviadas e os defensores mantêm o município.</span></div>':'<div class="md-verdict no"><strong>ATAQUE INDISPONÍVEL</strong><span>'+esc(a.reason)+'</span></div>';
  return '<div class="md-tiles">'+tile("Defesa inimiga",fmt(a.defence),"de "+fmt(e.cap))+tile("Força disponível",fmt(a.available),plural(a.plan.breakdown.length,"município","municípios")+" participantes")+tile("A enviar",fmt(a.total),a.plan.commitment+"% por município")+tile("Resultado",a.plan.wins?"Vitória":a.can?"Falha":"Sem ataque","determinístico",a.plan.wins?"good":"bad")+'</div>'+slider+rows+verdict+
    sec("intel","Informação sobre o inimigo",row("Facção",esc(nm(s.byId.get(owner))))+row("Municípios",cnt,"controlados por esta facção")+row("Na região",m.rs.ownerCount+"/"+m.rs.total,esc(m.rs.name))+row("Regeneração","Automática","até à capacidade individual do município")+note("A informação detalhada de regeneração está disponível apenas para a tua própria facção."))+
    '<div class="md-actions"><button type="button" class="md-btn ghost" data-act="tab" data-tab="mil">Ver plano detalhado →</button></div>';
}

function tabEco(k, m) {
  const {s} = P(), e = m.e, b = bonusLines(k), mine = s.owners.get(k) === s.player;
  const speedNote = s.speed !== 1 ? row("Velocidade do jogo", "×" + s.speed, "multiplica a regeneração por segundo real") : "";
  return (mine ? sec("gen", "MILITARY REGENERATION BREAKDOWN", regenerationBreakdown(k)) : sec("gen", "Regeneração", note("A força deste município regenera automaticamente até à sua capacidade individual."))) +
    sec("cap", "Capacidade", row(mine ? "Pontos atuais" : "Defesa atual", fmt(e.mil) + " / " + fmt(e.cap)) + bar(e.pct, e.full ? "full" : "") + row("Capacidade restante", fmt(e.remaining)) + row("Tempo até ao limite", e.full ? "já no limite" : e.paused ? "em pausa" : fmtTime(e.eta)) + row("Progresso", e.pct.toFixed(1) + "%") +
      note(e.full ? (e.transferTo ? "Município no limite: a sobra é enviada para um vizinho aliado." : e.transferIn !== null ? "No limite. Se não for usado, transfere a sobra para um vizinho aliado em " + e.transferIn + "s." : "No limite sem vizinho aliado que a possa receber.") : "A regeneração para automaticamente no limite.")) +
    sec("tot", "Acumulado desde o início", row("Gerado por regeneração", fmt(e.generated)) + row("Recebido por transferência", fmt(e.received)) + row("Gasto (ataques e melhorias)", fmt(e.spent)) + note("Os contadores seguem este município durante toda a partida, mesmo que mude de dono."), false);
}

function tabMil(k, m) {
  const {s,nm,targetsForOwner}=P(),e=m.e,owner=s.owners.get(k);
  if(owner===s.player){
    const targets=targetsForOwner(k,s.player);
    const list=targets.length?targets.map(t=>{const p=P().buildAttackPlan(t,s.player),d=Math.floor(s.military.get(t)||0),sea=s.seaLinks.has(k+">"+t)||s.seaLinks.has(t+">"+k);return '<button type="button" class="md-target" data-act="goto" data-id="'+esc(t)+'"><span><strong>'+esc(nm(s.byId.get(t)))+'</strong><small>Defesa '+fmt(d)+' · '+(sea?"por mar":"por terra")+'</small></span><b class="'+(p.wins?"ok":"no")+'">'+(p.wins?"VITÓRIA PREVISTA":"FORÇA INSUF.")+'</b></button>'}).join(""):'<p class="md-note">Sem territórios inimigos acessíveis a partir daqui.</p>';
    return sec("troops","Tropas",row("Tropas locais",fmt(e.mil))+row("Defesa",fmt(e.mil),"as tropas locais defendem o município")+row("Força de ataque",fmt(e.mil),"as mesmas tropas contam nos ataques") + note("A percentagem mobilizada sai deste município; o restante fica na reserva local."))+
      sec("regen","MILITARY REGENERATION BREAKDOWN",regenerationBreakdown(k))+
       factionRegionSummary(s.player)+
      sec("targets","Alvos a partir daqui ("+targets.length+")",'<div class="md-targets">'+list+'</div>');
  }
  const a=m.a,rows=a.plan.breakdown.length?a.plan.breakdown.map(r=>'<div class="md-src"><span>'+esc(nm(s.byId.get(r.id)))+' · '+fmt(r.available)+' disponíveis</span><b>'+fmt(r.committed)+' enviados / '+fmt(r.remaining)+' ficam</b></div>').join(""):'<p class="md-note">Sem origens elegíveis.</p>';
  const exposed=a.plan.breakdown.filter(r=>r.remaining===0||r.remaining<=Math.max(2,Math.floor(r.available*.2)));
  return sec("plan","Plano de ataque",row("Modo",a.plan.mode==="individual"?"Individual · "+esc(nm(s.byId.get(a.plan.selectedSource)))+(a.plan.tieBreak?" · desempate aleatório":""):"Combinado · todos os "+a.plan.eligibleAll.length+" elegíveis")+row("Compromisso",a.plan.commitment+"% em cada município")+row("Defesa inimiga",fmt(a.defence))+row("Força disponível",fmt(a.available),plural(a.access.length,"município","municípios")+" com acesso")+row("Força comprometida",fmt(a.total))+row("Força necessária",fmt(a.defence+1))+row("Resultado",a.plan.wins?"Vitória certa":a.can?"Ataque repelido":"Sem força mobilizada","determinístico")+(a.can&&!a.plan.wins?'<div class="md-verdict no"><strong>Faltam '+fmt(a.plan.needed)+' soldados</strong><span>Se confirmares, as tropas enviadas perdem-se; a defesa inimiga fica intacta.</span></div>':!a.can?'<div class="md-verdict no"><strong>Ataque indisponível</strong><span>'+esc(a.reason)+'</span></div>':""))+
    sec("src","Mobilização por município ("+a.plan.breakdown.length+")",rows+(exposed.length?note("Atenção: "+exposed.length+" município(s) ficam com pouca ou nenhuma defesa após o compromisso.","warn"):""))+
    sec("after","Depois da batalha",row("Sobreviventes no alvo",fmt(a.survivors))+row("Tropas que ficam nas origens",fmt(a.plan.breakdown.reduce((n,r)=>n+r.remaining,0)))+(a.overflow?row("Excesso acima da capacidade",fmt(a.overflow),"não pode ser guardado no alvo"):"")+(a.plan.wins?row("Municípios teus","+1"):""));
}
function tabDef(k, m) {
  const {s, nm, buildAttackPlan, maxMilitary} = P(), e = m.e, owner = s.owners.get(k), mine = owner === s.player;
  const foes = new Set();
  for (const n of s.neighbors.get(k) || []) { const o = s.owners.get(n); if (o !== owner) foes.add(o); }
  const rows = [...foes].map(o => { const p = buildAttackPlan(k, o), you = o === s.player, force = p.available;
    return '<div class="md-threat ' + (p.sources.length ? "danger" : "safe") + '"><span><strong>' + (you ? "Tu" : esc(nm(s.byId.get(o)))) + '</strong><small>Força com acesso: ' + fmt(force) + ' · defesa: ' + fmt(e.mil) + '</small></span><b>' + (p.sources.length ? (you ? "PODES CONQUISTAR" : "PODE CONQUISTAR") : "NÃO CONSEGUE") + '</b></div>'; }).join("");
  const vuln = [...foes].filter(o => buildAttackPlan(k, o).sources.length).length;
  return '<div class="md-tiles">' + tile("Defesa", fmt(e.mil), "tropas locais") + tile("Regeneração", "+" + fmtRate(e.perSec) + "/s", e.rr.bonus ? "bónus regional" : "base") + '</div>' +
    sec("shield", "Estado da defesa", row("Tropas / limite", fmt(e.mil) + " / " + fmt(e.cap)) + bar(e.pct, e.full ? "full" : "") + row("Tempo até ao limite", e.full ? "já no limite" : e.paused ? "em pausa" : fmtTime(e.eta)) + note("A defesa é o número de tropas locais. Um ataque vence se a força somada for superior a esse número.")) +
    sec("threats", mine ? "Ameaças vizinhas (" + foes.size + ")" : "Quem pode atacar (" + foes.size + ")", foes.size ? '<div class="md-threats">' + rows + '</div>' + (mine ? note(vuln ? "Atenção: " + plural(vuln, "facção pode", "facções podem") + " conquistar este município agora." : "Nenhuma facção vizinha consegue conquistar este município neste momento.", vuln ? "warn" : "") : "") : '<p class="md-note">Sem vizinhos de outras facções.</p>');
}

function tabReg(k, m) {
  const {s, nm, col, REGION_MILITARY_BONUS} = P(), rs = m.rs, owner = s.owners.get(k), mine = owner === s.player;
  const mineN = rs.mine, enemyN = rs.total - rs.mine, pctMine = rs.total ? mineN / rs.total * 100 : 0;
  const holderDone = rs.holder;
  const factions = [...rs.byOwner].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([o, n]) => '<div class="md-src"><span><i class="md-dot sm" style="background:' + col(o) + '"></i>' + (o === s.player ? "Tu" : esc(nm(s.byId.get(o)))) + '</span><b>' + n + '</b></div>').join("");
  const chips = rs.members.map(x => '<button type="button" class="md-cell' + (x === k ? " cur" : "") + '" data-act="goto" data-id="' + esc(x) + '" style="background:' + col(s.owners.get(x)) + '" title="' + esc(nm(s.byId.get(x))) + '" aria-label="' + esc(nm(s.byId.get(x))) + '"></button>').join("");
  let contrib = "";
  if (!mine) contrib = note("Conquistar este município leva a região de " + mineN + "/" + rs.total + " para " + (mineN + 1) + "/" + rs.total + (mineN + 1 === rs.total ? " e completa-a: ativa +" + REGION_MILITARY_BONUS + "/s em todos os seus municípios." : ". Faltarão " + (rs.total - mineN - 1) + " para o bónus."));
  else if (mineN < rs.total) contrib = note("Faltam " + (rs.total - mineN) + " municípios para completar a região e ativar +" + REGION_MILITARY_BONUS + "/s em todos os teus municípios nela.");
  return '<div class="md-tiles">' + tile("Teus", mineN, Math.round(pctMine) + "% da região") + tile("De outras facções", enemyN, rs.factions - (mineN ? 1 : 0) + " facções") + '</div>' +
    sec("prog", esc(rs.name), row("Progresso para completar", mineN + "/" + rs.total) + '<div class="md-bar gold"><i style="width:' + pctMine.toFixed(1) + '%"></i></div>' + row("Tropas totais na região", fmt(rs.troops)) + row("Regeneração regional", "+" + REGION_MILITARY_BONUS + "/s", "só para o dono de todos os municípios da região") + contrib) +
    (mine ? sec("bon", "Bónus ativos", row("Município", "+1/s base") + row("Regional", holderDone ? (holderDone === s.player ? "ATIVO · tu" : "ATIVO · " + esc(nm(s.byId.get(holderDone)))) : "inativo", holderDone ? "+" + REGION_MILITARY_BONUS + "/s em todos os municípios da região" : "região dividida") + row("Global", "—", "não existem")) : "") +
    sec("map", "Municípios da região", '<div class="md-cells">' + chips + '</div>' + note("Cada quadrado é um município, na cor do dono. Toca para o ver.") + factions, false);
}

function footHTML(k, m) {
  if (P().s.owners.get(k) === P().s.player) return "";
  const a = m.a;
  return '<div class="md-foot"><button type="button" class="md-attack" data-act="attack"' + (a.can ? "" : " disabled") + '><span>' + ico("sword") + (a.can ? "ATACAR" : "ATAQUE INDISPONÍVEL") + '</span><small>' + (a.can ? "Enviar " + fmt(a.total) + " contra " + fmt(a.defence) : esc(a.reason.split(".")[0])) + '</small></button></div>';
}

function exposureHTML(exposure) {
  const labels={SAFE:"SEGURA",EXPOSED:"EXPOSTA",CRITICAL:"CRÍTICA",UNDEFENDED:"SEM DEFESA"};
  const icons={SAFE:"✓",EXPOSED:"!",CRITICAL:"⚠",UNDEFENDED:"×"};
  const counts=Object.entries(exposure.summary).map(([key,count])=>'<span class="md-exposure-count '+key.toLowerCase()+'">'+icons[key]+' '+count+' '+labels[key]+'</span>').join("");
  const rows=exposure.rows.map(r=>'<div class="md-exposure-row '+r.status.toLowerCase()+'"><span><strong>'+esc(r.name)+'</strong><small>'+fmt(r.available)+' atuais · '+fmt(r.committed)+' enviados · '+fmt(r.remaining)+' restantes</small></span><b>'+labels[r.status]+' · '+Math.round(r.remainingPct)+'%<small>Limite '+fmt(r.capacity)+' · '+Math.round(r.capacityPct)+'% da capacidade</small></b></div>').join("");
  return '<section class="md-intel-section"><div class="md-intel-heading">EXPOSIÇÃO DEFENSIVA</div><div class="md-exposure-counts">'+counts+'</div><div class="md-exposure-list">'+(rows||'<p class="md-note">Sem municípios participantes.</p>')+'</div><p class="md-note">Percentagem restante calculada sobre as tropas atuais de cada origem. Esta análise informa, mas nunca bloqueia, o ataque.</p></section>';
}
function efficiencyHTML(efficiency) {
  const cls=efficiency.level.toLowerCase();
  return '<section class="md-intel-section"><div class="md-intel-heading">EFICIÊNCIA DO ATAQUE</div><div class="md-efficiency '+cls+'"><strong>'+efficiency.level+'</strong><span>'+esc(efficiency.reason)+'</span></div></section>';
}
function comparisonHTML(comparison, selectedMode) {
  const headers='<thead><tr><th>Métrica</th><th>Individual</th><th>Combinado</th></tr></thead>';
  const metric=(label,key,format=value=>String(value))=>'<tr><th>'+label+'</th>'+comparison.map(x=>'<td class="'+(x.mode===selectedMode?"selected":"")+'">'+format(x[key])+'</td>').join("")+'</tr>';
  return '<section class="md-intel-section"><div class="md-intel-heading">COMPARAÇÃO DE ATAQUES</div><div class="md-comparison-wrap"><table class="md-comparison">'+headers+'<tbody>'+metric("Municípios","municipalities")+metric("Disponíveis","available",fmt)+metric("Comprometidos","committed",fmt)+metric("Restantes","remaining",fmt)+metric("Resultado","result",v=>v.replace("EXPECTED ",""))+'</tbody></table></div></section>';
}
function attackForecastHTML(m) {
  const a=m.a,p=a.plan,rows=p.breakdown.map(r=>'<div class="md-src"><span>'+esc(P().nm(P().s.byId.get(r.id)))+' <small>'+fmt(r.available)+' disponíveis</small></span><b>'+fmt(r.committed)+' enviados · '+fmt(r.remaining)+' ficam</b></div>').join("");
  const result=!p.sources.length?'<div class="md-verdict no"><strong>INSUFFICIENT TROOPS</strong><span>'+esc(a.reason||"Não existem tropas elegíveis para este ataque.")+'</span></div>':p.wins?'<div class="md-verdict ok"><strong>EXPECTED VICTORY</strong><span>'+fmt(a.total)+' tropas contra '+fmt(a.defence)+' de defesa. '+fmt(a.survivors)+' sobreviventes previstos no município conquistado.</span></div>':'<div class="md-verdict no"><strong>EXPECTED DEFEAT</strong><span>'+fmt(a.total)+' contra '+fmt(a.defence)+'. Perderás as '+fmt(a.total)+' tropas comprometidas; a defesa inimiga mantém-se.</span></div>';
  return '<div class="md-intel-metrics">'+tile("Disponíveis",fmt(a.available),p.breakdown.length+" município(s) participantes")+tile("Comprometidas",fmt(a.total),p.commitment+"% por origem")+tile("Restantes",fmt(a.remainingFriendly),"em todos os municípios elegíveis")+tile("Defesa inimiga",fmt(a.defence),"mínimo para vencer: "+fmt(a.defence+1))+'</div>'+result+
    '<section class="md-intel-section"><div class="md-intel-heading">FORÇA DE ATAQUE POR MUNICÍPIO</div><div class="md-srcs">'+(rows||'<p class="md-note">Nenhum município elegível.</p>')+'</div></section>'+
    exposureHTML(a.exposure)+efficiencyHTML(a.efficiency)+comparisonHTML(a.comparison,p.mode);
}
function attackOnlyModalHTML(m) {
  const a=m.a,plan=a.plan,{s,nm}=P(),confirming=!!cur.confirmStage;
  const targetName=confirming?'<h3>'+esc(nm(s.byId.get(cur.id)))+'</h3><p class="md-attack-subtitle">CONFIRMAÇÃO FINAL</p>':'<h3>Pré-visualização tática</h3>';
  const stale=cur.staleReview?'<p class="md-note warn">As tropas, a propriedade ou a elegibilidade mudaram. A previsão foi atualizada; revê-a e confirma novamente.</p>':"";
  const slider='<div class="md-commitment"><label for="attackCommitmentModal">Compromisso de tropas <strong>'+plan.commitment+'%</strong></label><input id="attackCommitmentModal" type="range" min="10" max="100" step="5" value="'+plan.commitment+'" data-act="commitment" aria-label="Percentagem de tropas a comprometer"><div class="md-range-labels"><span>10%</span><span>100%</span></div></div>';
  if(confirming){
    const summary='<section class="md-intel-section"><div class="md-intel-heading">RESUMO FINAL</div>'+row("Alvo",esc(nm(s.byId.get(cur.id))) )+row("Modo",plan.mode==="individual"?"Individual · "+esc(nm(s.byId.get(plan.selectedSource)))+(plan.tieBreak?" · desempate aleatório":""):"Combinado · todos os "+plan.eligibleAll.length+" elegíveis")+row("Compromisso",plan.commitment+"% por município")+row("Municípios participantes",plan.breakdown.length)+row("Tropas comprometidas",fmt(plan.total))+row("Tropas restantes",fmt(a.remainingFriendly))+row(plan.wins?"Sobreviventes previstos":"Perdas previstas",fmt(plan.wins?a.survivors:plan.total))+row("Eficiência",a.efficiency.level,a.efficiency.reason)+row("Exposição",a.exposure.summary.CRITICAL+" críticas · "+a.exposure.summary.UNDEFENDED+" sem defesa","aviso informativo")+'</section>';
    return '<div class="md-modal-card md-attack-only md-attack-intelligence"><span class="md-kicker">CONFIRMAÇÃO FINAL</span>'+targetName+attackModeSelector(plan)+slider+stale+summary+exposureHTML(a.exposure)+
      '<div class="md-modal-actions"><button type="button" class="md-btn ghost" data-act="back-review">Voltar ao plano</button><button type="button" class="md-btn danger" data-act="do-attack"'+(a.can?'':' disabled')+'>Confirmar ataque</button></div></div>';
  }
  return '<div class="md-modal-card md-attack-only md-attack-intelligence"><span class="md-kicker">PAINEL DE ATAQUE</span>'+targetName+attackModeSelector(plan)+slider+stale+attackForecastHTML(m)+
    '<div class="md-modal-actions"><button type="button" class="md-btn ghost" data-act="cancel">Cancelar</button><button type="button" class="md-btn danger" data-act="review-attack"'+(a.can?'':' disabled')+'>Rever e confirmar ataque</button></div></div>';
}

function modalHTML(m) {
  if(!cur.confirm)return "";
  const {s,nm,MILITARY_UPGRADE_COST,MILITARY_CAP_INCREASE}=P(),k=cur.id,name=esc(nm(s.byId.get(k)));
  if(cur.confirm.type==="upgrade"){
    const e=m.e,ok=e.mil>=MILITARY_UPGRADE_COST&&s.owners.get(k)===s.player;
    return '<div class="md-modal-card"><span class="md-kicker">CONFIRMAR MELHORIA</span><h3>'+name+'</h3>'+row("Soldados sacrificados",MILITARY_UPGRADE_COST)+row("Tropas depois",fmt(Math.max(0,e.mil-MILITARY_UPGRADE_COST)))+row("Limite",fmt(e.cap)+" → "+fmt(e.cap+MILITARY_CAP_INCREASE))+note("Os soldados sacrificados desaparecem. O benefício é permanente para este município.","warn")+'<div class="md-modal-actions"><button type="button" class="md-btn ghost" data-act="cancel">Cancelar</button><button type="button" class="md-btn" data-act="do-upgrade"'+(ok?"":" disabled")+'>Confirmar</button></div></div>';
  }
  const a=m.a,rows=a.plan.breakdown.map(r=>'<div class="md-src"><span>'+esc(nm(s.byId.get(r.id)))+' · '+fmt(r.available)+' disponíveis</span><b>'+fmt(r.committed)+' enviados / '+fmt(r.remaining)+' ficam</b></div>').join("");
  const exposed=a.plan.breakdown.filter(r=>r.remaining===0||r.remaining<=Math.max(2,Math.floor(r.available*.2)));
  const warning=exposed.length?note("Atenção: "+exposed.length+" origem(ns) ficam com pouca ou nenhuma defesa.","warn"):"";
  const result=a.plan.wins?"Vitória determinística · "+fmt(a.total-a.defence)+" sobreviventes antes do limite.":"Ataque repelido · faltam "+fmt(a.plan.needed)+" soldados; os defensores mantêm o município.";
  const modeSummary=a.plan.mode==="individual"?"Individual · "+esc(nm(s.byId.get(a.plan.selectedSource)))+(a.plan.tieBreak?" · desempate aleatório":""):"Combinado · todos os "+a.plan.eligibleAll.length+" municípios elegíveis";
  return '<div class="md-modal-card"><span class="md-kicker">CONFIRMAR ATAQUE</span><h3>'+name+'</h3>'+
    attackModeSelector(a.plan)+
    '<div class="md-commitment"><label for="attackCommitmentModal">Compromisso por município <strong>'+a.plan.commitment+'%</strong></label><input id="attackCommitmentModal" type="range" min="10" max="100" step="5" value="'+a.plan.commitment+'" data-act="commitment" aria-label="Percentagem de tropas a comprometer"><div class="md-range-labels"><span>10%</span><span>100%</span></div></div>'+
    row("Modo de ataque",modeSummary)+row("Força de ataque disponível",fmt(a.available),plural(a.plan.breakdown.length,"município participante","municípios participantes"))+row("Tropas comprometidas",fmt(a.total),a.plan.commitment+"% calculados separadamente em cada município")+row("Tropas restantes nas origens",fmt(a.plan.breakdown.reduce((n,r)=>n+r.remaining,0)))+row("Sobreviventes estimados",fmt(a.survivors))+
    '<div class="md-srcs">'+rows+'</div>'+row("Defesa inimiga",fmt(a.defence),"proprietário: "+esc(nm(s.byId.get(s.owners.get(k)))))+row("Resultado esperado",a.plan.wins?"Conquista":"Ataque repelido",result)+warning+
    '<div class="md-modal-actions"><button type="button" class="md-btn ghost" data-act="cancel">Cancelar</button><button type="button" class="md-btn danger" data-act="do-attack"'+(a.can?"":" disabled")+'>Confirmar ataque</button></div></div>';
}

/* ---------- DOM patching: keeps buttons alive between ticks and lets the bars animate ---------- */
function sync(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) { a.replaceWith(b.cloneNode(true)); return; }
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.nodeType !== 1) return;
  for (const at of [...a.attributes]) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
  for (const at of b.attributes) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
  syncKids(a, b);
}
function syncKids(a, b) {
  const ac = [...a.childNodes], bc = [...b.childNodes];
  for (let i = 0; i < Math.max(ac.length, bc.length); i++) {
    if (!ac[i]) a.appendChild(bc[i].cloneNode(true)); else if (!bc[i]) ac[i].remove(); else sync(ac[i], bc[i]);
  }
}
function patch(el, html) { const t = document.createElement("div"); t.innerHTML = html; syncKids(el, t); }

function render() {
  if (!cur) return;
  const {s, nm} = P(), k = cur.id, f = s.byId.get(k);
  if (!s.running || !f) { hide(); return; }
  const owner = s.owners.get(k), mine = owner === s.player;
  if (cur.mine !== undefined && cur.mine !== mine) {
    cur.confirm = null; cur.open = new Set(); cur.attackOnly = !mine;
    if (!mine) { cur.attackMode = "individual"; cur.confirm = {type:"attack",at:Date.now()-1000}; }
  }
  cur.mine = mine;
  const m = {e: econ(k), rs: regionStats(k), district: DISTRICTS[(f.properties.DICO || "").slice(0, 2)] || "Portugal"};
  if (!mine) m.a = analyse(k, cur.attackMode);
  if (!mine && cur.attackOnly) {
    if(cur.confirmStage&&cur.reviewSignature!==m.a.signature){cur.confirmStage=false;cur.staleReview=true;}
    root.classList.add("hidden");
    patch(root, "");
    document.querySelector(".map-wrap").classList.remove("dash-open");
    patch(modal.firstElementChild, attackOnlyModalHTML(m));
    modal.classList.remove("hidden");
    return;
  }
  root.classList.remove("hidden");
  const tabs = TABS.map(([key, label, icon]) => '<button type="button" role="tab" class="md-tab' + (cur.tab === key ? " active" : "") + '" data-act="tab" data-tab="' + key + '" aria-selected="' + (cur.tab === key) + '">' + ico(icon) + '<span>' + label + '</span></button>').join("");
  const body = {resumo: tabResumo, eco: tabEco, mil: tabMil, def: tabDef, reg: tabReg}[cur.tab](k, m);
  root.dataset.owner = mine ? "own" : "enemy";
  root.dataset.expanded = String(cur.expanded);
  patch(root, headHTML(k, m) + '<div class="md-tabs" role="tablist">' + tabs + '</div><div class="md-body" role="tabpanel">' + body + '</div>' + footHTML(k, m));
  patch(modal.firstElementChild, modalHTML(m));
  modal.classList.toggle("hidden", !cur.confirm);
}

function show(id) {
  const same = cur && cur.id === id;
  const {s} = P(), mine = s.owners.get(id) === s.player;
  const attackOnly = !mine;
  cur = {id, tab: cur ? cur.tab : "resumo", expanded: same ? cur.expanded : (!mine || !phone()), open: same ? cur.open : new Set(), attackMode: "individual", attackOnly, confirm: attackOnly ? {type:"attack",at:Date.now()-1000} : null, confirmStage:false, staleReview:false, reviewSignature:null, planCache:new Map(), latestPlan:null, latestSignature:null, mine: undefined};
  if (attackOnly) root.classList.add("hidden");
  else {
    root.classList.remove("hidden");
    document.querySelector(".map-wrap").classList.add("dash-open");
  }
  render();
}
function hide() {
  if (!cur) return;
  cur = null;
  root.classList.add("hidden"); modal.classList.add("hidden");
  document.querySelector(".map-wrap").classList.remove("dash-open");
}
function close() {
  hide();
  const {s} = P();
  // Only the highlight is cleared; the map itself is not touched, so the view stays where it was.
  if (s.running) { s.selected = null; s.inspected = null; P().refresh(); }
}

function act(el) {
  const a = el.dataset.act, {s} = P();
  if (a === "close") return close();
  if (a === "toggle") { cur.expanded = !cur.expanded; return render(); }
  if (a === "tab") { cur.tab = el.dataset.tab; cur.expanded = true; return render(); }
  if (a === "sec") { const key = el.dataset.sec; cur.open.has(key) ? cur.open.delete(key) : cur.open.add(key); return render(); }
  if (a === "goto") return P().mapClick(el.dataset.id);
  if (a === "upgrade") { cur.confirm = {type: "upgrade", at: Date.now()}; return render(); }
  if (a === "attack-mode") { if (cur.confirm?.type === "attack" && (el.dataset.mode === "individual" || el.dataset.mode === "combined")) { cur.attackMode = el.dataset.mode; cur.confirmStage=false; cur.staleReview=false; } return render(); }
  if (a === "review-attack") { cur.confirmStage=true; cur.reviewSignature=cur.latestSignature; cur.staleReview=false; return render(); }
  if (a === "back-review") { cur.confirmStage=false; cur.staleReview=false; return render(); }
  if (a === "attack") { cur.confirm = {type: "attack", at: Date.now()}; return render(); }
  if (a === "cancel") { if (cur.attackOnly) return close(); cur.confirm = null; return render(); }
  if (a === "do-upgrade") {
    const k = cur.id; cur.confirm = null;
    if (s.owners.get(k) === s.player && P().upgradeMunicipality(k, false)) P().refresh(); else render();
    return;
  }
  if (a === "do-attack") {
    if (!cur.confirm || !cur.confirmStage) return;
    const k=cur.id,commitment=s.attackCommitment,mode=cur.attackMode;
    const fresh=calculateAttackIntelligence(k,mode);
    if(fresh.signature!==cur.reviewSignature){cur.confirmStage=false;cur.staleReview=true;render();return;}
    s.inspected=k;
    const result=P().combinedAttack(k,commitment,mode,fresh.plan);
    if(result===undefined){cur.confirmStage=false;cur.staleReview=true;render();return;}
    hide();return;
  }
}

function init() {
  root = document.createElement("section");
  root.id = "muniDash"; root.className = "mdash hidden"; root.setAttribute("aria-label", "Painel do município");
  document.querySelector(".map-wrap").appendChild(root);
  modal = document.createElement("div");
  modal.id = "muniDashModal"; modal.className = "md-modal hidden"; modal.innerHTML = "<div></div>";
  document.body.appendChild(modal);
  const handle=e=>{const el=e.target.closest("[data-act]");if(el&&!el.disabled)act(el)};
  const handleInput=e=>{const el=e.target.closest('[data-act="commitment"]');if(!el||!cur)return;P().setAttackCommitment(Number(el.value))};
  root.addEventListener("click",handle);root.addEventListener("input",handleInput);
  modal.addEventListener("click",e=>{if(e.target===modal){if(cur?.attackOnly)close();else{cur.confirm=null;render()}}else handle(e)});
  modal.addEventListener("input",handleInput);
  // Keep taps on the panel from reaching the map underneath.
  for (const el of [root, modal]) for (const t of ["pointerdown", "touchstart", "wheel", "dblclick"]) el.addEventListener(t, e => e.stopPropagation(), {passive: true});
  document.addEventListener("pbr:inspect", e => show(e.detail.id));
  document.addEventListener("pbr:update", () => { if (cur) render(); });
  document.addEventListener("pbr:reset", hide);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && cur) { if (cur.attackOnly) close(); else if (cur.confirm) { cur.confirm = null; render(); } else close(); } });
}
init();
})();
