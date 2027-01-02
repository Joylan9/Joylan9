// Generates live, self-hosted stat cards from public GitHub data.
// Usage: node scripts/build-stats.mjs [outDir=dist]
//   GITHUB_TOKEN  optional, raises API rate limits
//   PROFILE_TOKEN optional fine-grained PAT (read-only "Metadata" on all repos) -> private repos count
//                 toward repo totals and languages. Private repo names are never rendered.
import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { SKY, dataUri, rng, svg, text } from "./theme.mjs";

const USER = process.env.PROFILE_USER || "Joylan9";
const OUT = process.argv[2] || "dist";
const CACHE = process.env.STATS_CACHE; // local dev: reuse fetched data

// Build/scaffold/vendored languages that would misrepresent what is actually written by hand.
const NOISE = new Set(["Roff", "Meson", "Batchfile", "PowerShell", "CMake", "Makefile", "Dockerfile", "Shell",
  "Cython", "Fortran", "Cuda", "Go Template", "Jinja", "Lua", "C", "C++", "Objective-C", "Swift", "Kotlin", "Procfile"]);

/* ---------------------------------------------------------------- data */
const headers = { "User-Agent": `${USER}-profile-stats`, Accept: "application/vnd.github+json" };
const TOKEN = process.env.PROFILE_TOKEN || process.env.GITHUB_TOKEN;
if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;

async function get(url, json = true) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(url, { headers: json ? headers : { "User-Agent": headers["User-Agent"] } });
    if (r.ok) return json ? r.json() : r.text();
    if (i === 2) throw new Error(`${r.status} ${url}`);
    await new Promise((res) => setTimeout(res, 1500 * (i + 1)));
  }
}

// The public contributions page includes private contributions when the user opted in.
async function calendar(from, to) {
  const q = from ? `?from=${from}&to=${to}` : "";
  const html = await get(`https://github.com/users/${USER}/contributions${q}`, false);
  const counts = {};
  for (const m of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const n = m[2].match(/^(\d[\d,]*) contribution/);
    counts[m[1]] = n ? Number(n[1].replace(/,/g, "")) : 0;
  }
  const days = [];
  for (const m of html.matchAll(/<td[^>]*ContributionCalendar-day[^>]*>/g)) {
    const date = m[0].match(/data-date="([^"]+)"/)?.[1], id = m[0].match(/id="([^"]+)"/)?.[1];
    if (date) days.push({ date, count: counts[id] ?? 0 });
  }
  if (!days.length) throw new Error("Could not parse contribution calendar");
  return days.sort((a, b) => a.date.localeCompare(b.date));
}

async function fetchData() {
  if (CACHE && existsSync(CACHE)) return JSON.parse(readFileSync(CACHE, "utf8"));
  const user = await get(`https://api.github.com/users/${USER}`);
  // With a personal token, /user/repos also returns private repos; otherwise public only.
  const list = process.env.PROFILE_TOKEN
    ? (p) => `https://api.github.com/user/repos?per_page=100&page=${p}&affiliation=owner&visibility=all`
    : (p) => `https://api.github.com/users/${USER}/repos?per_page=100&page=${p}&type=owner`;
  const repos = [];
  for (let p = 1; ; p++) {
    const page = await get(list(p));
    repos.push(...page.filter((r) => !r.fork));
    if (page.length < 100) break;
  }
  for (const r of repos) r.languages = await get(r.languages_url);
  const prs = (await get(`https://api.github.com/search/issues?q=author:${USER}+type:pr&per_page=1`)).total_count;
  const issues = (await get(`https://api.github.com/search/issues?q=author:${USER}+type:issue&per_page=1`)).total_count;
  const lastYear = await calendar();
  const allDays = [];
  const start = new Date(user.created_at).getUTCFullYear(), now = new Date().getUTCFullYear();
  for (let y = start; y <= now; y++) allDays.push(...(await calendar(`${y}-01-01`, `${y}-12-31`)));
  const data = { user, repos, prs, issues, lastYear, allDays, generated: new Date().toISOString() };
  if (CACHE) writeFileSync(CACHE, JSON.stringify(data));
  return data;
}

