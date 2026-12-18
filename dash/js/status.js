// The Status page: one verdict, six signals and the next thing worth doing.
// Everything here is worked out from the numbers the dashboard already has, in plain language.
import { el, svg, reveal, icon, countUp, card, cardHead } from "./dom.js";
import { count, duration, percent, dayLabel, plural } from "./format.js";

const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));
const pick = (list, key) => (list.find((x) => x.name === key || x.key === key) || {});

/** Six signals, each scored against what a portfolio should be doing, plus an overall verdict. */
export function health(d) {
  const k = Object.fromEntries(d.kpis.map((x) => [x.key, x]));
  const cl = d.clarity || {};
  const visitors = k.visitors.value, perDay = visitors / Math.max(1, d.days);
  const human = pick(d.actions, "human_visit").count || 0;
  const tagged = pick(d.actions, "visit_source").count || 0;
  const reached = ["resume_download", "linkedin_click", "github_click", "email_click", "contact_form_sent"]
    .reduce((a, n) => a + (pick(d.actions, n).count || 0), 0);
  const downloads = pick(d.actions, "resume_download").count || 0;
  const companies = (d.lists.companies || []).reduce((a, r) => a + r.value, 0);
  const botShare = cl.connected && cl.sessions ? cl.bots / cl.sessions : null;
  const started = d.countingSince ? Math.max(0, Math.round((Date.now() - new Date(d.countingSince + "T00:00:00")) / 86400000)) : null;

  const signals = [
    {
      key: "reach", label: "Reach", ic: "eye",
      value: count(visitors) + (visitors === 1 ? " visitor" : " visitors"),
      score: visitors ? clamp((perDay / 5) * 100) : 0,
      note: visitors
        ? Math.round(perDay * 10) / 10 + " a day over " + d.days + " days. Five a day is a healthy portfolio."
        : "Nobody has visited yet in this period.",
    },
    {
      key: "engagement", label: "Engagement", ic: "bolt",
      value: visitors ? percent(k.engagement.value) : "–",
      score: visitors ? clamp((k.engagement.value / 0.55) * 100) : null,
      note: visitors
        ? "Engaged means ten seconds or more, two pages, or an action. Over half is good."
        : "Nothing to measure until someone visits.",
    },
    {
      key: "real", label: "Real people", ic: "bot",
      value: botShare == null ? (tagged ? Math.round((human / tagged) * 100) + "%" : "–") : percent(1 - botShare),
      score: botShare == null ? (tagged ? clamp((human / tagged) * 100) : null) : clamp((1 - botShare) * 100),
      note: !cl.connected
        ? "Clarity is recording on the site, but this page cannot read it until the new project has its first session and an API token."
        : botShare == null
          ? "Clarity has not seen enough sessions to separate bots from people yet."
          : cl.bots + " of " + cl.sessions + " sessions in the last " + cl.days + " days were automated. Scrapers find a new site fast.",
    },
    {
      key: "attention", label: "Attention", ic: "clock",
      value: visitors ? duration(k.avgTime.value) : "–",
      score: visitors ? clamp((k.avgTime.value / 60) * 100) : null,
      note: cl.connected && cl.scrollDepth != null
        ? "A minute a visitor is the target. Clarity sees " + Math.round(cl.scrollDepth) + "% of the page read on average."
        : "A minute a visitor is the target.",
    },
    {
      key: "response", label: "Response", ic: "hand",
      value: reached ? count(reached) + (reached === 1 ? " action" : " actions") : "0",
      score: visitors ? clamp((reached / Math.max(1, visitors)) * 100 / 5 * 100) : null,
      note: reached
        ? downloads + " resume " + (downloads === 1 ? "download" : "downloads") + ", the rest clicks out to LinkedIn, GitHub or email."
        : "Nobody has downloaded the resume or clicked out yet.",
    },
    {
      key: "tagged", label: "Tagged links", ic: "tag",
      value: companies ? count(companies) + " opened" : "0 opened",
      score: companies ? 100 : 0,
      note: companies
        ? "Links you sent with ?utm_source are being opened, so you can tell which application brought the visit."
        : "Add ?utm_source=<company>&utm_medium=application to the link in each application and this fills in.",
    },
  ];

  const weight = { reach: 1, engagement: 1.2, real: 1, attention: 1, response: 1.5, tagged: 0.8 };
  const scored = signals.filter((s) => s.score != null);
  const score = scored.length
    ? Math.round(scored.reduce((a, s) => a + s.score * weight[s.key], 0) / scored.reduce((a, s) => a + weight[s.key], 0))
    : 0;
  signals.forEach((s) => { s.tone = s.score == null ? "" : s.score >= 70 ? "good" : s.score >= 40 ? "warn" : "bad"; });

  const fresh = started != null && started <= 2 && visitors < 5;
  const band = fresh ? "Counting has just started"
    : score >= 75 ? "Strong"
    : score >= 55 ? "Working"
    : score >= 35 ? "Quiet"
    : "Needs attention";
  const tone = fresh ? "new" : score >= 75 ? "good" : score >= 55 ? "ok" : score >= 35 ? "warn" : "bad";

  const headline = fresh
    ? "The counters were reset on " + dayLabel(d.countingSince, { day: "numeric", month: "long" }) + ", so everything here starts from zero. Real numbers build up over the next few days."
    : [
      plural(visitors, "person", "people") + " visited in the last " + d.days + " days",
      reached ? plural(reached, "action", "actions") + " followed, " + plural(downloads, "resume download", "resume downloads") : "nobody downloaded the resume or clicked out",
      companies ? plural(companies, "visit", "visits") + " came from a tagged application link" : "no tagged application link has been opened",
    ].join(". ") + ".";

  return { score, band, tone, headline, signals, fresh, started, todo: todo(d, { signals, visitors, reached, companies, botShare, downloads, cl }) };
}

