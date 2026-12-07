// ============================================================
// FREAK RELATIONS — interaktywny graf relacji zawodników
// ============================================================
const fighterById = Object.fromEntries(FIGHTERS.map(f => [f.id, f]));
const orgOf = (id) => ORGS[fighterById[id].org] || ORGS.inny;

// krawędzie
const EDGES = [];
BEEFS.forEach(b => EDGES.push({ type: "beef", resolved: b.status !== "aktywny", ...b }));
FIGHTS.forEach(f => EDGES.push({ type: "fight", ...f }));
TRUCES.forEach(t => EDGES.push({ type: "truce", ...t }));
UPCOMING.forEach(u => EDGES.push({ type: "upcoming", ...u }));

// ---------- statystyki ----------
(function stats() {
  const active = BEEFS.filter(b => b.status === "aktywny").length;
  document.getElementById("stats").innerHTML = `
    <div class="stat c4"><b>${FIGHTERS.length}</b><span>zawodników</span></div>
    <div class="stat c1"><b>${active}</b><span>aktywnych wojen</span></div>
    <div class="stat c2"><b>${FIGHTS.length}</b><span>walk z wynikiem</span></div>
    <div class="stat c3"><b>${TRUCES.length}</b><span>pojednania</span></div>
    <div class="stat"><b>${UPCOMING.length}</b><span>zapowiedziane</span></div>`;
})();

// ---------- bilans ----------
function recordOf(id) {
  let w = 0, l = 0;
  FIGHTS.forEach(f => {
    if (f.a !== id && f.b !== id) return;
    if (f.winner === id) w++; else l++;
  });
  const beefs = BEEFS.filter(b => (b.a === id || b.b === id) && b.status === "aktywny").length;
  return { w, l, beefs };
}

// ============================================================
// SYMULACJA SIŁOWA
// ============================================================
const svg = document.getElementById("graph");
const NS = "http://www.w3.org/2000/svg";
let sim = { nodes: [], edges: [] };
let selected = null;
let hovered = null;
let view = { k: 1, x: 0, y: 0 };

const LINK_LEN = { beef: 235, fight: 155, truce: 175, upcoming: 205 };

function activeTypes() {
  return {
    beef: document.getElementById("f-beef").checked,
    fight: document.getElementById("f-fight").checked,
    truce: document.getElementById("f-truce").checked,
    upcoming: document.getElementById("f-upcoming").checked,
  };
}

