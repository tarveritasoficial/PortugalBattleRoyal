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
function analyse(k) {
  const {s, nm, canAttackFrom, buildAttackPlan, maxMilitary, regenRate, id} = P();
  const plan = buildAttackPlan(k, s.player), defence = Math.floor(s.military.get(k) || 0), access = [];
  for (const f of s.features) { const a = id(f); if (s.owners.get(a) === s.player && canAttackFrom(a, k, s.player)) access.push(a); }
  const available = plan.available, total = plan.total, can = plan.sources.length > 0 && !s.paused;
  const cap = maxMilitary(k), survivors = plan.sources.length ? Math.min(cap, total - defence) : 0;
  const region = regionStats(k), f = s.byId.get(k);
  const completes = plan.sources.length && region.mine === region.total - 1 && region.members.includes(k);
  let reason = "", wait = null;
  if (s.paused) reason = "O jogo está em pausa. Retoma para atacar.";
  else if (!access.length) reason = "Nenhum município teu tem fronteira terrestre ou rota marítima com este alvo. Conquista um território vizinho primeiro.";
  else if (!plan.sources.length) {
    reason = "As forças somadas dos teus " + plural(access.length, "município com acesso", "municípios com acesso") + " são " + available + " e a defesa é " + defence + ". É preciso superar a defesa: faltam " + (defence + 1 - available) + " soldados.";
    const mineGrowth = access.reduce((n, a) => n + ((s.military.get(a) || 0) < maxMilitary(a) ? regenRate(a).total : 0), 0), theirs = defence < cap ? regenRate(k).total : 0, net = mineGrowth - theirs;
    if (net > 0) wait = (defence + 1 - available) / (net * s.speed); else reason += " A regeneração inimiga acompanha a tua: não há progresso previsto.";
  }
  const exposed = new Map();
  for (const a of plan.sources) { const foes = [...(s.neighbors.get(a) || [])].filter(n => s.owners.get(n) !== s.player && n !== k); exposed.set(a, foes.length); }
  return {plan, defence, available, total, can, access, survivors, overflow: plan.sources.length ? Math.max(0, total - defence - cap) : 0, completes, reason, wait, exposed, cap, name: nm(f)};
}

/* ---------- HTML builders ---------- */
const sec = (key, title, body, open = true) => '<div class="md-sec' + (open !== cur.open.has(key) ? " open" : "") + '"><button type="button" class="md-sec-h" data-act="sec" data-sec="' + key + '"><span>' + title + '</span><i></i></button><div class="md-sec-b">' + body + '</div></div>';
const row = (l, v, hint) => '<div class="md-row"><span>' + l + (hint ? '<small>' + hint + '</small>' : '') + '</span><b>' + v + '</b></div>';
const tile = (l, v, sub, cls = "") => '<div class="md-tile ' + cls + '"><small>' + l + '</small><strong>' + v + '</strong>' + (sub ? '<em>' + sub + '</em>' : '') + '</div>';
const bar = (pct, cls = "") => '<div class="md-bar ' + cls + '"><i style="width:' + pct.toFixed(1) + '%"></i></div>';
const note = (t, cls = "") => '<p class="md-note ' + cls + '">' + t + '</p>';
const chip = (t, cls = "") => '<span class="md-chip ' + cls + '">' + t + '</span>';

function bonusLines(k) {
  const {s, reg, MILITARY_BASE_REGEN, REGION_MILITARY_BONUS} = P(), e = econ(k), rs = regionStats(k), owner = s.owners.get(k);
  const done = P().regionCompletedBy(reg(s.byId.get(k)), owner), have = rs.byOwner.get(owner) || 0;
  return {done, lines:
    row("Município · base", "+" + MILITARY_BASE_REGEN + "/s", "Todo o município regenera tropas") +
    row("Região · NUTS III", done ? "+" + REGION_MILITARY_BONUS + "/s (+" + Math.round(REGION_MILITARY_BONUS / MILITARY_BASE_REGEN * 100) + "%)" : "inativo",
      done ? "Região completa: bónus ativo em todos os seus municípios" : "Faltam " + (rs.total - have) + " municípios de " + esc(rs.name) + " (" + have + "/" + rs.total + ")") +
    row("Global", "—", "Não existem bónus globais nas regras atuais")};
}
const esc = v => P().esc(v);

