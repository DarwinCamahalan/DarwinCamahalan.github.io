// Numbers, durations and dates, written the way the rest of the site writes them.

const whole = new Intl.NumberFormat("en-GB");
const compact = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });

export const count = (v) => (v >= 10000 ? compact.format(v) : whole.format(Math.round(v || 0)));
export const duration = (s) => {
  s = Math.round(s || 0);
  if (s < 60) return s + "s";
  const m = Math.floor(s / 60);
  if (m < 60) return m + "m " + String(s % 60).padStart(2, "0") + "s";
  return Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m";
};
export const percent = (v) => Math.round((v || 0) * 100) + "%";
export const FORMAT = { count, duration, percent };

export const dayLabel = (iso, opts) =>
  new Date(iso + "T12:00:00").toLocaleDateString("en-GB", opts || { day: "numeric", month: "short" });

export const ago = (t) => {
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return s + "s ago";
  const m = Math.round(s / 60);
  return m < 60 ? m + " min ago" : Math.round(m / 60) + "h ago";
};

/** The change against the period before, as a sentence rather than a bare number. */
export function delta(value, previous, format, days) {
  const span = "previous " + days + " days";
  if (!value && !previous) return { text: "None in this or the " + span, tone: "" };
  if (!previous) return { text: "New this period", tone: "up" };
  if (format === "percent") {
    const pts = Math.round((value - previous) * 100);
    if (!pts) return { text: "Same as " + span, tone: "" };
    return { text: (pts > 0 ? "▲ " : "▼ ") + Math.abs(pts) + " pts vs " + span, tone: pts > 0 ? "up" : "down" };
  }
  const pct = Math.round(((value - previous) / previous) * 100);
  if (!pct) return { text: "Same as " + span, tone: "" };
  return { text: (pct > 0 ? "▲ " : "▼ ") + Math.abs(pct) + "% vs " + span, tone: pct > 0 ? "up" : "down" };
}

export const plural = (n, one, many) => count(n) + " " + (n === 1 ? one : many || one + "s");
