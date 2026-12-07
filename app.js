// ============================================================
// MAPA RELACJI — logika (graf siłowy + panele)
// ============================================================
const fighterById = Object.fromEntries(FIGHTERS.map(f => [f.id, f]));
const orgOf = (id) => ORGS[fighterById[id].org] || { name: "—", color: "#94a3b8" };

// Krawędzie: beef (aktywny / rozwiązany), walka (ze zwycięzcą), zgoda, zapowiedziana
const EDGES = [];
BEEFS.forEach(b => EDGES.push({
  type: "beef", resolved: b.status !== "aktywny", a: b.a, b: b.b, icon: b.icon,
  title: b.label, status: b.status, since: b.since,
}));
FIGHTS.forEach(f => EDGES.push({
  type: "fight", a: f.a, b: f.b, winner: f.winner, method: f.method, round: f.round,
  event: f.event, date: f.date, formula: f.formula, title: f.label,
}));
TRUCES.forEach(t => EDGES.push({ type: "truce", a: t.a, b: t.b, date: t.date, icon: t.icon, title: t.label }));
UPCOMING.forEach(u => EDGES.push({ type: "upcoming", a: u.a, b: u.b, event: u.event, date: u.date, formula: u.formula, title: u.label }));

// ---------- Statystyki ----------
(function stats() {
  const beefsActive = BEEFS.filter(b => b.status === "aktywny").length;
  document.getElementById("stats").innerHTML = `
    <div class="stat s-f"><b>${FIGHTERS.length}</b><span>zawodników</span></div>
    <div class="stat s-beef"><b>${beefsActive}</b><span>aktywnych konfliktów</span></div>
    <div class="stat s-fight"><b>${FIGHTS.length}</b><span>walk z wynikami</span></div>
    <div class="stat s-truce"><b>${TRUCES.length}</b><span>pojednania</span></div>
    <div class="stat"><b>${UPCOMING.length}</b><span>zapowiedziane</span></div>`;
})();

// ---------- Zakładki ----------
document.querySelectorAll(".tab").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tabpage").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
  });
});
function openTab(name) { document.querySelector(`.tab[data-tab="${name}"]`).click(); }

// ---------- Bilanse (z walk w bazie) ----------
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
// GRAF
// ============================================================
const svg = document.getElementById("graph");
const NS = "http://www.w3.org/2000/svg";
let view = { k: 1, x: 0, y: 0 };
let sim = { nodes: [], edges: [] };
let selected = null;

function activeTypes() {
  return {
    beef: document.getElementById("f-beef").checked,
    fight: document.getElementById("f-fight").checked,
    truce: document.getElementById("f-truce").checked,
    upcoming: document.getElementById("f-upcoming").checked,
  };
}
["f-beef", "f-fight", "f-truce", "f-upcoming"].forEach(id =>
  document.getElementById(id).addEventListener("change", () => { layout(); render(); }));

function relLabel(e) {
  if (e.type === "beef") return `${e.icon || "💢"} konflikt (${e.status}) · od ${e.since}`;
  if (e.type === "fight") return `⚔ ${e.event} · ${e.date} · ${e.formula}`;
  if (e.type === "truce") return `${e.icon || "🤝"} zgoda · ${e.date}`;
  return `⏳ ${e.event} · ${e.date} · ${e.formula}`;
}
function relDesc(e) {
  if (e.type === "fight") {
    const wn = e.winner ? fighterById[e.winner].nick : "remis";
    return `${e.title}<br><span class="r-win">🏆 ${wn} — ${e.method}${e.round ? " (" + e.round + ")" : ""}</span>`;
  }
  return e.title;
}