function computeSim() {
  const t = activeTypes();
  const edges = EDGES.filter(e => t[e.type]);
  const used = new Set();
  edges.forEach(e => { used.add(e.a); used.add(e.b); });
  const deg = {};
  edges.forEach(e => { deg[e.a] = (deg[e.a] || 0) + 1; deg[e.b] = (deg[e.b] || 0) + 1; });

  const W = svg.clientWidth || 900, H = svg.clientHeight || 600;
  // zachowaj pozycje węzłów, które już istnieją (stabilność przy filtrach)
  const prev = Object.fromEntries(sim.nodes.map(n => [n.id, n]));
  const nodes = FIGHTERS.filter(f => used.has(f.id)).map((f, i) => {
    const p = prev[f.id];
    const ang = i * 2.39996;
    return {
      id: f.id,
      x: p && !p.fixedByDrag ? p.x : W / 2 + Math.cos(ang) * (130 + (deg[f.id] || 1) * 25),
      y: p && !p.fixedByDrag ? p.y : H / 2 + Math.sin(ang) * (110 + (deg[f.id] || 1) * 20),
      vx: 0, vy: 0,
      r: 15 + Math.min(15, (deg[f.id] || 1) * 2.4),
      fixedByDrag: p ? p.fixedByDrag : false,
    };
  });
  const idx = Object.fromEntries(nodes.map((n, i) => [n.id, i]));

  for (let it = 0; it < 420; it++) {
    const alpha = 1 - it / 420;
    // odpychanie
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        let dx = a.x - b.x, dy = a.y - b.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 4) { dx = (Math.random() - .5) * 2; dy = (Math.random() - .5) * 2; d2 = 4; }
        const d = Math.sqrt(d2);
        const minD = (a.r + b.r + 28);
        let f = 30000 / d2;
        if (d < minD) f += (minD - d) * 1.2; // kolizje
        f *= alpha;
        a.vx += dx / d * f; a.vy += dy / d * f;
        b.vx -= dx / d * f; b.vy -= dy / d * f;
      }
    }
    // sprężyny
    edges.forEach(e => {
      const a = nodes[idx[e.a]], b = nodes[idx[e.b]];
      if (!a || !b) return;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const f = (d - LINK_LEN[e.type]) * 0.055 * alpha;
      a.vx += dx / d * f; a.vy += dy / d * f;
      b.vx -= dx / d * f; b.vy -= dy / d * f;
    });
    // grawitacja + integracja
    nodes.forEach(n => {
      if (n.fixedByDrag) return;
      n.vx += (W / 2 - n.x) * 0.013; n.vy += (H / 2 - n.y) * 0.013;
      n.x += n.vx * 0.32; n.y += n.vy * 0.32;
      n.vx *= 0.55; n.vy *= 0.55;
      n.x = Math.max(42, Math.min(W - 42, n.x));
      n.y = Math.max(38, Math.min(H - 38, n.y));
    });
  }
  sim = { nodes, edges, idx };
}

// ============================================================
// RENDER
// ============================================================
function mk(tag, attrs, text) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
  if (text != null) el.textContent = text;
  return el;
}

function shortMethod(e) {
  const m = e.method || "";
  const map = {
    "nokaut": "KO", "techniczny nokaut": "TKO", "TKO": "TKO",
    "poddanie": "SUB", "jednogłośna decyzja": "PT", "niejednogłośna decyzja": "PT*",
    "decyzja (punkty)": "PT", "dyskwalifikacja": "DQ",
    "zwycięstwo": "W", "zwycięstwo duetu z ojcem": "2v2 W",
  };
  for (const [k, v] of Object.entries(map)) if (m.startsWith(k)) return v;
  return m.slice(0, 10);
}

function relLabel(e) {
  if (e.type === "beef") return `💢 konflikt (${e.status}) · od ${e.since}`;
  if (e.type === "fight") return `⚔ ${e.event} · ${e.date}${e.formula ? " · " + e.formula : ""}`;
  if (e.type === "truce") return `🤝 zgoda · ${e.date}`;
  return `⏳ ${e.event} · ${e.date} · ${e.formula}`;
}