/** The next thing worth doing, taken from whichever signals are weak. */
function todo(d, f) {
  const items = [];
  if (!f.companies) items.push({
    ic: "tag", title: "Tag the links you send",
    body: "Put ?utm_source=<company>&utm_medium=application on the portfolio link in every application. Sources then show on the Sources page, so you can see which applications are actually opened.",
  });
  if (f.botShare != null && f.botShare > 0.4) items.push({
    ic: "bot", title: "Most sessions are automated",
    body: Math.round(f.botShare * 100) + "% of Clarity sessions are bots, which is normal for a new site. Judge the site on the humans-only view in Clarity, not on the raw visit count.",
  });
  if (f.visitors >= 10 && !f.downloads) items.push({
    ic: "download", title: "Nobody has taken the resume",
    body: "People are arriving but the resume is not being downloaded. Open the site on a phone and check the Resume button is visible without scrolling far.",
  });
  const engagement = f.signals.find((s) => s.key === "engagement");
  if (engagement.score != null && engagement.score < 55 && f.visitors >= 10) items.push({
    ic: "recordings", title: "Visitors are leaving quickly",
    body: "Engagement is under half. Watch three recordings in Clarity of the page they land on, and look at where the pointer stops.",
  });
  const attention = f.signals.find((s) => s.key === "attention");
  if (attention.score != null && attention.score < 45 && f.visitors >= 10) items.push({
    ic: "clock", title: "Time on the page is short",
    body: "Under half a minute a visitor. The heatmaps in Clarity show how far down the page people get before they go.",
  });
  if (!items.length) items.push({
    ic: "check", title: "Nothing needs fixing",
    body: "Every signal is where it should be. Keep sending tagged links and check back after a few more applications.",
  });
  return items.slice(0, 3);
}

/** The score as a ring, drawn once it scrolls into view. */
function dial(score, tone) {
  const R = 78, C = 2 * Math.PI * R;
  const g = svg("svg", { viewBox: "0 0 190 190", class: "dial", role: "img", "aria-label": "Portfolio health " + score + " out of 100" });
  g.append(svg("circle", { cx: 95, cy: 95, r: R, fill: "none", stroke: "rgba(255,255,255,.07)", "stroke-width": 13 }));
  const arc = svg("circle", {
    cx: 95, cy: 95, r: R, fill: "none", stroke: "var(--tone)", "stroke-width": 13, "stroke-linecap": "round",
    "stroke-dasharray": C, "stroke-dashoffset": C, transform: "rotate(-90 95 95)",
  });
  arc.style.transition = "stroke-dashoffset 1.6s cubic-bezier(.2,.7,.2,1)";
  arc.dataset.v = C * (1 - score / 100);
  const num = svg("text", { x: 95, y: 103, "text-anchor": "middle", class: "dialnum" }, "0");
  g.append(arc, num, svg("text", { x: 95, y: 126, "text-anchor": "middle", class: "diallabel" }, "out of 100"));
  const wrap = el("div", { class: "dialwrap tone-" + tone }, g);
  const watch = new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return;
    arc.style.strokeDashoffset = arc.dataset.v;
    countUp(num, score, (v) => String(Math.round(v)));
    watch.disconnect();
  });
  watch.observe(wrap);
  return wrap;
}