function layout() {
  const t = activeTypes();
  const edges = EDGES.filter(e => t[e.type]);
  const used = new Set();
  edges.forEach(e => { used.add(e.a); used.add(e.b); });
  // stopień węzła wg widocznych relacji
  const deg = {};
  edges.forEach(e => { deg[e.a] = (deg[e.a] || 0) + 1; deg[e.b] = (deg[e.b] || 0) + 1; });
  const W = svg.clientWidth || 900, H = svg.clientHeight || 600;
  const nodes = FIGHTERS.filter(f => used.has(f.id)).map((f, i) => ({
    id: f.id, x: W / 2 + Math.cos(i * 2.39996) * (120 + (deg[f.id] || 1) * 22),
    y: H / 2 + Math.sin(i * 2.39996) * (100 + (deg[f.id] || 1) * 18),
    vx: 0, vy: 0, fixed: false,
    r: 15 + Math.min(14, (deg[f.id] || 1) * 2.2),
  }));
  const idx = Object.fromEntries(nodes.map((n, i) => [n.id, i]));

  for (let it = 0; it < 400; it++) {
    const alpha = 1 - it / 400;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        let dx = a.x - b.x, dy = a.y - b.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 1) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = 1; }
        const rep = 26000 / d2;
        const f = rep * alpha;
        a.vx += dx / Math.sqrt(d2) * f; a.vy += dy / Math.sqrt(d2) * f;
        b.vx -= dx / Math.sqrt(d2) * f; b.vy -= dy / Math.sqrt(d2) * f;
      }
    }
    edges.forEach(e => {
      const a = nodes[idx[e.a]], b = nodes[idx[e.b]];
      if (!a || !b) return;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const target = e.type === "beef" ? 210 : 150;
      const f = (d - target) * 0.05 * alpha;
      a.vx += dx / d * f; a.vy += dy / d * f;
      b.vx -= dx / d * f; b.vy -= dy / d * f;
    });
    nodes.forEach(n => {
      if (n.fixed) return;
      n.vx += (W / 2 - n.x) * 0.012; n.vy += (H / 2 - n.y) * 0.012;
      n.x += n.vx * 0.35; n.y += n.vy * 0.35;
      n.vx *= 0.55; n.vy *= 0.55;
      n.x = Math.max(40, Math.min(W - 40, n.x));
      n.y = Math.max(36, Math.min(H - 36, n.y));
    });
  }
  sim = { nodes, edges, idx };
}

function mk(tag, attrs, text) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
  if (text != null) el.textContent = text;
  return el;
}

function render() {
  svg.innerHTML = "";
  const defs = mk("defs");
  defs.innerHTML = `<marker id="arr" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M 0 1 L 10 5 L 0 9 z" fill="#facc15"/></marker>`;
  svg.appendChild(defs);
  const root = mk("g", { id: "root" });
  svg.appendChild(root);
  applyView(root);

  const t = activeTypes();
  const nodeMap = Object.fromEntries(sim.nodes.map(n => [n.id, n]));

  sim.edges.forEach(e => {
    if (!t[e.type]) return;
    const a = nodeMap[e.a], b = nodeMap[e.b];
    if (!a || !b) return;
    const g = mk("g", { class: "edge-g", "data-a": e.a, "data-b": e.b });
    if (e.type === "fight") {
      // linia biegnie od zwycięzcy do pokonanego — strzałka wskazuje przegranego
      const winner = e.winner === e.a ? a : e.winner === e.b ? b : null;
      const loser = e.winner === e.a ? b : e.winner === e.b ? a : null;
      const p1 = winner || a, p2 = loser || b;
      const line = mk("line", {
        x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
        class: `edge ${e.type}`,
      });
      if (winner && loser) line.setAttribute("marker-end", "url(#arr)");
      const tt = mk("title");
      tt.textContent = `${relLabel(e)} — ${relDesc(e).replace(/<[^>]+>/g, " ")}`;
      line.appendChild(tt);
      g.appendChild(line);
      if (winner) {
        const wx = a === winner ? a.x : b.x, wy = a === winner ? a.y : b.y;
        const lx = a === winner ? b.x : a.x, ly = a === winner ? b.y : a.y;
        const t2 = 0.24;
        const px = wx + (lx - wx) * t2, py = wy + (ly - wy) * t2;
        const off = (e.a === e.b) ? [0, -10] : [0, -14];
        const wl = mk("text", { x: px + off[0], y: py + off[1], class: "wlabel" }, "🏆 " + fighterById[e.winner].nick);
        g.appendChild(wl);
      }
      // metoda przy środku
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      g.appendChild(mk("text", { x: mx, y: my + 4, class: "elabel" }, shortMethod(e)));
    } else {
      const line = mk("line", {
        x1: a.x, y1: a.y, x2: b.x, y2: b.y,
        class: `edge ${e.type}${e.type === "beef" && e.resolved ? " resolved" : ""}`,
      });
      const tt = mk("title");
      tt.textContent = relLabel(e) + " — " + e.title;
      line.appendChild(tt);
      g.appendChild(line);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const icon = e.type === "beef" ? (e.resolved ? "✅" : "🔥") : e.type === "truce" ? "🤝" : "⏳";
      g.appendChild(mk("text", { x: mx, y: my + 4, class: "elabel" }, icon));
    }
    root.appendChild(g);
  });

  sim.nodes.forEach(n => {
    const f = fighterById[n.id];
    const g = mk("g", { class: "gnode" + (selected === n.id ? " selected" : ""), "data-id": n.id });
    g.appendChild(mk("circle", { cx: n.x, cy: n.y, r: n.r, fill: orgOf(n.id).color }));
    const initials = f.nick.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
    g.appendChild(mk("text", { x: n.x, y: n.y + 4.5, "font-size": "12", "font-weight": "700", fill: "#fff", "text-anchor": "middle", "pointer-events": "none" }, initials));
    g.appendChild(mk("text", { x: n.x, y: n.y + n.r + 15 }, f.nick));
    const tt = mk("title");
    tt.textContent = `${f.nick} (${f.name}) — ${orgOf(n.id).name}`;
    g.appendChild(tt);
    root.appendChild(g);
  });
  applyView(root);
}

