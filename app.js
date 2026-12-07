// ============================================================
// LOGIKA APLIKACJI
// ============================================================
const orgById = Object.fromEntries(ORGS.map(o => [o.id, o]));
const nodeById = Object.fromEntries([
  ...ORGS.map(o => [o.id, { id: o.id, name: o.name, kind: "org", color: o.color, desc: o.desc }]),
  ...FIGHTERS.map(f => [f.id, { id: f.id, name: f.name, kind: "fighter", org: f.org, color: orgById[f.org]?.color || "#94a3b8", desc: f.note }]),
]);

// ---------- Zakładki ----------
document.querySelectorAll(".tab").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tabpage").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
    if (btn.dataset.tab === "mapa") setTimeout(() => map.invalidateSize(), 50);
    if (btn.dataset.tab === "siec") { drawGraph(); }
  });
});

// ---------- Mapa ----------
const map = L.map("map").setView([52.0, 19.5], 6);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 18, attribution: "© OpenStreetMap contributors",
}).addTo(map);

const orgFiltersDiv = document.getElementById("org-filters");
const orgEnabled = {};
ORGS.forEach(o => {
  orgEnabled[o.id] = true;
  const label = document.createElement("label");
  label.className = "filter";
  label.innerHTML = `<input type="checkbox" checked data-org="${o.id}"> <span class="dot" style="background:${o.color}"></span> ${o.name}`;
  orgFiltersDiv.appendChild(label);
});

function eventIcon(orgId) {
  const color = orgById[orgId]?.color || "#94a3b8";
  return L.divIcon({
    className: "ev-marker",
    html: `<div style="background:${color};width:16px;height:16px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 6px rgba(0,0,0,.6)"></div>`,
    iconSize: [22, 22], iconAnchor: [11, 11],
  });
}

const markers = [];
function renderMap() {
  markers.forEach(m => map.removeLayer(m));
  markers.length = 0;
  EVENTS.forEach(ev => {
    if (!orgEnabled[ev.org] || !ev.coords) return;
    const m = L.marker(ev.coords, { icon: eventIcon(ev.org) }).addTo(map);
    m.bindPopup(`<b>${ev.name}</b><br><span style="color:${orgById[ev.org].color}">●</span> ${orgById[ev.org].name}<br>${ev.date} — ${ev.city}<br><i>${ev.note}</i>`);
    m.on("click", () => showEventDetails(ev));
    markers.push(m);
  });
}
orgFiltersDiv.addEventListener("change", e => {
  if (e.target.dataset.org) { orgEnabled[e.target.dataset.org] = e.target.checked; renderMap(); }
});

function showEventDetails(ev) {
  document.getElementById("map-details").innerHTML = `
    <div class="ev">
      <h3>${ev.name} <span class="badge" style="background:${orgById[ev.org].color}">${orgById[ev.org].name}</span></h3>
      <div class="meta">📅 ${ev.date} &nbsp; 📍 ${ev.city}</div>
      <p>${ev.note}</p>
    </div>`;
}
renderMap();

// ---------- Sieć relacji ----------
const svg = document.getElementById("graph");
let nodes = [], edges = [], simNodes = [];

function activeTypes() {
  return {
    konflikt: document.getElementById("f-konflikt").checked,
    zgoda: document.getElementById("f-zgoda").checked,
    walka: document.getElementById("f-walka").checked,
  };
}
["f-konflikt", "f-zgoda", "f-walka"].forEach(id =>
  document.getElementById(id).addEventListener("change", () => { drawGraph(); renderRelList(); }));

function drawGraph() {
  const t = activeTypes();
  edges = RELATIONS.filter(r => t[r.type]);
  const used = new Set();
  edges.forEach(e => { used.add(e.a); used.add(e.b); });
  nodes = [...ORGS, ...FIGHTERS].filter(n => used.has(n.id)).map(n => nodeById[n.id]);

  const W = svg.clientWidth || 800, H = svg.clientHeight || 500;
  simNodes = nodes.map((n, i) => ({
    ...n,
    x: W / 2 + Math.cos(i * 2.4) * 180,
    y: H / 2 + Math.sin(i * 2.4) * 140,
    vx: 0, vy: 0,
  }));
  // prosta symulacja sił
  for (let iter = 0; iter < 350; iter++) {
    simNodes.forEach(a => {
      simNodes.forEach(b => {
        if (a === b) return;
        const dx = a.x - b.x, dy = a.y - b.y;
        const d2 = dx * dx + dy * dy + 0.01;
        const f = 4200 / d2;
        a.vx += dx * f; a.vy += dy * f;
      });
    });
    edges.forEach(e => {
      const a = simNodes.find(n => n.id === e.a), b = simNodes.find(n => n.id === e.b);
      if (!a || !b) return;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const f = (d - 130) * 0.02;
      a.vx += dx / d * f; a.vy += dy / d * f;
      b.vx -= dx / d * f; b.vy -= dy / d * f;
    });
    simNodes.forEach(n => {
      n.vx += (W / 2 - n.x) * 0.01; n.vy += (H / 2 - n.y) * 0.01;
      n.x += n.vx * 0.08; n.y += n.vy * 0.08;
      n.x = Math.max(50, Math.min(W - 50, n.x));
      n.y = Math.max(30, Math.min(H - 30, n.y));
    });
  }
  renderSvg(W, H);
}

