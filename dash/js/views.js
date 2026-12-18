// Every page other than Status and Recordings.
import { el, reveal, icon, countUp, card, cardHead } from "./dom.js";
import { count, duration, percent, dayLabel, delta, plural } from "./format.js";
import { trend, calendar, donut, barList, funnel, quality, actions, clarityCard, kpis, columns } from "./charts.js";
import { SITE, CL, PROJECTS, viewsOf, projectRows } from "./data.js";
import { statusView } from "./status.js";

export const head = (title, sub, crumbs) =>
  el("div", { class: "pagehead" }, el("div", {}, crumbs || null, el("h1", { text: title }), sub ? el("p", { text: sub }) : null));
const grid = (cls, ...c) => reveal(el("div", { class: "grid section " + cls }, c));

const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function weekdays(d) {
  const sum = Array(7).fill(0), n = Array(7).fill(0);
  d.daily.forEach((r) => { const w = new Date(r.date + "T12:00:00").getDay(); sum[w] += r.visitors; n[w]++; });
  return [1, 2, 3, 4, 5, 6, 0].map((w) => ({ label: WEEK[w], short: WEEK[w].slice(0, 3), value: n[w] ? Math.round((sum[w] / n[w]) * 10) / 10 : 0 }));
}

/** Live: GA4's realtime feed, polled while the page is open. */
export function liveView(d, state) {
  const L = state.live;
  if (!L) return [head("Live", "Visitors on the site right now."), card(el("p", { class: "sub", text: "Connecting to the real-time feed…" }))];
  const max = Math.max(1, ...L.series.map((x) => x.value));
  const bars = el("div", { class: "minutes" }, L.series.map((x) => el("i", {
    class: x.value ? "" : "zero",
    style: "height:" + Math.max(3, (x.value / max) * 100) + "%",
    title: x.minutesAgo + " min ago: " + x.value,
  })));
  const num = el("div", { class: "livenum", text: "0" });
  countUp(num, L.now, count);
  const seconds = Math.max(0, Math.round((Date.now() - new Date(L.generatedAt)) / 1000));
  return [
    head("Live", "The last 30 minutes, straight from Google Analytics. It updates every 15 seconds while this page is open."),
    el("div", { class: "livebig section" },
      card(el("span", { class: "pulse" }, el("i"), "Active in the last 30 minutes"), num,
        el("p", { class: "sub", text: L.last5 + " in the last 5 minutes · updated " + seconds + "s ago" })),
      card(...cardHead("Visitors per minute", "Each bar is one minute, newest on the right."), bars,
        el("div", { class: "axis" }, el("span", { text: "30 min ago" }), el("span", { text: "15" }), el("span", { text: "now" })))),
    grid("cols3",
      barList("Countries now", "Active visitors.", L.countries, "Nobody on the site right now."),
      barList("Pages being viewed", "Views in the last 30 minutes.", L.pages, "No page views right now."),
      barList("Arrived from", "First source of the visitors online.", L.sources, "No visitors online.")),
    grid("cols3",
      barList("Cities", "Active visitors.", L.cities, "No city data right now."),
      donut("Devices", "What visitors online are using.", L.devices, "Nobody on the site right now."),
      barList("What they did", "Events in the last 30 minutes.", L.events, "No events right now.")),
    el("p", { class: "sub", text: "Real time is Google Analytics' realtime feed. The other pages use its standard reports, which lag by a few hours, and Europe only counts after consent." }),
  ];
}

function insights(d) {
  const k = Object.fromEntries(d.kpis.map((x) => [x.key, x]));
  const peak = d.daily.reduce((m, r) => (r.visitors > m.visitors ? r : m), d.daily[0]);
  const top = projectRows(d)[0], c = d.lists.countries[0];
  const tile = (ic, colour, label, value, sub) => reveal(el("div", { class: "card insight" },
    el("div", { class: "ico", style: "background:" + colour }, icon(ic)),
    el("div", {}, el("div", { class: "k", text: label }), el("div", { class: "v", text: value }), el("div", { class: "s", text: sub }))));
  return el("div", { class: "insights" },
    tile("cal", "linear-gradient(135deg,#ff5b2e,#ff9a5a)", "Best day", dayLabel(peak.date, { weekday: "short", day: "numeric", month: "short" }), peak.visitors + " visitors"),
    tile("pin", "linear-gradient(135deg,#5aa9ff,#7b8cff)", "Top country", c ? c.label : "–", c ? count(c.value) + " visitors" : "No data"),
    tile("trophy", "linear-gradient(135deg,#a78bfa,#d17bff)", "Top project", top && top.views ? top.name : "–", top && top.views ? top.views + " page views" : "No project opened yet"),
    tile("star", "linear-gradient(135deg,#19c37d,#2dd4bf)", "Engaged visits", percent(k.engagement.value), delta(k.engagement.value, k.engagement.previous, "percent", d.days).text));
}

