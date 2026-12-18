// The Recordings page. Clarity has no API for its recordings list, so this reads a snapshot
// taken from Clarity's own list and kept at public/dash/recordings.json.
import { el, reveal, card, cardHead } from "./dom.js";
import { duration, dayLabel } from "./format.js";
import { barList } from "./charts.js";
import { CL, PROJECTS } from "./data.js";
import { head } from "./views.js";

let snapshot = null;

const secs = (t) => {
  const p = String(t).split(":").map(Number);
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1];
};
const pagePath = (u) => (u.indexOf("darwincamahalan") >= 0 && u.replace(/\/$/, "").split("/").length <= 3
  ? "Home"
  : (PROJECTS.find((p) => u.indexOf("/" + p[0]) >= 0) || [0, u.replace(/\/$/, "")])[1]);
const kind = (r) => (r[7] === "Philippines" ? "you" : r[5] > 0 || secs(r[4]) >= 60 ? "engaged" : "quick");

const watchLinks = () => el("div", { class: "links" },
  el("a", { class: "btn primary", href: CL + "impressions?date=Last%203%20days", target: "_blank", rel: "noopener", text: "Watch recordings in Clarity" }),
  el("a", { class: "btn", href: CL + "impressions?date=Last%203%20days&Visitor=human", target: "_blank", rel: "noopener", text: "Humans only" }),
  el("a", { class: "btn", href: CL + "heatmaps", target: "_blank", rel: "noopener", text: "Heatmaps" }));

function emptyState(d) {
  const cl = d.clarity || {};
  return card(...cardHead("No recordings in the snapshot yet",
    "The counters were reset on " + dayLabel(d.countingSince || new Date().toISOString().slice(0, 10), { day: "numeric", month: "long", year: "numeric" })
    + " and this page shows a snapshot of Clarity's own list, which has to be taken by hand."),
    cl.connected && cl.sessions
      ? el("p", { class: "sub", text: "Clarity has recorded " + cl.sessions + " sessions in the last " + cl.days + " days, " + cl.bots + " of them automated. They are watchable in Clarity now; ask Claude to refresh this snapshot to list them here." })
      : el("p", { class: "sub", text: "Clarity is recording on the site again under the new project. Recordings appear in Clarity itself; this snapshot is filled in by hand, so ask Claude to take one once a few sessions have built up." }),
    watchLinks());
}

export function recordingsView(d) {
  const wrap = el("div", {});
  const filters = [["all", "All"], ["engaged", "Clicked or stayed a minute"], ["quick", "Quick look"], ["you", "Philippines (you)"]];
  let active = "all";

  const draw = () => {
    if (!snapshot) { wrap.replaceChildren(card(el("p", { class: "sub", text: "Loading the recordings list…" }))); return; }
    const rows = snapshot.rows || [];
    if (!rows.length) { wrap.replaceChildren(emptyState(d)); return; }
    const list = rows.filter((r) => active === "all" || kind(r) === active);
    const total = rows.length;
    const engaged = rows.filter((r) => kind(r) === "engaged").length;
    const you = rows.filter((r) => kind(r) === "you").length;
    const avg = rows.reduce((a, r) => a + secs(r[4]), 0) / Math.max(1, total);
    const clicks = rows.reduce((a, r) => a + r[5], 0);
    const stat = (l, v) => el("div", { class: "action" }, el("div", { class: "n", text: v }), el("div", { class: "l", text: l }));
    const buckets = [["Under 10s", 0, 10], ["10–30s", 10, 30], ["30–60s", 30, 60], ["1–5 min", 60, 300], ["Over 5 min", 300, 1e9]]
      .map(([label, a, b]) => ({ label, value: rows.filter((r) => secs(r[4]) >= a && secs(r[4]) < b).length }));
    const days = {};
    rows.forEach((r) => (days[r[0]] = (days[r[0]] || 0) + 1));
    const byDay = Object.entries(days).map(([label, value]) => ({ label, value })).reverse();
    const pages = {};
    rows.forEach((r) => { const key = pagePath(r[2]); pages[key] = (pages[key] || 0) + 1; });
    const entry = Object.entries(pages).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([label, value]) => ({ label, value }));
    const table = el("table", { class: "tbl" },
      el("tr", {}, ["When", "Entry page", "Left from", "Time", "Clicks", "Pages", "From", "Device", "Type"].map((h) => el("th", { text: h }))),
      list.slice(0, 80).map((r) => el("tr", {},
        el("td", { text: r[0] + " " + r[1] }), el("td", { text: pagePath(r[2]) }), el("td", { text: pagePath(r[3]) }),
        el("td", { text: r[4] }), el("td", { text: r[5] }), el("td", { text: r[6] }), el("td", { text: r[7] }),
        el("td", { text: r[9] + " " + r[8] }),
        el("td", { text: kind(r) === "you" ? "You" : kind(r) === "engaged" ? "Engaged" : "Quick look" }))));
    wrap.replaceChildren(
      el("div", { class: "actions" },
        stat("Recordings captured", total), stat("Engaged (click or 1 min+)", engaged),
        stat("From the Philippines", you), stat("Average length", duration(avg)), stat("Clicks in total", clicks)),
      reveal(el("div", { class: "grid section cols3" },
        barList("How long they stayed", "Recordings by length.", buckets),
        barList("Recordings per day", "Clarity keeps the last few days.", byDay),
        barList("Where they started", "Entry page of each recording.", entry))),
      reveal(el("section", { class: "card section" }, ...cardHead("Recording list",
        "Newest first. Clarity plays a recording only inside its own app, so open the list there and pick the same time and page."),
        el("div", { class: "links" }, filters.map(([id, label]) =>
          el("button", { class: "btn" + (active === id ? " primary" : ""), text: label, onclick: () => { active = id; draw(); } })),
          el("a", { class: "btn", href: CL + "impressions?date=Last%207%20days", target: "_blank", rel: "noopener", text: "Watch in Clarity" })),
        el("div", { style: "overflow-x:auto" }, table),
        list.length > 80 ? el("p", { class: "sub", text: "Showing the newest 80 of " + list.length + "." }) : null)),
      el("p", { class: "sub", text: "Snapshot taken " + (snapshot.taken || "by hand") + ". Ask Claude to refresh it." }));
  };

  draw();
  if (!snapshot) {
    fetch("recordings.json")
      .then((r) => r.json())
      .then((j) => { snapshot = j; draw(); })
      .catch(() => wrap.replaceChildren(emptyState(d)));
  }
  return [
    head("Recordings", "Real sessions from Microsoft Clarity: how long people stayed, where they started and whether they clicked."),
    wrap,
  ];
}
