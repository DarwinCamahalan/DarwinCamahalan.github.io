// State, routing, loading and the 3D mounts. Everything the pages need is handed to them.
import { el, $, icon, card } from "./dom.js";
import { count, ago, dayLabel, plural } from "./format.js";
import { ENDPOINT, SITE, CL, HOME, ROUTES, GROUPS, PROJECTS, pointsFor } from "./data.js";
import { VIEWS, projectPage } from "./views.js";
import { recordingsView } from "./recordings.js";

const fromHash = new URLSearchParams(location.hash.slice(1)).get("k");
if (fromHash) { localStorage.setItem("dash-key", fromHash); history.replaceState(null, "", location.pathname); }
const KEY = localStorage.getItem("dash-key") || "";

const state = {
  days: Number(localStorage.getItem("dash-days")) || 28,
  data: null, live: null, metric: "visitors", loadedAt: 0,
  setMetric: (k) => { state.metric = k; render(); },
  printReport, csv, json: () => downloadJson(),
};
let scenes = [];

/* ---------------- routing ---------------- */
const route = () => {
  const [name, arg] = location.hash.replace(/^#\/?/, "").split("/");
  return { name: ROUTES.some((r) => r[0] === name) ? name : "status", arg: arg || "" };
};

/* ---------------- sidebar ---------------- */
function buildSide() {
  const { name } = route(), items = [];
  GROUPS.forEach(([title, ids]) => {
    items.push(el("div", { class: "group", text: title }));
    ids.forEach((id) => {
      const r = ROUTES.find((x) => x[0] === id);
      items.push(el("a", { href: "#/" + id, "aria-current": id === name ? "page" : null, title: r[1] },
        icon(r[2]), el("span", { class: "nm", text: r[1] }),
        id === "live" && state.live && state.live.now ? el("span", { class: "dot" }) : null));
    });
  });
  items.push(el("div", { class: "group", text: "Open" }));
  [["Live portfolio", SITE + "/"], ["Clarity", CL + "dashboard"], ["Google Analytics", "https://analytics.google.com/analytics/web/"]]
    .forEach(([t, h]) => items.push(el("a", { href: h, target: "_blank", rel: "noopener", title: t }, icon("ext"), el("span", { class: "nm", text: t }))));
  $("nav").replaceChildren(...items);
}

/* ---------------- command palette ---------------- */
function paletteItems() {
  const list = ROUTES.map(([id, label, ic]) => ({ label, hint: "Page", ic, go: () => (location.hash = "#/" + id) }));
  PROJECTS.forEach(([slug, name]) => list.push({ label: name, hint: "Project", ic: "projects", go: () => (location.hash = "#/projects/" + slug) }));
  [7, 28, 90].forEach((n) => list.push({ label: "Last " + n + " days", hint: "Range", ic: "cal", go: () => setDays(n) }));
  list.push({ label: "Refresh now", hint: "Action", ic: "bolt", go: () => load(true) });
  list.push({ label: "Download CSV", hint: "Action", ic: "download", go: csv });
  list.push({ label: "Download JSON", hint: "Action", ic: "download", go: downloadJson });
  list.push({ label: "Print or save as PDF", hint: "Action", ic: "reports", go: printReport });
  list.push({ label: "Open the live portfolio", hint: "Link", ic: "ext", go: () => window.open(SITE + "/", "_blank", "noopener") });
  list.push({ label: "Open Clarity", hint: "Link", ic: "ext", go: () => window.open(CL + "dashboard", "_blank", "noopener") });
  list.push({ label: "Open Google Analytics", hint: "Link", ic: "ext", go: () => window.open("https://analytics.google.com/analytics/web/", "_blank", "noopener") });
  return list;
}
let palette = null;
function openPalette() {
  if (palette) return;
  const input = el("input", { type: "text", placeholder: "Jump to a page, a project or a range…", "aria-label": "Search", autocomplete: "off" });
  const list = el("div", { class: "plist" });
  const box = el("div", { class: "palette" }, el("div", { class: "pfield" }, icon("search"), input), list);
  const back = el("div", { class: "pback", onclick: closePalette }, box);
  box.addEventListener("click", (e) => e.stopPropagation());
  let items = [], active = 0;
  const draw = () => {
    const q = input.value.trim().toLowerCase();
    items = paletteItems().filter((i) => !q || i.label.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q)).slice(0, 9);
    active = 0;
    list.replaceChildren(...items.map((i, n) => el("button", {
      class: "pitem" + (n === active ? " on" : ""), onclick: () => { closePalette(); i.go(); },
      onmouseenter: () => { active = n; mark(); },
    }, icon(i.ic), el("span", { class: "pl", text: i.label }), el("span", { class: "ph", text: i.hint }))));
  };
  const mark = () => list.querySelectorAll(".pitem").forEach((n, i) => n.classList.toggle("on", i === active));
  input.addEventListener("input", draw);
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { active = Math.min(items.length - 1, active + 1); mark(); e.preventDefault(); }
    else if (e.key === "ArrowUp") { active = Math.max(0, active - 1); mark(); e.preventDefault(); }
    else if (e.key === "Enter" && items[active]) { closePalette(); items[active].go(); }
    else if (e.key === "Escape") closePalette();
  });
  draw();
  document.body.append(back);
  palette = back;
  input.focus();
}
function closePalette() { if (palette) { palette.remove(); palette = null; } }

