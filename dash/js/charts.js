// Every chart on the dashboard. Each returns a finished element, animated on first sight.
import { el, svg, reveal, prepDraw, tipFor, COLORS, countUp, card, cardHead } from "./dom.js";
import { count, duration, dayLabel, delta, FORMAT } from "./format.js";

/** Line and area of one daily metric, with its 7-day average and a hover crosshair. */
export function trend(d, metric, onMetric) {
  const series = d.daily.map((r) => r[metric]);
  const W = 820, H = 270, P = { l: 36, r: 12, t: 14, b: 26 };
  const max = Math.max(4, ...series) * 1.12, n = series.length;
  const x = (i) => P.l + (i / Math.max(1, n - 1)) * (W - P.l - P.r);
  const y = (v) => H - P.b - (v / max) * (H - P.t - P.b);
  const avg = series.map((_, i) => {
    const s = series.slice(Math.max(0, i - 6), i + 1);
    return s.reduce((a, b) => a + b, 0) / s.length;
  });
  const line = (arr) => arr.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1)).join(" ");
  const host = el("div", { style: "position:relative" });
  const g = svg("svg", { viewBox: "0 0 " + W + " " + H, width: "100%", role: "img", "aria-label": "Daily " + metric });
  g.append(svg("defs", {}, svg("linearGradient", { id: "ga", x1: 0, y1: 0, x2: 0, y2: 1 },
    svg("stop", { offset: "0", "stop-color": "#ff5b2e", "stop-opacity": ".5" }),
    svg("stop", { offset: "1", "stop-color": "#ff5b2e", "stop-opacity": "0" }))));
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i;
    g.append(svg("line", { x1: P.l, x2: W - P.r, y1: y(v), y2: y(v), stroke: "#182031" }),
      svg("text", { x: P.l - 6, y: y(v) + 4, "text-anchor": "end" }, count(v)));
  }
  const step = Math.max(1, Math.ceil(n / 7));
  d.daily.forEach((r, i) => {
    if (i % step === 0 || i === n - 1) g.append(svg("text", { x: x(i), y: H - 6, "text-anchor": "middle" }, dayLabel(r.date)));
  });
  g.append(svg("path", { d: line(series) + " L" + x(n - 1) + " " + y(0) + " L" + x(0) + " " + y(0) + " Z", fill: "url(#ga)", opacity: ".9" }));
  const main = svg("path", { d: line(series), fill: "none", stroke: "#ff5b2e", "stroke-width": 2.4, "stroke-linejoin": "round" });
  const ma = svg("path", { d: line(avg), fill: "none", stroke: "#5aa9ff", "stroke-width": 2, "stroke-dasharray": "5 5", opacity: ".9" });
  prepDraw(main);
  g.append(main, ma);
  const cross = svg("line", { y1: P.t, y2: H - P.b, stroke: "#fff", "stroke-opacity": ".25", opacity: 0 });
  const dot = svg("circle", { r: 5, fill: "#ff5b2e", stroke: "#fff", "stroke-width": 2, opacity: 0 });
  g.append(cross, dot);
  host.append(g);
  const tip = tipFor(host);
  g.addEventListener("pointermove", (e) => {
    const rect = g.getBoundingClientRect(), px = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.max(0, Math.min(n - 1, Math.round(((px - P.l) / (W - P.l - P.r)) * (n - 1))));
    cross.setAttribute("x1", x(i)); cross.setAttribute("x2", x(i)); cross.setAttribute("opacity", 1);
    dot.setAttribute("cx", x(i)); dot.setAttribute("cy", y(series[i])); dot.setAttribute("opacity", 1);
    tip.replaceChildren(
      el("b", { text: dayLabel(d.daily[i].date, { weekday: "short", day: "numeric", month: "short" }) }),
      el("div", { text: count(series[i]) + (metric === "visitors" ? " visitors" : " page views") }),
      el("div", { text: "7-day average " + Math.round(avg[i] * 10) / 10 }));
    tip.style.opacity = 1;
    tip.style.left = Math.min(rect.width - 160, (x(i) / W) * rect.width + 12) + "px";
    tip.style.top = "10px";
  });
  g.addEventListener("pointerleave", () => {
    cross.setAttribute("opacity", 0); dot.setAttribute("opacity", 0); tip.style.opacity = 0;
  });
  const seg = el("div", { class: "seg" }, ["visitors", "pageViews"].map((k) =>
    el("button", { "aria-pressed": String(k === metric), text: k === "visitors" ? "Visitors" : "Page views", onclick: () => onMetric(k) })));
  return reveal(card(seg, ...cardHead("Traffic over time", "Solid line is each day, dashed line is the 7-day average."), host));
}

