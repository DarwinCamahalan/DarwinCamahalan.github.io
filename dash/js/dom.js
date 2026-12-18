// Element builders, icons and the entrance animations.
// Text always goes in as text nodes: sources, cities and tagged links are written by visitors.

const NS = "http://www.w3.org/2000/svg";
export const COLORS = ["#ff5b2e", "#5aa9ff", "#a78bfa", "#2dd4bf", "#ffb199", "#f5c451", "#6c7689", "#ff8fab"];
export const $ = (id) => document.getElementById(id);

export function el(tag, props, ...children) {
  const n = document.createElement(tag);
  Object.entries(props || {}).forEach(([k, v]) => {
    if (v == null || v === false) return;
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k === "style") n.style.cssText = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  });
  children.flat(Infinity).forEach((c) => c != null && n.append(c instanceof Node ? c : document.createTextNode(String(c))));
  return n;
}

export function svg(tag, attrs, ...children) {
  const n = document.createElementNS(NS, tag);
  Object.entries(attrs || {}).forEach(([k, v]) => v != null && n.setAttribute(k, v));
  children.flat(Infinity).forEach((c) => c != null && n.append(c instanceof Node ? c : document.createTextNode(String(c))));
  return n;
}

export const ICON = {
  status: '<path d="M3 12h4l2.5-7 4 14 2.5-7h5"/>',
  live: '<circle cx="12" cy="12" r="3"/><path d="M6.5 6.5a7.8 7.8 0 0 0 0 11M17.5 6.5a7.8 7.8 0 0 1 0 11M3.5 3.5a12 12 0 0 0 0 17M20.5 3.5a12 12 0 0 1 0 17"/>',
  overview: '<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>',
  traffic: '<path d="M3 17l6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
  audience: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  sources: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.3 11l7.4-4M8.3 13l7.4 4"/>',
  projects: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8M12 18v3"/>',
  recordings: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>',
  proof: '<path d="M4 5h16v11H4zM8 20h8"/><path d="M9 10l2 2 4-4"/>',
  reports: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h6"/>',
  ext: '<path d="M7 17L17 7M9 7h8v8"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 20h8"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.3 2"/>',
  bot: '<rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4v4M8.5 13h.01M15.5 13h.01M9 16.5h6"/>',
  hand: '<path d="M8 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5V4.5a1.5 1.5 0 0 1 3 0V11m0-1V6.5a1.5 1.5 0 0 1 3 0V13"/><path d="M8 11V9.5a1.5 1.5 0 0 0-3 0V14c0 4 2.8 6.5 6.5 6.5S18 18.6 18 14.5V13"/>',
  send: '<path d="M21 3L3 10.5l7.5 3L14 21z"/><path d="M10.5 13.5L21 3"/>',
  tag: '<path d="M3 11V4h7l10 10-7 7z"/><circle cx="7.5" cy="7.5" r="1.3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14"/>',
  warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16 10"/>',
  bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
};
export const icon = (name) => {
  const n = svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" });
  n.innerHTML = ICON[name] || "";
  return n;
};

export const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function countUp(node, value, format) {
  if (reduce) { node.textContent = format(value); return; }
  const t0 = performance.now(), dur = 1000;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    node.textContent = format(value * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const io = new IntersectionObserver((entries) => entries.forEach((en) => {
  if (!en.isIntersecting) return;
  en.target.classList.add("in");
  en.target.querySelectorAll("[data-w]").forEach((b) => (b.style.width = b.dataset.w));
  en.target.querySelectorAll("[data-draw]").forEach((p) => {
    p.style.transition = "stroke-dashoffset 1.6s cubic-bezier(.2,.7,.2,1)";
    p.style.strokeDashoffset = "0";
  });
  io.unobserve(en.target);
}), { threshold: 0.1 });

export function reveal(node, delay) {
  node.classList.add("reveal");
  if (delay) node.style.transitionDelay = delay + "ms";
  io.observe(node);
  return node;
}

export function prepDraw(path) {
  const len = path.getTotalLength ? path.getTotalLength() : 1000;
  path.style.strokeDasharray = len;
  path.style.strokeDashoffset = len;
  path.dataset.draw = "1";
}

/** One floating tooltip per host element. */
export function tipFor(host) {
  const t = el("div", { class: "tip" });
  host.append(t);
  return t;
}

export const card = (...children) => el("section", { class: "card" }, children);
export const cardHead = (title, sub) => [el("h2", { text: title }), sub ? el("p", { class: "sub", text: sub }) : null];