function render() {
  svg.innerHTML = "";
  const defs = mk("defs");
  defs.innerHTML = `<marker id="arr" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto">
    <path d="M 0 1 L 10 5 L 0 9 z" fill="#facc15"/></marker>`;
  svg.appendChild(defs);
  const root = mk("g", { id: "root" });
  svg.appendChild(root);

  const t = activeTypes();
  const nodeMap = Object.fromEntries(sim.nodes.map(n => [n.id, n]));
  // węzły podłączone do zaznaczonego / hover
  const focus = hovered || selected;
  const focusSet = new Set();
  if (focus) {
    focusSet.add(focus);
    sim.edges.forEach(e => { if (e.a === focus) focusSet.add(e.b); if (e.b === focus) focusSet.add(e.a); });
  }

  sim.edges.forEach(e => {
    if (!t[e.type]) return;
    const a = nodeMap[e.a], b = nodeMap[e.b];
    if (!a || !b) return;
    const faded = focus && !(e.a === focus || e.b === focus);
    const g = mk("g");
    let line;
    if (e.type === "fight") {
      const winner = e.winner === e.a ? a : e.winner === e.b ? b : null;
      const loser = e.winner === e.a ? b : e.winner === e.b ? a : null;
      const p1 = winner || a, p2 = loser || b;
      line = mk("line", { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
        class: `edge fight${faded ? " faded" : ""}` });
      if (winner && loser) line.setAttribute("marker-end", "url(#arr)");
      if (winner) {
        const t2 = 0.22;
        const px = p1.x + (p2.x - p1.x) * t2, py = p1.y + (p2.y - p1.y) * t2;
        g.appendChild(mk("text", { x: px, y: py - 13, class: "wlabel" }, "🏆 " + fighterById[e.winner].nick));
      }
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      g.appendChild(mk("text", { x: mx, y: my + 4, class: "elabel" }, shortMethod(e)));
    } else {
      line = mk("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y,
        class: `edge ${e.type}${e.type === "beef" && e.resolved ? " resolved" : ""}${faded ? " faded" : ""}` });
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const icon = e.type === "beef" ? (e.resolved ? "✅" : "🔥") : e.type === "truce" ? "🤝" : "⏳";
      g.appendChild(mk("text", { x: mx, y: my + 4, class: "elabel" }, icon));
    }
    const tt = mk("title");
    tt.textContent = relLabel(e) + " — " + (e.type === "fight"
      ? `${fighterById[e.a].nick} vs ${fighterById[e.b].nick}: ${e.label} [🏆 ${fighterById[e.winner].nick} — ${e.method}]`
      : e.label);
    line.appendChild(tt);
    g.appendChild(line);
    root.appendChild(g);
  });

  sim.nodes.forEach(n => {
    const f = fighterById[n.id];
    const faded = focus && !focusSet.has(n.id);
    const g = mk("g", { class: `gnode${selected === n.id ? " selected" : ""}${faded ? " faded" : ""}`, "data-id": n.id });
    g.appendChild(mk("circle", { cx: n.x, cy: n.y, r: n.r, fill: orgOf(n.id).color }));
    const initials = f.nick.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
    g.appendChild(mk("text", { x: n.x, y: n.y + 4.5, "font-size": "12", "font-weight": "700",
      fill: "#fff", "text-anchor": "middle", "pointer-events": "none" }, initials));
    g.appendChild(mk("text", { x: n.x, y: n.y + n.r + 15, class: "nlabel" }, f.nick));
    const tt = mk("title");
    tt.textContent = `${f.nick} (${f.name}) — ${orgOf(n.id).name}`;
    g.appendChild(tt);
    root.appendChild(g);
  });
  applyView(root);
}

// ---------- pan / zoom / drag ----------
function applyView(root) { root.setAttribute("transform", `translate(${view.x},${view.y}) scale(${view.k})`); }
function clientToSvg(cx, cy) {
  const rect = svg.getBoundingClientRect();
  return { x: (cx - rect.left - view.x) / view.k, y: (cy - rect.top - view.y) / view.k };
}
svg.addEventListener("wheel", (ev) => {
  ev.preventDefault();
  const rect = svg.getBoundingClientRect();
  const cx = ev.clientX - rect.left, cy = ev.clientY - rect.top;
  const k2 = Math.max(0.35, Math.min(3.2, view.k * (ev.deltaY < 0 ? 1.12 : 0.9)));
  view.x = cx - (cx - view.x) * (k2 / view.k);
  view.y = cy - (cy - view.y) * (k2 / view.k);
  view.k = k2;
  applyView(document.getElementById("root"));
}, { passive: false });
svg.addEventListener("dblclick", resetView);
function resetView() { view = { k: 1, x: 0, y: 0 }; applyView(document.getElementById("root")); }
document.getElementById("btn-reset").addEventListener("click", resetView);