function shortMethod(e) {
  const m = e.method || "";
  const map = { "nokaut": "KO", "techniczny nokaut": "TKO", "TKO": "TKO", "poddanie": "SUB",
    "jednogłośna decyzja": "PT", "niejednogłośna decyzja": "PT*", "decyzja (punkty)": "PT",
    "dyskwalifikacja (nielegalne uderzenia głową)": "DQ" };
  for (const [k, v] of Object.entries(map)) if (m.startsWith(k)) return v;
  return m.slice(0, 8);
}

// ---------- widok (pan/zoom) ----------
function applyView(root) {
  root.setAttribute("transform", `translate(${view.x},${view.y}) scale(${view.k})`);
}
function clientToSvg(cx, cy) {
  const rect = svg.getBoundingClientRect();
  return { x: (cx - rect.left - view.x) / view.k, y: (cy - rect.top - view.y) / view.k };
}
svg.addEventListener("wheel", (ev) => {
  ev.preventDefault();
  const rect = svg.getBoundingClientRect();
  const cx = ev.clientX - rect.left, cy = ev.clientY - rect.top;
  const k2 = Math.max(0.4, Math.min(3, view.k * (ev.deltaY < 0 ? 1.12 : 0.89)));
  view.x = cx - (cx - view.x) * (k2 / view.k);
  view.y = cy - (cy - view.y) * (k2 / view.k);
  view.k = k2;
  applyView(document.getElementById("root"));
}, { passive: false });

let drag = null; // {type:'pan'|'node', ...}
svg.addEventListener("mousedown", (ev) => {
  const gnode = ev.target.closest(".gnode");
  if (gnode) {
    const id = gnode.dataset.id;
    const n = sim.nodes.find(n => n.id === id);
    drag = { type: "node", node: n };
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
    const p = clientToSvg(ev.clientX, ev.clientY);
    drag.node.x = p.x; drag.node.y = p.y; drag.node.fixed = true;
    render();
  }
});
window.addEventListener("mouseup", () => {
  if (drag && drag.type === "pan") svg.classList.remove("dragging");
  drag = null;
});
svg.addEventListener("click", (ev) => {
  const gnode = ev.target.closest(".gnode");
  if (gnode) { selectFighter(gnode.dataset.id); }
});
svg.addEventListener("touchstart", (ev) => {
  const gnode = ev.target.closest(".gnode");
  if (ev.touches.length === 1 && gnode) selectFighter(gnode.dataset.id);
}, { passive: true });