function headHTML(k, m) {
  const {s, nm, reg, col} = P(), f = s.byId.get(k), owner = s.owners.get(k), mine = owner === s.player, e = m.e;
  const label = mine ? "Tropas" : "Defesa";
  return '<div class="md-head"><i class="md-dot" style="background:' + col(owner) + '"></i><div class="md-title"><h2>' + esc(nm(f)) + '</h2><p>' + esc(m.district) + ' · ' + esc(reg(f)) + '</p></div>' +
    '<span class="md-badge ' + (mine ? "own" : "enemy") + '">' + (mine ? "TEU" : "INIMIGO") + '</span>' +
    '<button type="button" class="md-ico md-toggle" data-act="toggle" aria-label="Expandir ou reduzir">' + ico("up") + '</button>' +
    '<button type="button" class="md-ico" data-act="close" aria-label="Fechar painel">' + ico("close") + '</button></div>' +
    '<div class="md-live"><div class="md-live-top"><span class="md-live-l">' + label + '</span><b>' + fmt(e.mil) + '</b><span>/ ' + fmt(e.cap) + '</span><em class="' + (e.full ? "full" : "") + '">' + (e.full ? "NO LIMITE" : "+" + fmt(e.perSec) + "/s") + '</em></div>' +
    bar(e.pct, e.full ? "full" : "") +
    '<div class="md-live-sub"><span>' + e.pct.toFixed(0) + '% da capacidade</span><span>' + (e.full ? "Capacidade máxima" : e.paused ? "Em pausa" : "Cheio em " + fmtTime(e.eta)) + '</span></div></div>';
}

function tabResumo(k, m) {
  const {s, nm, reg, counts} = P(), e = m.e, rs = m.rs, owner = s.owners.get(k), mine = owner === s.player, b = bonusLines(k);
  if (mine) {
    const targets = P().targetsForOwner(k, s.player).length;
    return '<div class="md-tiles">' + tile("Tropas locais", fmt(e.mil), "defesa e ataque") + tile("Capacidade", fmt(e.cap), "máximo atual") + tile("Regeneração", "+" + fmt(e.perSec) + "/s", e.rr.bonus ? "com bónus regional" : "sem bónus regional", e.rr.bonus ? "gold" : "") + tile("Região", rs.mine + "/" + rs.total, Math.round(rs.mine / rs.total * 100) + "% controlada") + '</div>' +
      sec("how", "Como gera pontos", row("Base", "+" + e.rr.base + "/s") + row("Bónus regional", e.rr.bonus ? "+" + e.rr.bonus + "/s" : "—") + row("Total", "+" + e.rr.total + "/s", e.perSec !== e.rr.total ? "× " + s.speed + " de velocidade = +" + fmt(e.perSec) + "/s reais" : "") + note("A regeneração para exatamente no limite de " + fmt(e.cap) + ". " + (e.transferTo ? "A sobra está a ser transferida para " + esc(nm(s.byId.get(e.transferTo))) + "." : e.transferIn !== null ? "Transferência automática da sobra em " + e.transferIn + "s." : ""))) +
      sec("own", "Propriedade", row("Dono", "O teu território") + row("Facção", esc(nm(s.byId.get(owner)))) + row("Municípios teus", counts().get(s.player) || 0, "de 308") + row("Alvos alcançáveis", targets, targets ? "vê-los no separador Militar" : "sem inimigos adjacentes")) +
      '<div class="md-actions"><button type="button" class="md-btn" data-act="tab" data-tab="mil">Gerir tropas →</button><button type="button" class="md-btn ghost" data-act="tab" data-tab="eco">Ver economia →</button></div>';
  }
  const a = m.a, cnt = counts().get(owner) || 0;
  const verdict = a.plan.sources.length
    ? '<div class="md-verdict ok"><strong>PODES ATACAR</strong><span>Vitória certa: ' + fmt(a.total) + ' contra ' + fmt(a.defence) + '. Sobrevivem ' + fmt(a.survivors) + ' soldados no município conquistado.</span></div>'
    : '<div class="md-verdict no"><strong>NÃO PODES ATACAR AGORA</strong><span>' + esc(a.reason) + '</span></div>';
  return '<div class="md-tiles">' + tile("Defesa inimiga", fmt(a.defence), "de " + fmt(e.cap)) + tile("Força disponível", fmt(a.available), plural(a.access.length, "município", "municípios") + " com acesso") + tile("A enviar", fmt(a.total), a.plan.sources.length ? plural(a.plan.sources.length, "origem", "origens") : "—") + tile("Resultado", a.plan.sources.length ? "Vitória" : "Sem ataque", "determinístico", a.plan.sources.length ? "good" : "bad") + '</div>' + verdict +
    sec("intel", "Informação sobre o inimigo", row("Facção", esc(nm(s.byId.get(owner)))) + row("Municípios", cnt, "controlados por esta facção") + row("Na região", m.rs.ownerCount + "/" + m.rs.total, esc(m.rs.name)) + row("Regeneração", "+" + fmt(e.perSec) + "/s", e.rr.bonus ? "com bónus regional" : "sem bónus regional") + note("Neste jogo todas as forças são visíveis: os valores mostrados são exatos, não estimativas.")) +
    '<div class="md-actions"><button type="button" class="md-btn ghost" data-act="tab" data-tab="mil">Ver plano de ataque →</button></div>';
}