function signalCard(s) {
  return reveal(el("div", { class: "card signal tone-" + s.tone },
    el("div", { class: "shead" }, el("span", { class: "sico" }, icon(s.ic)), el("span", { class: "sname", text: s.label }),
      el("span", { class: "sscore", text: s.score == null ? "–" : s.score + "" })),
    el("div", { class: "sval", text: s.value }),
    el("div", { class: "smeter" }, el("i", { "data-w": (s.score || 0) + "%" })),
    el("p", { class: "snote", text: s.note })));
}

/** The whole page: verdict, the live count, six signals, what to do next, the globe. */
export function statusView(d, state) {
  const h = health(d);
  const k = Object.fromEntries(d.kpis.map((x) => [x.key, x]));
  const now = state.live ? state.live.now : (d.realtime || {}).total || 0;
  const today = d.daily[d.daily.length - 1] || { visitors: 0 };
  const week = d.daily.slice(-7).reduce((a, r) => a + r.visitors, 0);
  const peak = d.daily.reduce((m, r) => (r.visitors > m.visitors ? r : m), d.daily[0]);
  const topCountry = d.lists.countries[0];

  const verdict = el("section", { class: "verdict card tone-" + h.tone },
    dial(h.score, h.tone),
    el("div", { class: "vtext" },
      el("div", { class: "eyebrow", text: "Portfolio status · " + d.days + " days" }),
      el("h1", { text: h.band }),
      el("p", { text: h.headline }),
      el("div", { class: "vchips" },
        el("a", { class: "chip live-chip" + (now ? " on" : ""), href: "#/live" }, el("i"), now ? plural(now, "person", "people") + " on the site now" : "Nobody on the site right now"),
        el("span", { class: "chip" }, el("b", { text: count(today.visitors) }), " today"),
        el("span", { class: "chip" }, el("b", { text: count(week) }), " this week"),
        el("span", { class: "chip" }, el("b", { text: count(k.pageViews.value) }), " page views"),
        h.started != null ? el("span", { class: "chip", text: "Counting since " + dayLabel(d.countingSince, { day: "numeric", month: "long" }) }) : null)));

  const next = reveal(card(...cardHead("What to do next", "Worked out from the signals above."),
    el("div", { class: "todo" }, h.todo.map((t) => el("div", { class: "todoitem" },
      el("span", { class: "tico" }, icon(t.ic)),
      el("div", {}, el("b", { text: t.title }), el("p", { class: "sub", style: "margin:2px 0 0", text: t.body })))))), 80);

  const highlights = reveal(card(...cardHead("Highlights", "The best of this period."),
    el("div", { class: "actions" },
      el("div", { class: "action" }, el("div", { class: "n", text: count(peak.visitors) }), el("div", { class: "l", text: "Best day, " + dayLabel(peak.date) })),
      el("div", { class: "action" }, el("div", { class: "n", text: topCountry ? count(topCountry.value) : "0" }), el("div", { class: "l", text: topCountry ? "From " + topCountry.label : "No countries yet" })),
      el("div", { class: "action" }, el("div", { class: "n", text: count(d.lists.countries.length) }), el("div", { class: "l", text: "Countries reached" })),
      el("div", { class: "action" }, el("div", { class: "n", text: duration(k.avgTime.value) }), el("div", { class: "l", text: "Average per visitor" })))), 120);

  return [
    verdict,
    el("div", { class: "signals section" }, h.signals.map(signalCard)),
    el("div", { class: "grid section cols2" }, next, highlights),
    reveal(card(...cardHead("Where they are", "Drag to turn, scroll to zoom, hover a spike for the country. The lit half of the globe is where the sun is up now."),
      el("div", { class: "globe-stage" }, el("canvas", { class: "globe", "aria-label": "3D globe of visitor countries" }), el("div", { class: "globe-tip" })))),
  ];
}