/* ---------------- 3D ---------------- */
function tipText(node, text, e) {
  if (!text) { node.style.opacity = 0; return; }
  node.textContent = text;
  node.style.opacity = 1;
  const rect = node.parentElement.getBoundingClientRect();
  node.style.left = Math.min(rect.width - 170, Math.max(8, e.clientX - rect.left + 14)) + "px";
  node.style.top = Math.max(8, e.clientY - rect.top - 10) + "px";
}
async function mount3D(root, d) {
  const globes = [...root.querySelectorAll("canvas.globe")];
  const lands = [...root.querySelectorAll("canvas.landscape")];
  if (!globes.length && !lands.length) return;
  let mod;
  try { mod = await import("../globe.js"); }
  catch { [...globes, ...lands].forEach((c) => c.replaceWith(el("p", { class: "sub", text: "The 3D views need WebGL." }))); return; }
  globes.forEach((canvas) => {
    if (!canvas.isConnected) return;
    const tip = canvas.parentElement.querySelector(".globe-tip");
    const scene = mod.createGlobe(canvas, pointsFor(d), HOME, {
      onHover: (p, e) => tip && tipText(tip, p ? p.label + " · " + count(p.value) + (p.value === 1 ? " visitor" : " visitors") : null, e),
      onSelect: (p) => scene.focus(p),
    });
    scenes.push(scene);
  });
  lands.forEach((canvas) => {
    if (!canvas.isConnected) return;
    const tip = canvas.parentElement.querySelector(".globe-tip");
    scenes.push(mod.createLandscape(canvas, d.daily, {
      metric: state.metric,
      onHover: (day, e) => tip && tipText(tip, day ? dayLabel(day.date, { weekday: "short", day: "numeric", month: "short" }) + " · " + count(day.value) + " " + (state.metric === "visitors" ? "visitors" : "page views") : null, e),
    }));
  });
}
const dropScenes = () => { scenes.forEach((s) => s.dispose()); scenes = []; };

/* ---------------- render ---------------- */
function pageFor(d, r) {
  if (r.name === "projects" && r.arg) return projectPage(d, r.arg);
  if (r.name === "recordings") return recordingsView(d);
  return VIEWS[r.name](d, state);
}

function render() {
  const d = state.data;
  if (!d) return;
  const main = $("main"), r = route();
  dropScenes();
  buildSide();
  main.replaceChildren(el("div", { class: "view" }, pageFor(d, r)));
  main.querySelectorAll("[data-n]").forEach((n) => { n.textContent = count(Number(n.dataset.n)); });
  mount3D(main, d);
  main.classList.remove("loading", "leaving");
  document.title = (ROUTES.find((x) => x[0] === r.name) || ROUTES[0])[1] + " · Portfolio analytics";
  state.loadedAt = Date.now();
  stampNow();
  badge();
  document.querySelectorAll("#tabs button").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.days) === state.days)));
}

/** Redraw the Live page in place, without the entrance animation or a scroll jump. */
function renderLive() {
  const m = $("main"), y = window.scrollY;
  m.replaceChildren(el("div", { class: "view", style: "animation:none" }, VIEWS.live(state.data, state)));
  m.querySelectorAll("[data-w]").forEach((b) => (b.style.width = b.dataset.w));
  m.querySelectorAll(".reveal").forEach((n) => n.classList.add("in"));
  m.querySelectorAll("[data-n]").forEach((n) => (n.textContent = count(Number(n.dataset.n))));
  m.querySelectorAll("circle[data-len]").forEach((c) => c.setAttribute("stroke-dasharray", c.dataset.len));
  window.scrollTo({ top: y });
}

function badge() {
  const live = $("live");
  const n = state.live ? state.live.now : state.data ? state.data.realtime.total : null;
  live.hidden = n == null;
  live.href = "#/live";
  live.classList.toggle("none", !n);
  live.lastChild.textContent = (n || 0) + (n === 1 ? " online" : " online");
}
function stampNow() { if (state.data) $("stamp").textContent = "Updated " + ago(state.loadedAt); }