function renderSvg(W, H) {
  const nodeMap = Object.fromEntries(simNodes.map(n => [n.id, n]));
  let html = "";
  edges.forEach(e => {
    const a = nodeMap[e.a], b = nodeMap[e.b];
    if (!a || !b) return;
    const dash = e.type === "zgoda" ? 'stroke-dasharray="8 6"' : e.type === "walka" ? 'stroke-dasharray="2 6" stroke-width="5"' : 'stroke-width="3.5"';
    html += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${REL_COLORS[e.type]}" ${dash} opacity="0.9" pointer-events="none"/>`;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    html += `<text x="${mx}" y="${my - 6}" fill="${REL_COLORS[e.type]}" font-size="13" text-anchor="middle" pointer-events="none">${e.type === "walka" ? "⚔" : e.type === "zgoda" ? "🤝" : "💢"}</text>`;
  });
  simNodes.forEach(n => {
    const label = n.name.length > 22 ? n.name.slice(0, 21) + "…" : n.name;
    html += `<g class="gnode" data-id="${n.id}" style="cursor:pointer">
      <circle cx="${n.x}" cy="${n.y}" r="${n.kind === "org" ? 22 : 15}" fill="${n.color}" stroke="#fff" stroke-width="2"/>
      <text x="${n.x}" y="${n.y + (n.kind === "org" ? 38 : 30)}" fill="#e7eaf0" font-size="12" text-anchor="middle">${label}</text>
    </g>`;
  });
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = html;
  svg.querySelectorAll(".gnode").forEach(g => {
    g.addEventListener("click", () => highlightNode(g.dataset.id));
  });
}

let currentSel = null;
function highlightNode(id) {
  currentSel = id;
  const n = nodeById[id];
  const rels = RELATIONS.filter(r => r.a === id || r.b === id);
  document.getElementById("rel-list").innerHTML =
    `<h3 style="margin-bottom:6px">${n.name}</h3><p class="muted" style="margin-bottom:8px">${n.desc || ""}</p>` +
    (rels.map(relItemHtml).join("") || "<p class='muted'>Brak relacji.</p>");
}

function relItemHtml(r) {
  const otherId = r.a === currentSel ? r.b : r.a;
  return `<div class="rel-item" style="border-color:${REL_COLORS[r.type]}" onclick="highlightNode('${otherId}')">
    <span class="rel-type" style="color:${REL_COLORS[r.type]}">${REL_LABELS[r.type]}</span>
    <span class="rel-date"> · ${r.date}</span><br>${r.label}
    <div class="muted" style="font-size:0.76rem">Źródło: ${r.source}</div>
  </div>`;
}
function renderRelList() {
  const t = activeTypes();
  const list = RELATIONS.filter(r => t[r.type]);
  document.getElementById("rel-list").innerHTML = list.map(r => {
    const a = nodeById[r.a], b = nodeById[r.b];
    return `<div class="rel-item" style="border-color:${REL_COLORS[r.type]}">
      <span class="rel-type" style="color:${REL_COLORS[r.type]}">${REL_LABELS[r.type]}</span>
      <span class="rel-date"> · ${r.date}</span><br>
      <b>${a.name}</b> ↔ <b>${b.name}</b><br>${r.label}
      <div class="muted" style="font-size:0.76rem">Źródło: ${r.source}</div>
    </div>`;
  }).join("");
}
renderRelList();

// ---------- Lista wydarzeń ----------
function renderEvents() {
  const el = document.getElementById("event-list");
  el.innerHTML = [...EVENTS].sort((a, b) => b.date.localeCompare(a.date)).map(ev => `
    <div class="ev">
      <h3>${ev.name} <span class="badge" style="background:${orgById[ev.org].color}">${orgById[ev.org].name}</span></h3>
      <div class="meta">📅 ${ev.date} &nbsp; 📍 ${ev.city}</div>
      <p>${ev.note}</p>
    </div>`).join("");
}
renderEvents();

// ---------- Legenda federacji ----------
document.getElementById("legend-orgs").innerHTML = ORGS.map(o =>
  `<li><span class="dot" style="background:${o.color}"></span> <b>${o.name}</b> — ${o.city}. ${o.desc}</li>`).join("");