function tabEco(k, m) {
  const {s} = P(), e = m.e, b = bonusLines(k), mine = s.owners.get(k) === s.player;
  const speedNote = s.speed !== 1 ? row("Velocidade do jogo", "×" + s.speed, "multiplica a regeneração por segundo real") : "";
  return sec("gen", "Como gera pontos", b.lines + '<div class="md-total">' + row("Total por segundo", "+" + fmt(e.perSec), e.rr.total + "/s de jogo" + (s.speed !== 1 ? " × " + s.speed : "")) + row("Total por minuto", "+" + fmt(e.perMin)) + speedNote + '</div>') +
    sec("cap", "Capacidade", row(mine ? "Pontos atuais" : "Defesa atual", fmt(e.mil) + " / " + fmt(e.cap)) + bar(e.pct, e.full ? "full" : "") + row("Capacidade restante", fmt(e.remaining)) + row("Tempo até ao limite", e.full ? "já no limite" : e.paused ? "em pausa" : fmtTime(e.eta)) + row("Progresso", e.pct.toFixed(1) + "%") +
      note(e.full ? (e.transferTo ? "Município no limite: a sobra é enviada para um vizinho aliado." : e.transferIn !== null ? "No limite. Se não for usado, transfere a sobra para um vizinho aliado em " + e.transferIn + "s." : "No limite sem vizinho aliado que a possa receber.") : "A regeneração para automaticamente no limite.")) +
    sec("tot", "Acumulado desde o início", row("Gerado por regeneração", fmt(e.generated)) + row("Recebido por transferência", fmt(e.received)) + row("Gasto (ataques e melhorias)", fmt(e.spent)) + note("Os contadores seguem este município durante toda a partida, mesmo que mude de dono."), false);
}