/** One square per day, Monday at the top. */
export function calendar(d) {
  const max = Math.max(1, ...d.daily.map((r) => r.visitors));
  const first = new Date(d.daily[0].date + "T12:00:00").getDay();
  const cells = [];
  for (let i = 0; i < (first + 6) % 7; i++) cells.push(el("i", { style: "visibility:hidden" }));
  d.daily.forEach((r) => cells.push(el("i", {
    title: dayLabel(r.date, { weekday: "short", day: "numeric", month: "short" }) + ": " + r.visitors + " visitors",
    style: "background:" + (r.visitors ? "rgba(255,91,46," + (0.22 + 0.78 * (r.visitors / max)).toFixed(2) + ")" : ""),
  })));
  return reveal(card(...cardHead("Day by day", "Each square is a day, Monday at the top. Brighter means more visitors."),
    el("div", { class: "heat" }, cells)), 60);
}

export function donut(title, sub, rows, empty) {
  const sum = rows.reduce((a, r) => a + r.value, 0);
  if (!sum) return reveal(card(...cardHead(title, sub), el("p", { class: "empty", text: empty || "Nothing yet." })), 50);
  const total = sum, R = 52, C = 2 * Math.PI * R;
  const g = svg("svg", { viewBox: "0 0 140 140", width: 150, height: 150, role: "img", "aria-label": title });
  g.append(svg("circle", { cx: 70, cy: 70, r: R, fill: "none", stroke: "rgba(255,255,255,.06)", "stroke-width": 16 }));
  let offset = 0;
  rows.forEach((r, i) => {
    const len = (r.value / total) * C;
    const arc = svg("circle", {
      cx: 70, cy: 70, r: R, fill: "none", stroke: COLORS[i % COLORS.length], "stroke-width": 16,
      "stroke-dasharray": "0 " + C, "stroke-dashoffset": -offset, transform: "rotate(-90 70 70)",
    });
    arc.style.transition = "stroke-dasharray 1.2s cubic-bezier(.2,.7,.2,1) " + i * 80 + "ms";
    arc.dataset.len = len + " " + (C - len);
    g.append(arc);
    offset += len;
  });
  g.append(svg("text", { x: 70, y: 68, "text-anchor": "middle", style: "font-size:22px;font-weight:700;fill:#eef1f6" }, count(total)),
    svg("text", { x: 70, y: 84, "text-anchor": "middle" }, "total"));
  const legend = el("div", { class: "legend" }, rows.map((r, i) => el("div", {},
    el("i", { style: "background:" + COLORS[i % COLORS.length] }),
    el("span", { text: r.label }),
    el("b", { text: Math.round((r.value / total) * 100) + "%" }))));
  const node = card(...cardHead(title, sub), el("div", { class: "donut-wrap" }, g, legend));
  const watch = new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return;
    g.querySelectorAll("circle[data-len]").forEach((c) => c.setAttribute("stroke-dasharray", c.dataset.len));
    watch.disconnect();
  });
  watch.observe(node);
  return reveal(node, 50);
}