/** The Status page's own live pill, updated in place so the globe is not rebuilt every 15 seconds. */
function liveChip(now) {
  const chip = document.querySelector(".live-chip");
  if (!chip) return;
  chip.classList.toggle("on", !!now);
  chip.lastChild.textContent = now ? plural(now, "person", "people") + " on the site now" : "Nobody on the site right now";
}

async function pollLive() {
  if (document.hidden) return;
  try {
    const r = await (await fetch(ENDPOINT + "?key=" + encodeURIComponent(KEY) + "&mode=live")).json();
    if (r.error) return;
    const was = state.live && state.live.now;
    state.live = r;
    badge();
    const here = route().name;
    if (here === "live" && state.data) renderLive();
    else if (was !== r.now) { buildSide(); if (here === "status") liveChip(r.now); }
  } catch { /* offline: keep the last numbers */ }
}

function load(fresh) {
  $("main").classList.add("loading");
  $("stamp").textContent = state.data ? "Refreshing…" : "Loading…";
  fetch(ENDPOINT + "?key=" + encodeURIComponent(KEY) + "&days=" + state.days + (fresh ? "&fresh=1" : ""))
    .then((r) => r.json())
    .then((data) => {
      if (data.error) throw new Error(data.error === "not allowed"
        ? "The key was not accepted. Open your bookmark, or the address with #k=<key> on the end, again."
        : data.error);
      state.data = data;
      render();
    })
    .catch((err) => {
      const main = $("main");
      main.classList.remove("loading");
      $("stamp").textContent = "Could not load";
      // Replace, never prepend: a retry would otherwise stack a second copy under the first.
      const box = card(el("h2", { text: "The numbers did not load" }), el("p", { class: "sub", text: String((err && err.message) || err) }));
      box.classList.add("error");
      main.replaceChildren(box);
      state.loadedAt = Date.now();
    });
}

function setDays(n) {
  state.days = n;
  localStorage.setItem("dash-days", String(n));
  load(false);
}

/* ---------------- exports ---------------- */
function download(name, type, text) {
  const a = el("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.append(a); a.click(); a.remove();
}
function csv() {
  const d = state.data;
  if (!d) return;
  const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
  const rows = [["section", "label", "value", "previous"]];
  d.kpis.forEach((k) => rows.push(["kpi", k.label, k.value, k.previous]));
  d.actions.forEach((a) => rows.push(["action", a.label, a.count, a.previous]));
  d.daily.forEach((r) => rows.push(["day", r.date, r.visitors, r.pageViews]));
  Object.entries(d.lists).forEach(([name, list]) => list.forEach((r) => rows.push([name, r.label, r.value, r.detail || ""])));
  download("portfolio-analytics-" + d.days + "-days.csv", "text/csv", rows.map((r) => r.map(q).join(",")).join("\n"));
}
function downloadJson() {
  if (state.data) download("portfolio-analytics-" + state.data.days + "-days.json", "application/json", JSON.stringify(state.data, null, 2));
}
function printReport() {
  document.querySelectorAll(".reveal").forEach((n) => n.classList.add("in"));
  document.querySelectorAll("[data-w]").forEach((b) => (b.style.width = b.dataset.w));
  document.querySelectorAll("[data-draw]").forEach((p) => (p.style.strokeDashoffset = "0"));
  document.querySelectorAll("circle[data-len]").forEach((c) => c.setAttribute("stroke-dasharray", c.dataset.len));
  setTimeout(() => window.print(), 300);
}

/* ---------------- wiring ---------------- */
document.querySelectorAll("#tabs button").forEach((b) => {
  b.addEventListener("click", () => setDays(Number(b.dataset.days)));
  b.setAttribute("aria-pressed", String(Number(b.dataset.days) === state.days));
});
$("refresh").addEventListener("click", () => load(true));
$("print").addEventListener("click", printReport);
$("csv").addEventListener("click", csv);
$("find").addEventListener("click", openPalette);
$("burger").addEventListener("click", () => {
  const shut = document.body.classList.toggle("shut");
  localStorage.setItem("dash-rail", shut ? "1" : "0");
});
if (localStorage.getItem("dash-rail") === "1") document.body.classList.add("shut");

window.addEventListener("hashchange", () => {
  const m = $("main");
  m.classList.add("leaving");
  setTimeout(() => { render(); window.scrollTo({ top: 0 }); }, 150);
});
document.addEventListener("keydown", (e) => {
  if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName))) {
    e.preventDefault(); openPalette();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  pollLive();
  if (Date.now() - state.loadedAt > 120000) load(false);
});

buildSide();
load(false);
pollLive();
setInterval(pollLive, 15000);
setInterval(stampNow, 5000);
// The standard reports refresh themselves every three minutes, and at once when the tab comes back.
setInterval(() => { if (!document.hidden) load(false); }, 180000);
