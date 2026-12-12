/* Recursos geológicos: monopólios, mapa, painel e apoio à IA.
   Tudo é derivado de quem controla cada município (window.PBR.s.owners), por isso
   não há estado próprio para gravar: as campanhas guardadas continuam compatíveis. */
(() => {
"use strict";
const CONFIG = {
  regenBonus: 0.10,      // +10% de regeneração militar nos municípios da facção com monopólio
  stackBonuses: false,   // vários monopólios dão o mesmo bónus, sem acumular
  dataUrl: "./data/geological_resources.json"
};
const GROUPS = Object.freeze({
  granite: {name: "Granitos", color: "#c9ccd1"},
  limestone: {name: "Calcários", color: "#d9bf8c"},
  basalt: {name: "Basaltos", color: "#5a3a28"},
  sand: {name: "Areias", color: "#f6eaa0"},
  gabbro: {name: "Gabros", color: "#1d5b39"},
  schist: {name: "Xistos", color: "#85913c"},
  syenite: {name: "Sienitos", color: "#7e4fb5"}
});
const KEYS = Object.keys(GROUPS);
const P = () => window.PBR;
const $ = id => document.getElementById(id);
const esc = v => P().esc(v);

const records = new Map();
const members = new Map(KEYS.map(k => [k, []]));
let focus = null, held = null, panelOpen = false;
const expanded = new Set();

function setData(db) {
  records.clear();
  members.forEach(list => list.length = 0);
  for (const r of db.municipalities) {
    records.set(r.municipality_id, r);
    members.get(r.predominant_resource)?.push(r.municipality_id);
  }
}

/* ---------- regras ---------- */
const resourceOf = k => records.get(k)?.predominant_resource || null;
// Um grupo sem municípios nunca pode ser monopolizado.
function holder(group) {
  const list = members.get(group), owners = P().s.owners;
  if (!list?.length) return null;
  const first = owners.get(list[0]);
  for (let i = 1; i < list.length; i++) if (owners.get(list[i]) !== first) return null;
  return first ?? null;
}
const monopoliesOf = owner => P().s.running ? KEYS.filter(g => holder(g) === owner) : [];
function regenBonus(owner) {
  const count = monopoliesOf(owner).length;
  return CONFIG.regenBonus * (CONFIG.stackBonuses ? count : Math.min(1, count));
}
function ownedCount(group, owner) {
  let n = 0;
  for (const k of members.get(group)) if (P().s.owners.get(k) === owner) n++;
  return n;
}
function stats(group) {
  const {s} = P(), list = members.get(group), byOwner = new Map();
  for (const k of list) { const o = s.owners.get(k); byOwner.set(o, (byOwner.get(o) || 0) + 1); }
  const player = byOwner.get(s.player) || 0;
  const rivals = [...byOwner].filter(([o]) => o !== s.player).sort((a, b) => b[1] - a[1]);
  return {group, name: GROUPS[group].name, total: list.length, player, ai: list.length - player,
    percentage: list.length ? player / list.length * 100 : 0, holder: holder(group),
    leader: rivals[0] ? {owner: rivals[0][0], count: rivals[0][1]} : null,
    missing: list.filter(k => s.owners.get(k) !== s.player)};
}

/* ---------- IA ---------- */
// Pontos extra para um alvo: aproximar-se de um monopólio e travar o de um rival.
// Só altera a preferência entre ataques que as regras já permitem.
function aiScore(faction, to, config) {
  const group = resourceOf(to);
  if (!group) return 0;
  const total = members.get(group).length, mine = ownedCount(group, faction);
  let score = (config.geologyBonus || 0) * (mine + 1) / total;
  if (mine + 1 >= total) score += config.geologyBonus || 0;
  const current = holder(group);
  if (current && current !== faction) score += config.geologyDenial || 0;
  return score;
}
// Municípios que a IA reforça primeiro: os que sustentam (ou quase) um monopólio seu.
function isStrategic(k, owner) {
  const group = resourceOf(k);
  if (!group || P().s.owners.get(k) !== owner) return false;
  const total = members.get(group).length, mine = ownedCount(group, owner);
  return mine === total || (mine >= 2 && mine / total >= 0.5);
}

/* ---------- mapa ---------- */
function style(feature, selected) {
  const {s, id} = P(), k = id(feature), group = resourceOf(k), owner = s.owners.get(k);
  const out = {color: "#2b3747", weight: 0.7, opacity: 1, dashArray: null, fillColor: GROUPS[group]?.color || "#8290a2", fillOpacity: 0.9};
  if (focus) {
    if (group !== focus) return {...out, color: "#8fa0b5", weight: 0.4, fillOpacity: 0.1};
    if (owner === s.player) Object.assign(out, {color: "#ffffff", weight: 2.6, fillOpacity: 1});
    else Object.assign(out, {color: "#d7263d", weight: 1.8, dashArray: "4 3"});
  }
  // Municípios que contribuem para um monopólio ativo.
  if (group && holder(group) === owner) Object.assign(out, {color: "#ffb300", weight: 2.8, dashArray: null});
  if (selected) Object.assign(out, {color: "#0b1422", weight: 3, fillOpacity: 1});
  return out;
}
const ownerName = o => { const {s, nm} = P(), f = s.byId.get(o); return f ? nm(f) : "—"; };
function hoverText(k) {
  const {s, nm} = P(), group = resourceOf(k);
  return "<b>" + esc(nm(s.byId.get(k))) + "</b><br>" + esc(GROUPS[group]?.name || "Sem classificação") + " · " + esc(ownerName(s.owners.get(k)));
}
function focusGroup(group, fit) {
  focus = group;
  const {s, setMapMode} = P();
  if (s.mapMode !== "geology") setMapMode("geology"); else P().refreshMap();
  renderLegend();
  if (!fit || !group) return;
  // Enquadra o continente, se o grupo lá existir; as ilhas veem-se no seletor de região.
  const features = members.get(group).map(k => s.byId.get(k));
  const mainland = features.filter(f => !/^[34]/.test(P().id(f)));
  s.map.fitBounds(L.geoJSON(mainland.length ? mainland : features).getBounds(), {paddingTopLeft: [12, 110], paddingBottomRight: [12, 130], maxZoom: 9});
}
function showMunicipality(k) {
  const {s, mapClick} = P();
  closePanel();
  focusGroup(resourceOf(k), false);
  s.map.fitBounds(L.geoJSON(s.byId.get(k)).getBounds(), {padding: [90, 90], maxZoom: 10});
  mapClick(k);
}

const rendered = new Map();
function setMarkup(el, html) { if (rendered.get(el) !== html) { rendered.set(el, html); el.innerHTML = html; } }

function renderLegend() {
  const legend = $("geologyLegend");
  if (!legend) return;
  const {s} = P(), visible = s.running && s.mapMode === "geology";
  legend.classList.toggle("hidden", !visible);
  if (!visible) { closeInfo(); return; }
  const chips = KEYS.map(g => '<button type="button" class="geo-chip' + (focus === g ? " active" : "") + '" data-geo="focus" data-group="' + g + '" aria-pressed="' + (focus === g) + '"><i style="background:' + GROUPS[g].color + '"></i>' + GROUPS[g].name + ' <b>' + ownedCount(g, s.player) + "/" + members.get(g).length + '</b></button>').join("");
  setMarkup(legend, '<div class="geo-legend-head"><span>RECURSOS GEOLÓGICOS · dados estimados</span><button type="button" class="geo-primary" data-geo="panel">Monopólios</button></div><div class="geo-chips">' + chips + '</div>');
}

function renderInfo(k) {
  const box = $("geologyInfo");
  if (!box) return;
  const {s, nm, col} = P(), feature = s.byId.get(k), r = records.get(k);
  if (!feature || !r) return closeInfo();
  const owner = s.owners.get(k), group = r.predominant_resource, st = stats(group);
  const coverage = r.predominant_coverage === null ? "não medida" : r.predominant_coverage + "%";
  const secondary = r.secondary_resource ? GROUPS[r.secondary_resource].name + (r.secondary_coverage === null ? "" : " (" + r.secondary_coverage + "%)") : "—";
  box.dataset.id = k;
  box.classList.remove("hidden");
  setMarkup(box, '<div class="geo-info-head"><i style="background:' + GROUPS[group].color + '"></i><span><small>' + esc(GROUPS[group].name) + '</small><strong>' + esc(nm(feature)) + '</strong></span><button type="button" data-geo="close-info" aria-label="Fechar">×</button></div>' +
    '<dl><dt>Controlo político</dt><dd><i style="background:' + col(owner) + '"></i>' + (owner === s.player ? "Tu" : esc(ownerName(owner))) + '</dd>' +
    '<dt>Cobertura</dt><dd>' + coverage + '</dd><dt>Secundário</dt><dd>' + esc(secondary) + '</dd>' +
    '<dt>Fonte</dt><dd>' + (r.confidence === "estimated" ? "Estimativa, por confirmar (LNEG)" : "LNEG") + '</dd>' +
    '<dt>O teu progresso</dt><dd>' + st.player + "/" + st.total + (st.holder === owner ? " · contribui para um monopólio" : "") + '</dd></dl>' +
    '<button type="button" class="geo-primary" data-geo="open-standard">' + (owner === s.player ? "Gerir no mapa padrão" : "Atacar no mapa padrão") + '</button>');
}
function closeInfo() { const box = $("geologyInfo"); if (box) { box.classList.add("hidden"); delete box.dataset.id; } }

/* ---------- painel de monopólios ---------- */
function cardHTML(g) {
  const st = stats(g), {s} = P(), mine = st.holder === s.player, bonus = Math.round(CONFIG.regenBonus * 100);
  const status = !st.total ? "Sem municípios" : mine ? "MONOPÓLIO TEU" : st.holder ? "Monopólio de " + esc(ownerName(st.holder)) : "Disputado";
  const missing = st.missing.map(k => '<button type="button" data-geo="show" data-id="' + k + '"><span>' + esc(ownerName(k)) + '</span><small>' + esc(ownerName(s.owners.get(k))) + '</small></button>').join("");
  const open = expanded.has(g);
  return '<article class="geo-card' + (mine ? " mine" : st.holder ? " rival" : "") + '" data-group="' + g + '">' +
    '<header><i style="background:' + GROUPS[g].color + '"></i><h3>' + st.name + '</h3><span class="geo-status">' + status + '</span></header>' +
    '<div class="geo-bar"><i style="width:' + st.percentage.toFixed(1) + '%"></i></div>' +
    '<dl><div><dt>Total</dt><dd>' + st.total + '</dd></div><div><dt>Teus</dt><dd>' + st.player + '</dd></div><div><dt>IA</dt><dd>' + st.ai + '</dd></div><div><dt>Controlo</dt><dd>' + Math.floor(st.percentage) + '%</dd></div></dl>' +
    '<p>Bónus: ' + (mine ? "ativo · +" + bonus + "% de regeneração" : "inativo (+" + bonus + "% com o monopólio)") +
    (st.leader && !st.holder ? " · Rival mais forte: " + esc(ownerName(st.leader.owner)) + " (" + st.leader.count + ")" : "") + '</p>' +
    '<div class="geo-actions"><button type="button" class="geo-primary" data-geo="highlight" data-group="' + g + '">Ver no mapa</button>' +
    (st.missing.length ? '<button type="button" data-geo="missing" data-group="' + g + '" aria-expanded="' + open + '">Em falta: ' + st.missing.length + (open ? " ▴" : " ▾") + '</button>' : '') + '</div>' +
    (open && st.missing.length ? '<div class="geo-missing">' + missing + '</div>' : '') + '</article>';
}
function renderPanel() {
  const panel = $("geologyPanel");
  if (!panel) return;
  panel.classList.toggle("hidden", !panelOpen);
  if (!panelOpen) return;
  const {s} = P(), owned = monopoliesOf(s.player).length;
  setMarkup(panel.querySelector(".geo-panel-body"), '<p class="geo-note">' + (owned ? "Tens " + owned + (owned === 1 ? " monopólio." : " monopólios.") : "Ainda não tens monopólios.") +
    " O bónus não acumula. A classificação das rochas é uma estimativa, ainda por confirmar com o LNEG.</p>" + KEYS.map(cardHTML).join(""));
}
function openPanel() { if (!P().s.running || !records.size) return; panelOpen = true; rendered.delete($("geologyPanel").querySelector(".geo-panel-body")); renderPanel(); }
function closePanel() { panelOpen = false; renderPanel(); }

/* ---------- notificações ---------- */
function notify(message, kind) {
  const stack = $("geologyNotices"), el = document.createElement("div");
  el.className = "geo-notice " + kind;
  el.textContent = message;
  stack.appendChild(el);
  while (stack.children.length > 3) stack.firstChild.remove();
  setTimeout(() => el.remove(), 5000);
}
function checkMonopolies() {
  const {s} = P();
  if (!s.running || !records.size) return;
  const now = new Map(KEYS.map(g => [g, holder(g)])), bonus = Math.round(CONFIG.regenBonus * 100);
  for (const g of KEYS) {
    const before = held ? held.get(g) : null, after = now.get(g), name = GROUPS[g].name;
    if (before === after) continue;
    if (before === s.player) notify("Perdeste o monopólio de " + name + ".", "lost");
    else if (before && held) notify(ownerName(before) + " perdeu o monopólio de " + name + ".", "info");
    if (after === s.player) notify("Monopólio de " + name + "! +" + bonus + "% de regeneração militar.", "gained");
    else if (after && held) notify(ownerName(after) + " obteve o monopólio de " + name + ".", "rival");
  }
  held = now;
}

function handle(event) {
  const el = event.target.closest("[data-geo]");
  if (!el) return;
  const action = el.dataset.geo, group = el.dataset.group;
  if (action === "panel") openPanel();
  else if (action === "close-panel") closePanel();
  else if (action === "focus") focusGroup(focus === group ? null : group, focus !== group);
  else if (action === "highlight") { closePanel(); P().closeCommandPanel(); focusGroup(group, true); }
  else if (action === "missing") { expanded.has(group) ? expanded.delete(group) : expanded.add(group); renderPanel(); }
  else if (action === "show") { P().closeCommandPanel(); showMunicipality(el.dataset.id); }
  else if (action === "close-info") { closeInfo(); P().s.inspected = null; P().refresh(); }
  else if (action === "open-standard") { const k = $("geologyInfo").dataset.id; P().setMapMode("standard"); P().mapClick(k); }
}

function buildUI() {
  const wrap = document.querySelector(".map-wrap");
  for (const [elementId, className] of [["geologyLegend", "geo-legend hidden"], ["geologyInfo", "geo-info hidden"]]) {
    const el = document.createElement("aside");
    el.id = elementId; el.className = className;
    wrap.appendChild(el);
    el.addEventListener("click", handle);
    for (const type of ["pointerdown", "touchstart", "wheel", "dblclick"]) el.addEventListener(type, e => e.stopPropagation(), {passive: true});
  }
  const panel = document.createElement("div");
  panel.id = "geologyPanel"; panel.className = "geo-panel hidden";
  panel.innerHTML = '<section role="dialog" aria-modal="true" aria-labelledby="geoPanelTitle"><header><h2 id="geoPanelTitle">Monopólios geológicos</h2><button type="button" data-geo="close-panel" aria-label="Fechar">×</button></header><div class="geo-panel-body"></div></section>';
  panel.addEventListener("click", e => e.target === panel ? closePanel() : handle(e));
  document.body.appendChild(panel);
  const notices = document.createElement("div");
  notices.id = "geologyNotices"; notices.className = "geo-notices"; notices.setAttribute("role", "status");
  ($("noticeDock") || document.body).appendChild(notices);
  const controls = $("gameControls");
  const open = document.createElement("button");
  open.type = "button"; open.id = "geologyOpenBtn"; open.className = "secondary-btn geo-open-btn"; open.textContent = "⛰ Monopólios geológicos";
  open.addEventListener("click", openPanel);
  controls.insertBefore(open, controls.querySelector(".ranking-card"));

  document.addEventListener("pbr:update", () => { checkMonopolies(); renderLegend(); renderPanel(); const k = $("geologyInfo").dataset.id; if (k) renderInfo(k); });
  document.addEventListener("pbr:inspect", e => { if (P().s.mapMode === "geology") renderInfo(e.detail.id); });
  document.addEventListener("pbr:map-mode", e => { if (e.detail.mode !== "geology") { focus = null; closeInfo(); } renderLegend(); });
  document.addEventListener("pbr:reset", () => { held = null; focus = null; expanded.clear(); closePanel(); closeInfo(); renderLegend(); $("geologyNotices").textContent = ""; });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && panelOpen) closePanel(); });
}

async function load() {
  try {
    const response = await fetch(CONFIG.dataUrl);
    if (!response.ok) throw Error("HTTP " + response.status);
    setData(await response.json());
    if (P().s.running) P().refresh();
  } catch (error) {
    console.error("Geological resources could not be loaded", error);
  }
}

if (window.PBR) {
  buildUI();
  window.PBR.geology = {CONFIG, GROUPS, records, members, resourceOf, holder, monopoliesOf, regenBonus, stats, aiScore, isStrategic,
    style, hoverText, focusGroup, openPanel, closePanel, ready: load()};
}
})();