let drag = null;
svg.addEventListener("mousedown", (ev) => {
  const gn = ev.target.closest(".gnode");
  if (gn) {
    const n = sim.nodes.find(n => n.id === gn.dataset.id);
    drag = { type: "node", node: n, moved: false, sx: ev.clientX, sy: ev.clientY };
  } else {
    drag = { type: "pan", sx: ev.clientX, sy: ev.clientY, ox: view.x, oy: view.y };
    svg.classList.add("dragging");
  }
});
window.addEventListener("mousemove", (ev) => {
  if (!drag) return;
  if (drag.type === "pan") {
    view.x = drag.ox + (ev.clientX - drag.sx);
    view.y = drag.oy + (ev.clientY - drag.sy);
    applyView(document.getElementById("root"));
  } else {
    if (Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) > 3) drag.moved = true;
    const p = clientToSvg(ev.clientX, ev.clientY);
    drag.node.x = p.x; drag.node.y = p.y; drag.node.fixedByDrag = true;
    render();
  }
});
window.addEventListener("mouseup", () => { if (drag && drag.type === "pan") svg.classList.remove("dragging"); drag = null; });
svg.addEventListener("click", (ev) => {
  const gn = ev.target.closest(".gnode");
  if (gn && !(drag && drag.moved)) selectFighter(gn.dataset.id);
});
svg.addEventListener("mouseover", (ev) => {
  const gn = ev.target.closest(".gnode");
  const id = gn ? gn.dataset.id : null;
  if (id !== hovered) { hovered = id; if (!drag) render(); }
});
svg.addEventListener("mouseleave", () => { if (hovered !== null) { hovered = null; render(); } });

// ============================================================
// PANEL ZAWODNIKA / TOPKI
// ============================================================
function relDesc(e, id) {
  if (e.type === "fight") {
    const wn = fighterById[e.winner].nick;
    return `${e.label}<br><span class="r-win">🏆 ${wn} — ${e.method}${e.round ? " (" + e.round + ")" : ""}</span>`;
  }
  return e.label;
}
function relCard(e, id) {
  const other = fighterById[e.a === id ? e.b : e.a];
  const icon = e.type === "fight" ? "⚔" : e.type === "truce" ? "🤝" : e.type === "upcoming" ? "⏳"
    : (e.resolved ? "✅" : "🔥");
  return `<div class="rel ${e.type}" onclick="selectFighter('${other.id}')">
    <b>${icon} ${other.nick}</b>
    <div class="r-meta">${relLabel(e)}</div>
    <div>${relDesc(e, id)}</div>
  </div>`;
}

function selectFighter(id) {
  selected = id;
  render();
  const f = fighterById[id];
  const org = orgOf(id);
  const rec = recordOf(id);
  const rels = EDGES.filter(e => e.a === id || e.b === id);
  const parts = {
    beef: rels.filter(e => e.type === "beef"),
    fight: rels.filter(e => e.type === "fight"),
    truce: rels.filter(e => e.type === "truce"),
    upcoming: rels.filter(e => e.type === "upcoming"),
  };
  const initials = f.nick.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
  document.getElementById("panel").innerHTML = `
    <div class="p-head">
      <div class="avatar" style="background:${org.color}">${initials}</div>
      <div>
        <div class="p-nick">${f.nick}</div>
        <div class="p-name">${f.name}</div>
        <span class="p-org" style="background:${org.color}">${org.name}</span>
      </div>
    </div>
    <div class="record">
      <div class="rec w"><b>${rec.w}</b><span>zwycięstwa</span></div>
      <div class="rec l"><b>${rec.l}</b><span>porażki</span></div>
      <div class="rec k"><b>${rec.beefs}</b><span>aktywne wojny</span></div>
    </div>
    <p class="desc">${f.desc}</p>
    ${parts.beef.length ? `<div class="rel-group-title">💢 Konflikty</div>` + parts.beef.map(e => relCard(e, id)).join("") : ""}
    ${parts.fight.length ? `<div class="rel-group-title">⚔ Walki — z wynikami</div>` + parts.fight.map(e => relCard(e, id)).join("") : ""}
    ${parts.truce.length ? `<div class="rel-group-title">🤝 Zgody / pojednania</div>` + parts.truce.map(e => relCard(e, id)).join("") : ""}
    ${parts.upcoming.length ? `<div class="rel-group-title">⏳ Zapowiedziane walki</div>` + parts.upcoming.map(e => relCard(e, id)).join("") : ""}
    ${f.future ? `<div class="rel-group-title">🔮 Co można się spodziewać</div>
      <div class="future-box">${f.future}</div>` : ""}
  `;
}
window.selectFighter = selectFighter;

