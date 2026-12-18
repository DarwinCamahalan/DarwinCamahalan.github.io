// Addresses, the project list, the country coordinates and the few derived lists pages share.

export const ENDPOINT = "https://script.google.com/macros/s/AKfycbzekOMBRcQ3nsR5I-NmJa-hBIeVjFQ1eUmN_iH1rPKmZf4QLG5DSnH06HKpk_Nx0F51/exec";
export const SITE = "https://darwincamahalan.github.io";
// Clarity project "Portfolio 2026", started 18 December 2026 with the counters reset.
export const CL = "https://clarity.microsoft.com/projects/view/zuzzuq6ez5/";
export const HOME = { lat: 14.6, lon: 121 };

export const PROJECTS = [
  ["apex-edi-board", "Apex EDI Board"], ["mentat", "Mentat"], ["project-manager-ai", "Project Manager AI"],
  ["casting-agency-platform", "Casting Agency Platform"], ["contractspace", "ContractSpace"], ["zocora", "Zocora"],
  ["nstw-app", "NSTW App"], ["agrihub", "AgriHub"], ["assistme", "AssistMe"], ["local-notetaker", "Local Notetaker"],
  ["book-summary", "Book Summary"], ["coffee-marketplace", "Coffee Marketplace"], ["casino-offer-ai-researcher", "Casino Offer AI Researcher"],
];

export const ROUTES = [
  ["status", "Status", "status"], ["live", "Live", "live"], ["overview", "Overview", "overview"],
  ["traffic", "Traffic", "traffic"], ["audience", "Audience", "audience"], ["sources", "Sources", "sources"],
  ["behaviour", "Behaviour", "star"], ["projects", "Projects", "projects"], ["recordings", "Recordings", "recordings"],
  ["proof", "Proof and media", "proof"], ["reports", "Reports", "reports"],
];
export const GROUPS = [
  ["Monitor", ["status", "live"]],
  ["Analyse", ["overview", "traffic", "audience", "sources", "behaviour"]],
  ["Content", ["projects", "recordings", "proof"]],
  ["Share", ["reports"]],
];

export const viewsOf = (d, slug) => {
  const p = d.lists.pages.find((r) => r.detail && r.detail.indexOf("/" + slug) >= 0);
  return p ? p.value : 0;
};
export const projectRows = (d) =>
  PROJECTS.map(([slug, name]) => ({ slug, name, views: viewsOf(d, slug) })).sort((a, b) => b.views - a.views);

export const GEO = {
  "United States": [39, -98], Philippines: [12.9, 122], "United Kingdom": [54, -2], Canada: [56, -106],
  Australia: [-25, 134], India: [21, 78], Germany: [51, 10], France: [46, 2], Singapore: [1.35, 103.8],
  Japan: [36, 138], Netherlands: [52, 5], Ireland: [53, -8], Spain: [40, -4], Italy: [42, 12], Brazil: [-10, -52],
  Mexico: [23, -102], China: [35, 103], "Hong Kong": [22.3, 114.2], Taiwan: [23.7, 121], "South Korea": [36, 128],
  Indonesia: [-2, 118], Malaysia: [4, 102], Thailand: [15, 101], Vietnam: [16, 106], "United Arab Emirates": [24, 54],
  "Saudi Arabia": [24, 45], Pakistan: [30, 70], Bangladesh: [24, 90], Nigeria: [9, 8], "South Africa": [-29, 24],
  Egypt: [27, 30], Poland: [52, 20], Sweden: [62, 15], Norway: [61, 9], Denmark: [56, 10], Finland: [64, 26],
  Switzerland: [47, 8], Austria: [47.5, 14], Belgium: [50.5, 4.5], Portugal: [39.5, -8], Ukraine: [49, 32],
  Russia: [60, 100], Türkiye: [39, 35], Turkey: [39, 35], Israel: [31, 35], Argentina: [-34, -64], Chile: [-30, -71],
  Colombia: [4, -72], "New Zealand": [-41, 174], Romania: [46, 25], Czechia: [49.8, 15.5], Greece: [39, 22],
  Kenya: [0, 38], "Sri Lanka": [7.8, 80.7], Nepal: [28, 84], Hungary: [47, 19.5], Bulgaria: [42.7, 25.5],
  Serbia: [44, 21], Croatia: [45.2, 15.5], Lithuania: [55.2, 23.9], Latvia: [56.9, 24.6], Estonia: [58.6, 25],
  Morocco: [32, -6], Ghana: [8, -1], Ethiopia: [9, 40], Tanzania: [-6, 35], Peru: [-10, -76], Venezuela: [7, -66],
  Ecuador: [-1.5, -78], Uruguay: [-33, -56], Jordan: [31, 36], Lebanon: [33.9, 35.5], Qatar: [25.3, 51.2],
  Kuwait: [29.3, 47.7], Bahrain: [26, 50.5], Oman: [21, 57], Cambodia: [12.5, 105], Myanmar: [21, 96],
  "Puerto Rico": [18.2, -66.5], Iceland: [65, -18], Luxembourg: [49.8, 6.1], Slovakia: [48.7, 19.5], Slovenia: [46.1, 14.8],
};

export const pointsFor = (d) =>
  (d.lists && d.lists.countries ? d.lists.countries : d.countries || [])
    .filter((c) => GEO[c.label])
    .map((c) => ({ lat: GEO[c.label][0], lon: GEO[c.label][1], value: c.value, label: c.label }));