function tabMil(k, m) {
  const {s, nm, targetsForOwner, MILITARY_UPGRADE_COST, MILITARY_CAP_INCREASE, MILITARY_BASE_REGEN} = P(), e = m.e, owner = s.owners.get(k);
  if (owner === s.player) {
    const targets = targetsForOwner(k, s.player), canUp = e.mil >= MILITARY_UPGRADE_COST;
    const list = targets.length ? targets.map(t => { const p = P().buildAttackPlan(t, s.player), d = Math.floor(s.military.get(t) || 0), sea = s.seaLinks.has(k + ">" + t) || s.seaLinks.has(t + ">" + k);
      return '<button type="button" class="md-target" data-act="goto" data-id="' + esc(t) + '"><span><strong>' + esc(nm(s.byId.get(t))) + '</strong><small>Defesa ' + fmt(d) + ' · ' + (sea ? "por mar" : "por terra") + '</small></span><b class="' + (p.sources.length ? "ok" : "no") + '">' + (p.sources.length ? "PODES ATACAR" : "FORÇA INSUF.") + '</b></button>'; }).join("") : '<p class="md-note">Sem territórios inimigos acessíveis a partir daqui.</p>';
    return sec("troops", "Tropas", row("Tropas locais", fmt(e.mil)) + row("Defesa", fmt(e.mil), "as tropas locais defendem o município") + row("Força de ataque", fmt(e.mil), "as mesmas tropas contam nos ataques combinados") + note("Não há dois reservatórios: o mesmo valor serve de defesa e de ataque. Num ataque, as tropas dos municípios mobilizados ficam a 0.")) +
      sec("regen", "Regeneração das tropas", row("Por segundo", "+" + fmt(e.perSec)) + row("Limite máximo", fmt(e.cap)) + note("Regenera +" + MILITARY_BASE_REGEN + "/s (e +1/s com a região completa) até ao limite. Quando está no limite há 60s, transfere a sobra para um vizinho aliado.")) +
      sec("up", "Melhoria do limite", row("Custo", MILITARY_UPGRADE_COST + " soldados", "sacrificados deste município") + row("Efeito", "+" + MILITARY_CAP_INCREASE + " no limite", "de " + fmt(e.cap) + " para " + fmt(e.cap + MILITARY_CAP_INCREASE)) +
        '<button type="button" class="md-btn" data-act="upgrade"' + (canUp ? "" : " disabled") + '>' + (canUp ? "Aumentar limite · sacrificar " + MILITARY_UPGRADE_COST : "Faltam " + (MILITARY_UPGRADE_COST - e.mil) + " soldados") + '</button>' + note("Pede sempre confirmação antes de gastar tropas.")) +
      sec("targets", "Alvos a partir daqui (" + targets.length + ")", '<div class="md-targets">' + list + '</div>');
  }
  const a = m.a;
  const src = a.plan.sources.length ? a.plan.sources.map(a2 => '<div class="md-src"><span>' + esc(nm(s.byId.get(a2))) + '</span><b>' + fmt(s.military.get(a2) || 0) + '</b></div>').join("") : '<p class="md-note">Ainda não há uma força suficiente.</p>';
  return sec("plan", "Plano de ataque", row("Defesa inimiga", fmt(a.defence)) + row("Força disponível", fmt(a.available), plural(a.access.length, "município", "municípios") + " com acesso") + row("Força a enviar", fmt(a.total), "o menor conjunto que supera a defesa") + row("Vantagem", a.plan.sources.length ? "+" + fmt(a.total - a.defence) : "—") + row("Probabilidade de vitória", a.plan.sources.length ? "100%" : "0%", "sem sorte envolvida: ganha quem tiver mais soldados") + (a.can ? "" : '<div class="md-verdict no"><strong>Ataque indisponível</strong><span>' + esc(a.reason) + (a.wait !== null ? " Estimativa: ~" + fmtTime(a.wait) + " se mantiveres o ritmo atual." : "") + '</span></div>')) +
    sec("src", "Origens mobilizadas (" + a.plan.sources.length + ")", src) +
    sec("after", "Depois da conquista", row("Sobreviventes na guarnição", fmt(a.survivors)) + (a.overflow ? row("Perdidos por excesso de limite", fmt(a.overflow), "o limite do alvo é " + fmt(a.cap)) : "") + row("Municípios teus", "+1") + (a.completes ? row("Região completa", "+1/s", "bónus em todos os municípios de " + esc(m.rs.name)) : ""));
}