function defaultPanel() {
  selected = null;
  render();
  // TOPKI
  const byBeefs = FIGHTERS.map(f => ({ id: f.id, n: recordOf(f.id).beefs }))
    .filter(x => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 6);
  const byWins = FIGHTERS.map(f => ({ id: f.id, w: recordOf(f.id).w }))
    .filter(x => x.w > 0).sort((a, b) => b.w - a.w).slice(0, 6);
  const row = (x, val, label) => `<div class="top-item" onclick="selectFighter('${x.id}')">
      <b>${fighterById[x.id].nick}</b><span>${val} ${label}</span></div>`;
  document.getElementById("panel").innerHTML = `
    <div class="panel-empty">Kliknij <b>węzeł</b> na mapie relacji, aby zobaczyć profil zawodnika:
    bilans, konflikty, wyniki walk i prognozy. Najedź na węzeł, aby podświetlić jego powiązania.</div>
    <h2>🔥 Największe wojny (aktywne beefy)</h2>
    <div class="top-list">${byBeefs.map(x => row(x, x.n, "🔥")).join("") || "<p class='panel-empty'>—</p>"}</div>
    <h2>🏆 Najwięcej zwycięstw (w bazie)</h2>
    <div class="top-list">${byWins.map(x => row(x, x.w, "✅")).join("")}</div>
    <h2>⏳ Nadchodzące</h2>
    ${UPCOMING.map(u => `<div class="rel upcoming" onclick="selectFighter('${u.a}')">
      <b>${fighterById[u.a].nick} vs ${fighterById[u.b].nick}</b>
      <div class="r-meta">${u.event} · ${u.date} · ${u.formula}</div>
      <div>${u.label}</div></div>`).join("")}
  `;
}
window.addEventListener("load", defaultPanel);

// ---------- filtry ----------
["f-beef", "f-fight", "f-truce", "f-upcoming"].forEach(id =>
  document.getElementById(id).addEventListener("change", () => { computeSim(); render(); }));

// ---------- wyszukiwarka ----------
(function search() {
  const dl = document.getElementById("fighters-list");
  dl.innerHTML = FIGHTERS.map(f => `<option value="${f.nick}">`).join("");
  document.getElementById("search").addEventListener("change", (ev) => {
    const q = ev.target.value.trim().toLowerCase();
    const f = FIGHTERS.find(f => f.nick.toLowerCase() === q || f.name.toLowerCase() === q);
    if (f) selectFighter(f.id);
  });
})();

// ---------- losowa wojna ----------
document.getElementById("btn-random").addEventListener("click", () => {
  const active = BEEFS.filter(b => b.status === "aktywny");
  if (!active.length) return;
  const b = active[Math.floor(Math.random() * active.length)];
  selectFighter(b.a);
});

// ---------- prognozy ----------
(function radar() {
  document.getElementById("forecasts").innerHTML = FORECASTS.map(fc =>
    `<div class="fcard"><h3>${fc.title}</h3><p>${fc.text}</p></div>`).join("")
    + `<div class="up-banner"><b>⏳ Zakontraktowane:</b> ${
      UPCOMING.map(u => `${fighterById[u.a].nick} vs ${fighterById[u.b].nick} — ${u.event} (${u.date}), ${u.formula}`).join(" · ")}`;
})();

// ---------- start ----------
computeSim();
render();
window.addEventListener("resize", () => { computeSim(); render(); });