/* --------------------------------------------------------------- stats */
function compute({ user, repos, prs, issues, lastYear, allDays, generated }) {
  const today = generated.slice(0, 10);
  const days = [...new Map(allDays.map((d) => [d.date, d])).values()].filter((d) => d.date <= today).sort((a, b) => a.date.localeCompare(b.date));
  let longest = 0, run = 0;
  for (const d of days) { run = d.count > 0 ? run + 1 : 0; longest = Math.max(longest, run); }
  let i = days.length - 1, current = 0;
  if (i >= 0 && days[i].count === 0) i--; // today not counted yet doesn't break the streak
  for (; i >= 0 && days[i].count > 0; i--) current++;
  const langTotals = {};
  for (const r of repos) {
    const entries = Object.entries(r.languages || {}).filter(([l]) => !NOISE.has(l));
    const sum = entries.reduce((a, [, b]) => a + b, 0);
    for (const [l, b] of entries) langTotals[l] = (langTotals[l] || 0) + b / sum;
  }
  const langSum = Object.values(langTotals).reduce((a, b) => a + b, 0) || 1;
  const langs = Object.entries(langTotals).map(([name, v]) => ({ name, pct: (v / langSum) * 100 }))
    .sort((a, b) => b.pct - a.pct);
  const ly = lastYear.filter((d) => d.date <= today);
  return {
    lastYear: ly, yearTotal: ly.reduce((a, d) => a + d.count, 0),
    allTime: days.reduce((a, d) => a + d.count, 0), current, longest,
    bestDay: Math.max(0, ...ly.map((d) => d.count)),
    activeDays: ly.filter((d) => d.count > 0).length,
    stars: repos.reduce((a, r) => a + r.stargazers_count, 0),
    forks: repos.reduce((a, r) => a + r.forks_count, 0),
    repoCount: repos.length, privateCount: repos.filter((r) => r.private).length, followers: user.followers, prs, issues,
    since: new Date(user.created_at).getUTCFullYear(),
    langs, repos, generated,
  };
}

const fmt = (n) => Number(n).toLocaleString("en-US");
// Weekly buckets (Sunday-start columns, like GitHub's grid).
function weeks(days) {
  const out = [];
  for (const d of days) {
    const dow = new Date(d.date + "T00:00:00Z").getUTCDay();
    if (!out.length || dow === 0) out.push([]);
    out[out.length - 1][dow] = d;
  }
  return out;
}

/* -------------------------------------------------------------- render */
// Cards are drawn 1200 wide with large type so they stay readable when a phone shrinks them to about 350px.
const { night, cloud, sun, rose } = SKY;
const W = 1200, M = 64;
const bold = (t, x, y, size, o = {}) => text(t, x, y, { face: "bold", size, ...o });
const title = (t, x, y, size, o = {}) => text(t, x, y, { face: "title", size, track: -0.015, ...o });
const STILL = "@media (prefers-reduced-motion:reduce){*{animation:none!important}}";

// The year as a city above the clouds: one tower per active day, taller for busier days.
function skyline(s) {
  const H = 760, wk = weeks(s.lastYear), max = Math.max(1, ...s.lastYear.map((d) => d.count)), r = rng(11);
  const STEP = 19, S = 15, DX = 8, DY = 6, X0 = (W - (wk.length * STEP + 6 * DX)) / 2, BASE = 668;
  const defs = [1, 2, 3].map((k) => { // three window patterns, so lit rooms do not repeat in rows
    let w = ""; for (let y = 0; y < 12; y++) for (let x = 0; x < 3; x++) { const q = r(); if (q > 0.42) w += `<rect x="${2 + x * 4.3}" y="${4 + y * 9}" width="2.6" height="4.6" fill="${q > 0.9 ? cloud : sun}" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`; }
    return `<pattern id="w${k}" width="15" height="108" patternUnits="userSpaceOnUse">${w}</pattern>`; }).join("");
  let city = "";
  for (let d = 0; d < 7; d++) { const back = 6 - d; let row = "";
    for (let w = 0; w < wk.length; w++) { const day = wk[w][d]; if (!day?.count) continue;
      const x = X0 + w * STEP + back * DX, base = BASE - back * DY, h = 54 + Math.sqrt(day.count / max) * 300, y = base - h;
      row += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path d="M${S} 0l${DX} ${-DY}v${(h).toFixed(1)}l${-DX} ${DY}z" fill="#1A1440"/><path d="M0 0h${S}l${DX} ${-DY}h${-S}z" fill="${rose}"/><rect width="${S}" height="${h.toFixed(1)}" fill="url(#face)"/><rect width="${S}" height="${h.toFixed(1)}" fill="url(#w${1 + ((w + d) % 3)})"/></g>`; }
    city += `<g>${row}</g>`; }
  const body = `<defs>${defs}<linearGradient id="face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B2C6B"/><stop offset="1" stop-color="#6E4684"/></linearGradient>
<linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${night}" stop-opacity=".7"/><stop offset="1" stop-color="${night}" stop-opacity="0"/></linearGradient>
<linearGradient id="mg" gradientUnits="userSpaceOnUse" x1="0" y1="${BASE - 110}" x2="0" y2="${BASE - 6}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#mg)"/></mask></defs>
<style>.c{animation:c 24s ease-in-out infinite alternate}@keyframes c{from{transform:translateX(-40px)}to{transform:translateX(40px)}}${STILL}</style>
<image width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" href="${dataUri("assets/sky/city-sky.webp")}"/>
<g mask="url(#m)">${city}</g>
<image class="c" x="-260" y="${H - 485}" width="1720" height="485" href="${dataUri("assets/sky/city-front.webp")}"/>
<rect width="${W}" height="260" fill="url(#top)"/>
${title(`${fmt(s.yearTotal)} contributions`, M, 128, 92)}${bold("Each tower is one active day in the last year", M + 4, 192, 45)}`;
  return svg(W, H, body, `${s.yearTotal} contributions in the last year, drawn as a city above the clouds`);
}

function overview(s) {
  const H = 700, n = (v, one, many = one + "s") => `${v === 1 ? one : many}`;
  const facts = [
    s.current >= 2 ? [s.current, "day streak now"] : [s.bestDay, "on my best day"],
    [s.longest, "day best streak"], [s.activeDays, `active ${n(s.activeDays, "day")}`],
    [s.allTime, `since ${s.since}`], [s.prs, `pull ${n(s.prs, "request")}`], [s.repoCount, n(s.repoCount, "repository", "repositories")],
  ];
  const cw = (W - M * 2) / 3;
  const cells = facts.map(([v, l], i) => { const x = M + (i % 3) * cw, y = 130 + Math.floor(i / 3) * 190;
    return title(fmt(v), x, y, 104, { fill: i === 0 ? sun : cloud }) + bold(l, x + 4, y + 56, 44); }).join("");
  const wk = weeks(s.lastYear).map((w) => w.reduce((a, d) => a + (d ? d.count : 0), 0)), max = Math.max(1, ...wk), X1 = W - M, Y0 = 620, Y1 = 450;
  const pts = wk.map((v, i) => [M + (i / Math.max(1, wk.length - 1)) * (X1 - M), Y0 - (v / max) * (Y0 - Y1)]);
  const line = pts.map(([x, y], i) => { if (!i) return `M${x.toFixed(1)} ${y.toFixed(1)}`; const [px, py] = pts[i - 1], c = ((px + x) / 2).toFixed(1); return `C${c} ${py.toFixed(1)} ${c} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; }).join("");
  const body = `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A1F4F"/><stop offset="1" stop-color="${night}"/></linearGradient>
<linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${rose}" stop-opacity=".5"/><stop offset="1" stop-color="${rose}" stop-opacity="0"/></linearGradient></defs>
<style>.d{stroke-dasharray:1;animation:d 3s cubic-bezier(.6,0,.2,1) both}@keyframes d{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}${STILL}</style>
<rect width="${W}" height="${H}" fill="url(#bg)"/>${cells}
<path d="${line}L${X1} ${Y0}L${M} ${Y0}Z" fill="url(#ar)"/><path d="${line}" pathLength="1" class="d" stroke="${rose}" stroke-width="5" stroke-linecap="round"/>
${bold("A year ago", M, 674, 44)}${bold("Contributions per week", W / 2, 674, 44, { anchor: "middle" })}${bold("Now", X1, 674, 44, { anchor: "end" })}`;
  return svg(W, H, body, `${s.yearTotal} contributions this year; current streak ${s.current} days; longest ${s.longest} days; ${s.allTime} since ${s.since}; ${s.prs} pull requests; ${s.repoCount} repositories`);
}