export function barList(title, sub, rows, empty) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const body = rows.length ? rows.map((r) => el("div", { class: "row" },
    el("div", { class: "t" }, el("span", { text: r.label }), el("b", { text: count(r.value) })),
    r.detail ? el("small", { text: r.detail }) : null,
    el("div", { class: "bar" }, el("i", { "data-w": Math.max(2, (r.value / max) * 100) + "%" }))))
    : [el("p", { class: "empty", text: empty || "Nothing yet." })];
  return reveal(card(...cardHead(title, sub), el("div", { class: "rows" }, body)), 40);
}

export function funnel(d) {
  const k = Object.fromEntries(d.kpis.map((x) => [x.key, x.value]));
  const a = Object.fromEntries(d.actions.map((x) => [x.name, x.people]));
  const engaged = Math.round(k.sessions * k.engagement);
  const reached = (a.resume_download || 0) + (a.linkedin_click || 0) + (a.github_click || 0) + (a.email_click || 0) + (a.contact_form_sent || 0);
  const steps = [["Visits", k.sessions], ["Engaged visits", engaged], ["Reached out or downloaded", Math.min(reached, engaged)]];
  const top = Math.max(1, steps[0][1]);
  return reveal(card(...cardHead("From visit to contact", "How many visits go on to read, click out or get in touch."),
    el("div", { class: "funnel" }, steps.map(([label, v], i) => el("div", { class: "step" },
      el("div", { class: "fill", "data-w": Math.max(3, (v / top) * 100) + "%", style: "transition-delay:" + i * 160 + "ms" }),
      el("div", { class: "txt" }, el("span", { text: label }), el("b", { text: count(v) })))))), 90);
}

export function gauge(label, value, color) {
  const R = 42, C = Math.PI * R, v = Math.max(0, Math.min(1, value || 0));
  const g = svg("svg", { viewBox: "0 0 100 62" });
  g.append(svg("path", { d: "M8 54 A42 42 0 0 1 92 54", fill: "none", stroke: "rgba(255,255,255,.08)", "stroke-width": 9, "stroke-linecap": "round" }));
  const p = svg("path", { d: "M8 54 A42 42 0 0 1 92 54", fill: "none", stroke: color, "stroke-width": 9, "stroke-linecap": "round", "stroke-dasharray": C, "stroke-dashoffset": C });
  p.dataset.v = C * (1 - v);
  g.append(p, svg("text", { x: 50, y: 50, "text-anchor": "middle", class: "gv" }, value == null ? "–" : Math.round(v * 100) + "%"));
  const wrap = el("div", { class: "gauge" }, g, el("div", { class: "gl", text: label }));
  p.style.transition = "stroke-dashoffset 1.4s cubic-bezier(.2,.7,.2,1)";
  const watch = new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return;
    p.style.strokeDashoffset = p.dataset.v;
    watch.disconnect();
  });
  watch.observe(wrap);
  return wrap;
}

export function quality(d) {
  const cl = d.clarity || {}, k = Object.fromEntries(d.kpis.map((x) => [x.key, x.value]));
  const human = (d.actions.find((a) => a.name === "human_visit") || {}).count;
  const tagged = (d.actions.find((a) => a.name === "visit_source") || {}).count;
  const real = tagged ? Math.min(1, human / tagged) : null;
  const botShare = cl.sessions ? cl.bots / cl.sessions : null;
  return reveal(card(...cardHead("Traffic quality", "Real input means a mouse move, scroll, touch or key press."),
    el("div", { class: "gauges" },
      gauge("Engaged visits", k.engagement, "#19c37d"),
      gauge("Visits with real input", real, "#5aa9ff"),
      gauge("Bots in Clarity", botShare, "#ff5d6c"))), 130);
}