/** The written report, built from the numbers rather than typed. */
export function summary(d) {
  const k = Object.fromEntries(d.kpis.map((x) => [x.key, x]));
  const top = (l) => (d.lists[l][0] || {}).label;
  const changed = (x) => delta(x.value, x.previous, x.format, d.days).text.replace(/^[▲▼] /, "");
  const peak = d.daily.reduce((m, r) => (r.visitors > m.visitors ? r : m), d.daily[0]);
  const ph = (d.lists.countries.find((c) => c.label === "Philippines") || {}).value || 0;
  const total = d.visitors || 1;
  if (!k.visitors.value) {
    return reveal(card(...cardHead("Report summary"), el("p", { class: "summary" },
      "No visits have been counted yet in this period. The counters were reset on ",
      el("b", { text: dayLabel(d.countingSince || new Date().toISOString().slice(0, 10), { day: "numeric", month: "long", year: "numeric" }) }),
      ", so Google Analytics starts from zero here. A visit reaches these figures within about a day; the Live page shows people on the site immediately.")));
  }
  const parts = [
    el("b", { text: count(k.visitors.value) + " visitors" }), " came in the last " + d.days + " days (" + changed(k.visitors) + "), with ",
    el("b", { text: count(k.pageViews.value) + " page views" }), " and an average of ", el("b", { text: duration(k.avgTime.value) }), " on the site. ",
    "The busiest day was ", el("b", { text: dayLabel(peak.date, { weekday: "long", day: "numeric", month: "long" }) }), " with " + peak.visitors + " visitors. ",
    top("countries") ? ["Most come from ", el("b", { text: top("countries") }), " (" + Math.round((d.lists.countries[0].value / total) * 100) + "%), and the Philippines accounts for " + Math.round((ph / total) * 100) + "%, which is mostly you. "] : "",
    top("sources") ? ["The biggest source is ", el("b", { text: top("sources") }), ". "] : "",
    percent(k.engagement.value) + " of visits are engaged. Visits that reach a project page and then leave without a click are the common pattern, so check the recordings before changing the page.",
  ];
  return reveal(card(...cardHead("Report summary"), el("p", { class: "summary" }, parts)));
}

function evidence(d) {
  const a = (href, text) => el("a", { class: "btn", href, target: "_blank", rel: "noopener", text });
  const human = (d.actions.find((x) => x.name === "human_visit") || {}).count;
  const tagged = (d.actions.find((x) => x.name === "visit_source") || {}).count;
  const cl = d.clarity || {};
  const real = cl.sessions != null && cl.bots != null ? cl.sessions - cl.bots : null;
  return reveal(card(...cardHead("Proof and recordings",
    (human != null ? human + " visits moved, scrolled, touched or typed" : "Counting real visits starts with the next visit")
    + (tagged ? ", out of " + tagged + " tagged." : ".")
    + (real != null ? " Clarity: " + real + " human sessions, " + cl.bots + " bots excluded." : "")),
    el("div", { class: "links" },
      a(CL + "impressions?date=Last%207%20days", "Session recordings"),
      a(CL + "impressions?date=Last%207%20days&Source=linkedin", "From LinkedIn"),
      a(CL + "heatmaps", "Heatmaps"),
      a(CL + "dashboard?date=Last%207%20days", "Clarity dashboard"),
      a(CL + "dashboard?date=Last%207%20days&Visitor=human", "Humans only"),
      a(d.links.analytics, "Google Analytics"),
      a(d.links.realtime, "Realtime"),
      a(SITE + "/", "Live portfolio"),
      a(SITE + "/Darwin-Camahalan-Resume.pdf", "Resume PDF")),
    el("h3", { class: "sub", style: "margin:18px 0 8px", text: "Projects visitors open, with page views in this period" }),
    el("div", { class: "proof" }, PROJECTS.map(([slug, name]) => el("a", { href: SITE + "/projects/" + slug + "/", target: "_blank", rel: "noopener" },
      el("img", { src: SITE + "/media/" + slug + "/cover.jpg", alt: name, loading: "lazy" }), name + " · " + viewsOf(d, slug) + " views"))),
    el("h3", { class: "sub", style: "margin:18px 0 8px", text: "Walkthrough recordings on the site" }),
    el("div", { class: "proof" }, ["apex-edi-board", "mentat", "zocora", "contractspace"].map((s) =>
      el("video", { src: SITE + "/media/" + s + "/preview.mp4", controls: "", preload: "none", poster: SITE + "/media/" + s + "/cover.jpg" })))));
}