function tabDef(k, m) {
  const {s, nm, buildAttackPlan, maxMilitary} = P(), e = m.e, owner = s.owners.get(k), mine = owner === s.player;
  const foes = new Set();
  for (const n of s.neighbors.get(k) || []) { const o = s.owners.get(n); if (o !== owner) foes.add(o); }
  const rows = [...foes].map(o => { const p = buildAttackPlan(k, o), you = o === s.player, force = p.available;
    return '<div class="md-threat ' + (p.sources.length ? "danger" : "safe") + '"><span><strong>' + (you ? "Tu" : esc(nm(s.byId.get(o)))) + '</strong><small>Força com acesso: ' + fmt(force) + ' · defesa: ' + fmt(e.mil) + '</small></span><b>' + (p.sources.length ? (you ? "PODES CONQUISTAR" : "PODE CONQUISTAR") : "NÃO CONSEGUE") + '</b></div>'; }).join("");
  const vuln = [...foes].filter(o => buildAttackPlan(k, o).sources.length).length;
  return '<div class="md-tiles">' + tile("Defesa", fmt(e.mil), "tropas locais") + tile("Regeneração", "+" + fmt(e.perSec) + "/s", e.rr.bonus ? "bónus regional" : "base") + '</div>' +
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
    sec("bon", "Bónus ativos", row("Município", "+1/s base") + row("Regional", holderDone ? (holderDone === s.player ? "ATIVO · tu" : "ATIVO · " + esc(nm(s.byId.get(holderDone)))) : "inativo", holderDone ? "+" + REGION_MILITARY_BONUS + "/s em todos os municípios da região" : "região dividida") + row("Global", "—", "não existem")) +
    sec("map", "Municípios da região", '<div class="md-cells">' + chips + '</div>' + note("Cada quadrado é um município, na cor do dono. Toca para o ver.") + factions, false);
}

function footHTML(k, m) {
  if (P().s.owners.get(k) === P().s.player) return "";
  const a = m.a;
  return '<div class="md-foot"><button type="button" class="md-attack" data-act="attack"' + (a.can ? "" : " disabled") + '><span>' + ico("sword") + (a.can ? "ATACAR" : "ATAQUE INDISPONÍVEL") + '</span><small>' + (a.can ? "Enviar " + fmt(a.total) + " contra " + fmt(a.defence) : esc(a.reason.split(".")[0])) + '</small></button></div>';
}