// ---------- panel zawodnika ----------
function selectFighter(id) {
  selected = id;
  render();
  const f = fighterById[id];
  const org = orgOf(id);
  const rec = recordOf(id);
  const rels = EDGES.filter(e => e.a === id || e.b === id);
  const beefs = rels.filter(e => e.type === "beef");
  const fights = rels.filter(e => e.type === "fight");
  const truces = rels.filter(e => e.type === "truce");
  const upcoming = rels.filter(e => e.type === "upcoming");

  const initials = f.nick.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
  const relHtml = (e) => {
    const other = fighterById[e.a === id ? e.b : e.a];
    return `<div class="rel ${e.type}" onclick="selectFighter('${other.id}')">
      <b>${e.type === "fight" ? "⚔" : e.type === "truce" ? "🤝" : e.type === "upcoming" ? "⏳" : (e.resolved ? "✅" : "🔥")} ${other.nick}</b>
      <div class="r-meta">${relLabel(e)}</div>
      <div>${relDesc(e)}</div>
    </div>`;
  };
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
      <div class="rec k"><b>${rec.beefs}</b><span>aktywne beefy</span></div>
    </div>
    <p class="desc">${f.desc}</p>
    ${beefs.length ? `<div class="rel-group-title">💢 Konflikty</div>` + beefs.map(relHtml).join("") : ""}
    ${fights.length ? `<div class="rel-group-title">⚔ Walki (z wynikami)</div>` + fights.map(relHtml).join("") : ""}
    ${truces.length ? `<div class="rel-group-title">🤝 Zgody / pojednania</div>` + truces.map(relHtml).join("") : ""}
    ${upcoming.length ? `<div class="rel-group-title">⏳ Zapowiedziane walki</div>` + upcoming.map(relHtml).join("") : ""}
    ${f.future ? `<div class="rel-group-title">🔮 Co można się spodziewać</div>
      <div class="future-box">${f.future}</div>` : ""}
  `;
}
window.selectFighter = selectFighter;

// ---------- wyszukiwarka ----------
document.getElementById("search").addEventListener("input", (ev) => {
  const q = ev.target.value.trim().toLowerCase();
  if (!q) return;
  const f = FIGHTERS.find(f =>
    f.nick.toLowerCase().includes(q) || f.name.toLowerCase().includes(q));
  if (f) selectFighter(f.id);
});

// ---------- karty zawodników ----------
(function fightersGrid() {
  const el = document.getElementById("fighters-grid");
  el.innerHTML = FIGHTERS.map(f => {
    const org = orgOf(f.id);
    const rec = recordOf(f.id);
    const initials = f.nick.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
    return `<div class="card" onclick="openFighter('${f.id}')">
      <div class="avatar" style="background:${org.color}">${initials}</div>
      <div>
        <h3>${f.nick}</h3>
        <div class="c-meta">${f.name} · ${org.name} · bilans ${rec.w}-${rec.l}${rec.beefs ? ` · 🔥${rec.beefs}` : ""}</div>
        <p>${f.desc.length > 150 ? f.desc.slice(0, 149) + "…" : f.desc}</p>
      </div>
    </div>`;
  }).join("");
})();
window.openFighter = (id) => { openTab("siec"); selectFighter(id); };

// ---------- oś czasu ----------
(function timeline() {
  const items = [];
  FIGHTS.forEach(f => items.push({
    date: f.date, icon: "⚔", text: `<b>${f.event}</b> — ${fighterById[f.a].nick} vs ${fighterById[f.b].nick}. ${f.label}`,
    res: `🏆 ${fighterById[f.winner].nick}: ${f.method}${f.round ? " (" + f.round + ")" : ""}`,
  }));
  TIMELINE_EXTRA.forEach(t => items.push({ date: t.date, icon: t.icon, text: t.text, res: null }));
  items.sort((a, b) => a.date.localeCompare(b.date));
  document.getElementById("timeline").innerHTML = items.map(i => `<li>
    <div class="t-date">${i.icon} ${i.date}</div>
    <div class="t-text">${i.text}</div>
    ${i.res ? `<div class="t-res">${i.res}</div>` : ""}
  </li>`).join("");
})();

// ---------- prognozy / przyszłość ----------
(function future() {
  document.getElementById("forecasts").innerHTML = FORECASTS.map(fc => `
    <div class="card"><div class="avatar" style="background:#2b3350;width:44px;height:44px;font-size:1.2rem">${fc.icon}</div>
      <div><h3>${fc.title}</h3><p>${fc.text}</p></div></div>`).join("");
  document.getElementById("upcoming-list").innerHTML = UPCOMING.map(u => `
    <div class="up-item"><b>${fighterById[u.a].nick} vs ${fighterById[u.b].nick}</b> — ${u.event} (${u.date})<br>
    ${u.formula}. ${u.title}</div>`).join("");
})();

// ---------- start ----------
layout();
render();
window.addEventListener("resize", () => { layout(); render(); });