/** The 3D terrain of the period, mounted by app.js once it is in the document. */
const landscapeCard = (d) => {
  const title = "The period in 3D";
  if (!d.daily.some((r) => r.visitors)) {
    return reveal(card(...cardHead(title, "One block a day, raised by the visitors it brought."),
      el("p", { class: "empty", text: "Every day in this period is still at zero, so there is nothing to raise. It fills in as visits are counted." })));
  }
  return reveal(card(...cardHead(title, "One block a day, seven to a row, newest at the front. Drag to turn it, scroll to zoom, hover a block for that day."),
    el("div", { class: "land-stage" }, el("canvas", { class: "landscape", "aria-label": "3D chart of daily visitors" }), el("div", { class: "globe-tip" }))));
};

const globeCard = (title, sub) => reveal(card(...cardHead(title, sub),
  el("div", { class: "globe-stage tall" }, el("canvas", { class: "globe", "aria-label": "3D globe of visitor countries" }), el("div", { class: "globe-tip" }))));

export function projectPage(d, slug) {
  const p = PROJECTS.find((x) => x[0] === slug);
  if (!p) return [head("Not found", "That project is not on the list."), el("a", { class: "btn", href: "#/projects", text: "Back to projects" })];
  const rows = projectRows(d), rank = rows.findIndex((r) => r.slug === slug) + 1, v = rows[rank - 1].views;
  const total = d.lists.pages.reduce((a, r) => a + r.value, 0) || 1;
  const big = el("div", { class: "bigstat", text: "0" });
  countUp(big, v, count);
  return [
    head(p[1], "Page views in the last " + d.days + " days.", el("div", { class: "crumbs" }, el("a", { href: "#/projects", text: "Projects" }), " / " + p[1])),
    grid("cols2",
      reveal(card(el("img", { src: SITE + "/media/" + slug + "/cover.jpg", alt: p[1], style: "width:100%;border-radius:14px;display:block" }),
        el("div", { class: "links" },
          el("a", { class: "btn", href: SITE + "/projects/" + slug + "/", target: "_blank", rel: "noopener", text: "Open the live page" }),
          el("a", { class: "btn", href: CL + "impressions?date=Last%207%20days", target: "_blank", rel: "noopener", text: "Watch recordings" }),
          el("a", { class: "btn", href: d.links.analytics, target: "_blank", rel: "noopener", text: "Open in Google Analytics" })))),
      reveal(card(...cardHead("Views"), big,
        el("p", { class: "sub", text: v ? "Rank " + rank + " of " + rows.length + " projects, " + Math.round((v / total) * 100) + "% of the top pages' views." : "Not among the ten most viewed pages in this period." }),
        el("table", { class: "tbl" }, el("tr", {}, el("th", { text: "Next" }), el("th", { text: "" })),
          [rows[rank - 2], rows[rank]].filter(Boolean).map((r) => el("tr", {},
            el("td", {}, el("a", { href: "#/projects/" + r.slug, style: "color:var(--ink)", text: r.name })),
            el("td", { text: r.views + " views" }))))))),
    reveal(card(...cardHead("Walkthrough", "The recording visitors see on this project's page."),
      el("video", { src: SITE + "/media/" + slug + "/preview.mp4", controls: "", preload: "none", poster: SITE + "/media/" + slug + "/cover.jpg", style: "width:100%;max-height:520px;border-radius:14px;background:#000" }))),
  ];
}