export function actions(d) {
  return reveal(card(...cardHead("What visitors did", "Actions in the last " + d.days + " days, against the " + d.days + " days before."),
    el("div", { class: "actions" }, d.actions.map((a) => {
      const dl = delta(a.count, a.previous, "count", d.days);
      return el("div", { class: "action" },
        el("div", { class: "n", "data-n": a.count, text: "0" }),
        el("div", { class: "l", text: a.label }),
        el("div", { class: "delta " + dl.tone, text: a.people ? a.people + (a.people === 1 ? " person" : " people") : dl.text }));
    }))));
}

export function clarityCard(d) {
  const c = d.clarity || {};
  const ok = c.connected && !c.error;
  const tiles = ok ? [
    ["Sessions", c.sessions], ["Bot sessions", c.bots], ["People", c.users],
    ["Pages per visit", c.pagesPerSession == null ? null : Math.round(c.pagesPerSession * 10) / 10],
    ["Scroll depth", c.scrollDepth == null ? null : Math.round(c.scrollDepth) + "%"],
    ["Active time", c.activeTime == null ? null : duration(c.activeTime)],
    ["Rage clicks", c.rageClicks == null ? null : Math.round(c.rageClicks * 10) / 10 + "%"],
    ["Dead clicks", c.deadClicks == null ? null : Math.round(c.deadClicks * 10) / 10 + "%"],
  ] : [];
  const why = ok ? "Last " + c.days + " days, bots listed separately."
    : c.error ? "Clarity said: " + c.error
      : "Clarity is recording on the site, but this page is not reading it yet. It needs an API token from the new project, and Clarity only hands one out once the project has had its first session.";
  return reveal(card(...cardHead("Behaviour from Clarity", why),
    tiles.length ? el("div", { class: "actions" }, tiles.map(([l, v]) => el("div", { class: "action" },
      el("div", { class: "n", text: v == null ? "–" : typeof v === "number" ? count(v) : v }),
      el("div", { class: "l", text: l })))) : null));
}

export function kpis(d) {
  const series = { visitors: d.daily.map((r) => r.visitors), pageViews: d.daily.map((r) => r.pageViews) };
  return el("div", { class: "grid kpis" }, d.kpis.map((k, i) => {
    const dl = delta(k.value, k.previous, k.format, d.days);
    const s = series[k.key] || series[k.key === "newVisitors" || k.key === "sessions" ? "visitors" : "pageViews"];
    const val = el("div", { class: "val", text: "0" });
    countUp(val, k.value, FORMAT[k.format]);
    let spark = null;
    if (s) {
      const W = 120, H = 34, m = Math.max(1, ...s);
      const pts = s.map((v, j) => (j * W) / Math.max(1, s.length - 1) + "," + (H - 3 - (v / m) * (H - 8))).join(" ");
      spark = svg("svg", { class: "spark", viewBox: "0 0 120 34", preserveAspectRatio: "none" },
        svg("polyline", { points: pts, fill: "none", stroke: COLORS[i % COLORS.length], "stroke-width": 2, "stroke-linejoin": "round", "vector-effect": "non-scaling-stroke" }));
    }
    return reveal(el("div", { class: "card kpi" },
      el("div", { class: "label", text: k.label }), val,
      el("div", { class: "delta " + dl.tone, text: dl.text }), spark), i * 50);
  }));
}

/** A bar chart drawn as plain elements, for lists that are really a scale (hours, weekdays). */
export function columns(title, sub, rows, format, empty) {
  const max = Math.max(...rows.map((r) => r.value));
  if (!max) return reveal(card(...cardHead(title, sub), el("p", { class: "empty", text: empty || "Nothing yet." })), 60);
  return reveal(card(...cardHead(title, sub),
    el("div", { class: "cols-chart" }, rows.map((r) => el("div", { class: "colwrap", title: r.label + ": " + (format ? format(r.value) : r.value) },
      el("div", { class: "col" }, el("i", { "data-w": "100%", style: "height:" + Math.max(3, (r.value / max) * 100) + "%" })),
      el("span", { class: "collabel", text: r.short || r.label }))))), 60);
}