function languages(s) {
  const top = s.langs.filter((l) => l.pct >= 1).slice(0, 7), rest = 100 - top.reduce((a, l) => a + l.pct, 0);
  if (rest > 0.5) top.push({ name: "Other", pct: rest });
  const shades = [sun, rose, "#B96F9C", "#8A78C8", "#5E8FD0", "#5FB3D9", "#A9C7E8", "#77809F"], BW = W - M * 2, rows = Math.ceil(top.length / 2), H = 318 + rows * 76 + 20;
  let x = M; const bar = top.map((l, i) => { const w = (BW * l.pct) / 100, e = `<rect x="${x.toFixed(1)}" y="180" width="${Math.max(2, w - 4).toFixed(1)}" height="64" fill="${shades[i]}"/>`; x += w; return e; }).join("");
  const list = top.map((l, i) => { const cx = M + Math.floor(i / rows) * (BW / 2 + 20), y = 330 + (i % rows) * 76, pct = `${l.pct.toFixed(1)}%`;
    return `<circle cx="${cx + 13}" cy="${y - 14}" r="13" fill="${shades[i]}"/>` + bold(l.name, cx + 46, y, 46) + text(pct, cx + BW / 2 - 40, y, { size: 46, anchor: "end" }); }).join("");
  return svg(W, H, `<defs><clipPath id="b"><rect x="${M}" y="180" width="${BW}" height="64" rx="32"/></clipPath></defs><rect width="${W}" height="${H}" fill="${night}"/>${title("What I write it in", M, 120, 84)}<g clip-path="url(#b)">${bar}</g>${list}`,
    `Languages across my repositories: ${top.map((l) => `${l.name} ${l.pct.toFixed(1)}%`).join(", ")}`);
}

/* ---------------------------------------------------------------- main */
const data = await fetchData();
const s = compute(data);
mkdirSync(OUT, { recursive: true });
const out = { "overview.svg": overview(s), "skyline.svg": skyline(s), "languages.svg": languages(s) };
for (const [name, content] of Object.entries(out)) {
  writeFileSync(join(OUT, name), content);
  console.log(`${OUT}/${name}  ${(content.length / 1024).toFixed(1)} KB`);
}
console.log(`year=${s.yearTotal} all=${s.allTime} streak=${s.current}/${s.longest} prs=${s.prs} langs=${s.langs.slice(0, 5).map((l) => l.name).join(",")}`);