export const VIEWS = {
  status: (d, state) => statusView(d, state),
  live: (d, state) => liveView(d, state),
  overview: (d, state) => [
    head("Overview", "The whole period on one page."),
    kpis(d), insights(d), summary(d),
    grid("cols2", trend(d, state.metric, state.setMetric), calendar(d)),
    grid("cols2e", funnel(d), quality(d)),
  ],
  traffic: (d, state) => [
    head("Traffic", "Visitors and page views over the period, the days that worked and the days that did not."),
    kpis(d),
    grid("cols2", trend(d, state.metric, state.setMetric), calendar(d)),
    el("div", { class: "section" }, landscapeCard(d)),
    grid("cols2e",
      columns("Busiest weekdays", "Average visitors per weekday in this period.", weekdays(d), null, "No visits to spread across the week yet."),
      donut("Channels", "How visits arrived.", d.lists.channels, "No visits to group yet.")),
    grid("cols2e",
      donut("Devices", "What visitors used.", d.lists.devices, "Nothing recorded yet."),
      barList("Pages", "Page views.", d.lists.pages, "No page has been opened yet.")),
  ],
  audience: (d) => [
    head("Audience", "Where the visitors are. Drag the globe to turn it, scroll to zoom, click a spike to face that country."),
    el("div", { class: "section" }, globeCard("Visitors by country", "Each spike is a country, the arcs run from Manila, and the lit half of the globe is where the sun is up now.")),
    grid("cols3",
      barList("Countries", "Visitors.", d.lists.countries, "No country has sent a visitor yet."),
      barList("Cities", "Visitors.", d.lists.cities, "No city yet."),
      donut("Devices", "What visitors used.", d.lists.devices, "Nothing recorded yet.")),
    reveal(card(...cardHead("Country table"),
      el("table", { class: "tbl" }, el("tr", {}, el("th", { text: "Country" }), el("th", { text: "Visitors" }), el("th", { text: "Share" })),
        d.lists.countries.map((c) => el("tr", {}, el("td", { text: c.label }), el("td", { text: count(c.value) }),
          el("td", { text: Math.round((c.value / (d.visitors || 1)) * 100) + "%" })))))),
  ],
  sources: (d) => [
    head("Sources", "Where visits came from, including the links you tag for each application."),
    grid("cols2e",
      barList("Where they came from", "Sessions by source.", d.lists.sources, "No visit has arrived from anywhere yet."),
      donut("Channels", "How visits arrived.", d.lists.channels, "No visits to group yet.")),
    grid("cols2e",
      barList("Tagged links you sent", "Visits from links with ?utm_source=<company>&utm_medium=application.", d.lists.companies, "Nobody has opened a tagged link yet."),
      reveal(card(...cardHead("How tagging works", "Every link you send can carry its source, and it then shows here."),
        el("table", { class: "tbl" }, el("tr", {}, el("th", { text: "Where" }), el("th", { text: "Tag" })),
          [["Resume PDF", "?utm_source=resume"], ["A job board", "?utm_source=<board>"], ["One application", "?utm_source=<company>&utm_medium=application"]]
            .map((r) => el("tr", {}, el("td", { text: r[0] }), el("td", { text: r[1] }))))))),
  ],
  projects: (d) => {
    const rows = projectRows(d), top = Math.max(1, rows[0].views);
    return [
      head("Projects", "Every project page, ranked by page views in this period. Open one for its own page."),
      reveal(el("div", { class: "pcards" }, rows.map((p, i) => el("a", { class: "card pcard", href: "#/projects/" + p.slug },
        el("img", { src: SITE + "/media/" + p.slug + "/cover.jpg", alt: p.name, loading: "lazy" }),
        el("div", { class: "in" }, el("span", { class: "rk", text: "#" + (i + 1) }), el("div", { class: "nm", text: p.name }),
          el("div", { class: "sub", style: "margin:2px 0 0", text: plural(p.views, "view") }),
          el("div", { class: "bar" }, el("i", { "data-w": Math.max(2, (p.views / top) * 100) + "%" }))))))),
    ];
  },
  behaviour: (d) => [
    head("Behaviour", "What people do once they are on the page, from Clarity and the site's own events."),
    grid("cols2e", funnel(d), quality(d)),
    reveal(actions(d)),
    el("div", { class: "section" }, clarityCard(d)),
  ],
  proof: (d) => [
    head("Proof and media", "Report links, the project covers with their views, and the walkthrough videos visitors see."),
    el("div", { class: "section" }, evidence(d)),
  ],
  reports: (d, state) => [
    head("Reports", "A written summary you can read, print as a PDF or take away as a file."),
    el("div", { class: "links no-print" },
      el("button", { class: "btn", text: "Print or save as PDF", onclick: state.printReport }),
      el("button", { class: "btn", text: "Download CSV", onclick: state.csv }),
      el("button", { class: "btn", text: "Download JSON", onclick: state.json })),
    summary(d),
    grid("cols2", trend(d, state.metric, state.setMetric), calendar(d)),
    grid("cols3",
      barList("Sources", "Sessions.", d.lists.sources, "Nothing yet."),
      barList("Countries", "Visitors.", d.lists.countries, "Nothing yet."),
      barList("Pages", "Page views.", d.lists.pages, "Nothing yet.")),
    grid("cols2e", funnel(d), quality(d)),
    el("div", { class: "section" }, clarityCard(d)),
  ],
};