function modalHTML(m) {
  if (!cur.confirm) return "";
  const {s, nm, MILITARY_UPGRADE_COST, MILITARY_CAP_INCREASE} = P(), k = cur.id, name = esc(nm(s.byId.get(k)));
  if (cur.confirm.type === "upgrade") {
    const e = m.e, ok = e.mil >= MILITARY_UPGRADE_COST && s.owners.get(k) === s.player;
    return '<div class="md-modal-card"><span class="md-kicker">CONFIRMAR MELHORIA</span><h3>' + name + '</h3>' + row("Soldados sacrificados", MILITARY_UPGRADE_COST) + row("Tropas depois", fmt(Math.max(0, e.mil - MILITARY_UPGRADE_COST))) + row("Limite", fmt(e.cap) + " → " + fmt(e.cap + MILITARY_CAP_INCREASE)) + note("Os soldados sacrificados desaparecem. O benefício é permanente para este município.", "warn") +
      '<div class="md-modal-actions"><button type="button" class="md-btn ghost" data-act="cancel">Cancelar</button><button type="button" class="md-btn" data-act="do-upgrade"' + (ok ? "" : " disabled") + '>Confirmar</button></div></div>';
  }
  const a = m.a, src = a.plan.sources.map(x => '<div class="md-src"><span>' + esc(nm(s.byId.get(x))) + '</span><b>' + fmt(s.military.get(x) || 0) + '</b></div>').join("");
  const exposedN = [...a.exposed.values()].filter(n => n > 0).length;
  return '<div class="md-modal-card"><span class="md-kicker">CONFIRMAR ATAQUE</span><h3>' + name + '</h3>' +
    row("1 · Tropas comprometidas", fmt(a.total), plural(a.plan.sources.length, "município de origem", "municípios de origem")) + '<div class="md-srcs">' + src + '</div>' +
    row("2 · Força de ataque disponível", fmt(a.available), "soma de todos os municípios com acesso") +
    row("3 · Defesa inimiga", fmt(a.defence), "valor exato, em tempo real") +
    row("4 · Resultado esperado", a.plan.sources.length ? "Vitória" : "Falha", a.plan.sources.length ? "Probabilidade 100%: o combate não tem aleatoriedade" : "O ataque não é permitido") +
    row("5 · Consequências", "Origens a 0", "todas as tropas comprometidas são gastas" + (exposedN ? "; " + plural(exposedN, "origem fica", "origens ficam") + " ao lado de territórios inimigos" : "")) +
    row("6 · Recompensa", "+1 município", "guarnição de " + fmt(a.survivors) + (a.overflow ? " (" + fmt(a.overflow) + " perdidos pelo limite)" : "") + (a.completes ? " · completa a região" : "")) +
    (a.can ? "" : '<div class="md-verdict no"><strong>Já não é possível</strong><span>' + esc(a.reason) + '</span></div>') +
    '<div class="md-modal-actions"><button type="button" class="md-btn ghost" data-act="cancel">Cancelar</button><button type="button" class="md-btn danger" data-act="do-attack"' + (a.can ? "" : " disabled") + '>Atacar agora</button></div></div>';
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
  if (cur.mine !== undefined && cur.mine !== mine) { cur.confirm = null; cur.open = new Set(); }
  cur.mine = mine;
  const m = {e: econ(k), rs: regionStats(k), district: DISTRICTS[(f.properties.DICO || "").slice(0, 2)] || "Portugal"};
  if (!mine) m.a = analyse(k);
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
  cur = {id, tab: cur ? cur.tab : "resumo", expanded: cur ? cur.expanded : !phone(), open: same ? cur.open : new Set(), confirm: null, mine: undefined};
  root.classList.remove("hidden");
  document.querySelector(".map-wrap").classList.add("dash-open");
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
  if (a === "attack") { cur.confirm = {type: "attack", at: Date.now()}; return render(); }
  if (a === "cancel") { cur.confirm = null; return render(); }
  if (a === "do-upgrade") {
    const k = cur.id; cur.confirm = null;
    if (s.owners.get(k) === s.player && P().upgradeMunicipality(k, false)) P().refresh(); else render();
    return;
  }
  if (a === "do-attack") {
    if (Date.now() - cur.confirm.at < 350) return; // ignore a double tap carried over from the ATTACK button
    const k = cur.id; cur.confirm = null;
    s.inspected = k; P().combinedAttack(k); render();
  }
}

function init() {
  root = document.createElement("section");
  root.id = "muniDash"; root.className = "mdash hidden"; root.setAttribute("aria-label", "Painel do município");
  document.querySelector(".map-wrap").appendChild(root);
  modal = document.createElement("div");
  modal.id = "muniDashModal"; modal.className = "md-modal hidden"; modal.innerHTML = "<div></div>";
  document.body.appendChild(modal);
  const handle = e => { const el = e.target.closest("[data-act]"); if (el && !el.disabled) act(el); };
  root.addEventListener("click", handle);
  modal.addEventListener("click", e => { if (e.target === modal) { cur.confirm = null; render(); } else handle(e); });
  // Keep taps on the panel from reaching the map underneath.
  for (const el of [root, modal]) for (const t of ["pointerdown", "touchstart", "wheel", "dblclick"]) el.addEventListener(t, e => e.stopPropagation(), {passive: true});
  document.addEventListener("pbr:inspect", e => show(e.detail.id));
  document.addEventListener("pbr:update", () => { if (cur) render(); });
  document.addEventListener("pbr:reset", hide);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && cur) { if (cur.confirm) { cur.confirm = null; render(); } else close(); } });
}
init();
})();
