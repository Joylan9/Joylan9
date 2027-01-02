// Fixed type laid over each flight. Writes dist/overlay/<name>.png, which scripts/sky/encode.py burns into the frames,
// so every device only has to play one plain image. Local only. Run: node scripts/build-films.mjs [name-prefix ...]
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT, SKY, dataUri, measure, svg, text } from "./theme.mjs";
import { TOOLS, tile } from "./tools.mjs";

const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const want = process.argv.slice(2);
const { night, cloud, sun } = SKY;

function overlay(name, W, H, body) {
  if (want.length && !want.some((w) => name.startsWith(w))) return;
  const dir = join(ROOT, "dist/overlay"), file = join(dir, `${name}.html`), profile = mkdtempSync(join(tmpdir(), "ov-"));
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, `<!doctype html><style>*{margin:0}svg{display:block}</style>${svg(W, H, body, name)}`);
  execFileSync(CHROME, ["--headless=new", "--hide-scrollbars", "--default-background-color=00000000", `--user-data-dir=${profile}`, `--window-size=${W},${H}`, `--screenshot=${join(dir, `${name}.png`)}`, `file:///${file.replaceAll("\\", "/")}`], { stdio: "ignore", timeout: 30000 });
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  console.log(`dist/overlay/${name}.png`);
}
// Shade behind the type, in the scene's own tone. stops = [[offset, alpha], ...]; dir "x" fades rightwards, "y" downwards.
const shade = (W, H, color, stops, dir = "x") => `<defs><linearGradient id="s" x1="0" y1="0" x2="${dir === "x" ? 1 : 0}" y2="${dir === "x" ? 0 : 1}">${stops.map(([o, a]) => `<stop offset="${o}" stop-color="${color}" stop-opacity="${a}"/>`).join("")}</linearGradient></defs><rect width="${W}" height="${H}" fill="url(#s)"/>`;

/* Dawn */
for (const tall of [false, true]) {
  const [W, H] = tall ? [1080, 1350] : [1920, 1080], m = tall ? 64 : 56, size = tall ? 44 : 30, top = m + size * 0.75;
  const t = (s, x, y, anchor) => text(s, x, y, { face: "bold", size, anchor }), avail = "Available for freelance work";
  const dot = (x, y) => `<circle cx="${x}" cy="${y - size * 0.33}" r="${size * 0.24}" fill="${sun}"/>`;
  overlay(tall ? "dawn-flight-tall" : "dawn-flight", W, H,
    shade(W, tall ? 420 : 250, night, [[0, 0.8], [tall ? 0.55 : 0.4, 0.66], [1, 0]], "y") + t("Full-stack developer", m, top) + t("AI agent engineer", m, top + size * 1.28) +
    (tall ? dot(m + size * 0.3, top + size * 2.56) + t(avail, m + size * 0.95, top + size * 2.56)
      : t("India", W / 2, top, "middle") + dot(W - m - measure(avail, { face: "bold", size }) - size * 0.75, top) + t(avail, W - m, top, "end")));
}

/* Morning: one statement with pictures set into the sentence */
function flow(tokens, x, y, width, size, lead, indent, fill) {
  let cx = x + indent, cy = y, out = "", defs = "", n = 0; const gap = size * 0.24, o = { face: "title", size };
  for (const tk of tokens) {
    const img = typeof tk === "object", w = img ? size * 1.5 : measure(tk, o);
    if (cx + w > x + width) { cx = x; cy += size * lead; }
    if (img) {
      const h = size * 0.86, top = cy - size * 0.76, id = `i${n++}`;
      defs += `<clipPath id="${id}"><rect x="${cx}" y="${top}" width="${w}" height="${h}" rx="${h * 0.22}"/></clipPath>`;
      out += `<image x="${cx}" y="${top}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})" href="${dataUri(`assets/shots/${tk.shot}.jpg`)}"/>`;
    } else out += text(tk, cx, cy, { ...o, fill });
    cx += w + gap;
  }
  return `<defs>${defs}</defs>${out}`;
}
const say = ["I", "build", { shot: "portfolio-3" }, "immersive", "sites,", { shot: "isha-2" }, "smart-home", "apps", "and", { shot: "sovir-1" }, "company", "platforms,", "from", "first", "sketch", "to", "launch."];
overlay("morning", 1600, 900, shade(1600, 900, "#FFF7EE", [[0, 0.62], [0.8, 0.5], [1, 0.2]]) + flow(say, 90, 186, 1420, 112, 1.19, 190, night));
overlay("morning-tall", 720, 900, shade(720, 900, "#FFF7EE", [[0, 0.58], [1, 0.58]], "y") + flow(say, 44, 150, 640, 84, 1.18, 90, night));

/* Noon */
overlay("noon", 1600, 700, shade(1600, 700, "#F2FAFF", [[0, 0.66], [0.6, 0.5], [1, 0]]) + text("Selected work", 84, 560, { face: "title", size: 210, fill: night, track: -0.02 }) + text("Three live sites. Open any of them.", 92, 634, { face: "bold", size: 40, fill: night }));
overlay("noon-tall", 720, 560, shade(720, 560, "#F2FAFF", [[0, 0.5], [1, 0.62]], "y") + text("Selected", 40, 300, { face: "title", size: 158, fill: night, track: -0.02 }) + text("work", 40, 436, { face: "title", size: 158, fill: night, track: -0.02 }) + text("Three live sites. Open any of them.", 44, 506, { face: "bold", size: 33, fill: night }));

/* Golden hour: six services, the active row steps down the list; the workflow runs along the bottom */
const SERVICES = ["Websites & landing pages", "Mobile apps", "AI agents & automation", "SaaS & web apps", "Backend & APIs", "UI / UX design"];
const STEPS = ["Discover", "Design", "Build", "Test", "Launch", "Grow"];
for (let a = 0; a < 6; a++) for (const tall of [false, true]) {
  const [W, H, m, size, y0, dy, fs] = tall ? [720, 900, 40, 46, 250, 84, 33] : [1600, 900, 84, 62, 272, 86, 38];
  let b = shade(W, H, "#FFF3DC", tall ? [[0, 0.56], [1, 0.62]] : [[0, 0.68], [0.55, 0.52], [1, 0.3]], tall ? "y" : "x");
  b += text("What I can build for you", m, tall ? 120 : 148, { face: "title", size: tall ? 56 : 104, fill: night });
  SERVICES.forEach((s, i) => {
    const y = y0 + i * dy, on = i === a, o = { face: "bold", size };
    if (on) b += `<rect x="${m - 4}" y="${y - size * 0.98}" width="${measure(s, o) + size * 1.1}" height="${size * 1.36}" rx="${size * 0.68}" fill="${night}"/>`;
    b += text(s, m + size * (on ? 0.5 : 0), y, { ...o, fill: on ? cloud : night });
  });
  const cols = tall ? 3 : 6, cw = (W - m * 2) / cols;
  STEPS.forEach((s, i) => { b += text(`${i + 1}. ${s}`, m + (i % cols) * cw, (tall ? 790 : 842) + Math.floor(i / cols) * 54, { face: "bold", size: fs, fill: night }); });
  overlay(`golden${tall ? "-tall" : ""}-${a}`, W, H, b);
}

/* Dusk */
overlay("dusk", 1600, 700, shade(1600, 700, night, [[0, 0.76], [0.6, 0.74], [0.88, 0.66], [1, 0.3]]) + text("GitHub activity", 84, 560, { face: "title", size: 200, track: -0.02 }) + text("Live numbers, refreshed every six hours.", 92, 634, { face: "bold", size: 40 }));
overlay("dusk-tall", 720, 560, shade(720, 560, night, [[0, 0.45], [1, 0.72]], "y") + text("GitHub", 40, 300, { face: "title", size: 158, track: -0.02 }) + text("activity", 40, 436, { face: "title", size: 158, track: -0.02 }) + text("Refreshed every six hours.", 44, 506, { face: "bold", size: 33 }));

/* Night */
for (const tall of [false, true]) {
  const [W, H, m, size, y] = tall ? [720, 900, 40, 122, 330] : [1600, 900, 84, 190, 420], es = tall ? 42 : 46, mail = "joylan928@gmail.com", o = { face: "bold", size: es }, by = y + size * 2.15 + es, bw = measure(mail, o) + es * 1.9;
  const lines = tall ? ["Have an", "idea? Let’s", "build it."] : ["Have an idea?", "Let’s build it."], yy = tall ? by + size * 0.95 : by - size * 0.55;
  overlay(tall ? "night-tall" : "night", W, H, shade(W, H, night, tall ? [[0, 0.56], [1, 0.64]] : [[0, 0.74], [0.75, 0.56], [1, 0]], tall ? "y" : "x") + lines.map((l, i) => text(l, m, y + i * size * 1.04, { face: "title", size, track: -0.02 })).join("") +
    `<rect x="${m}" y="${yy - es * 1.3}" width="${bw}" height="${es * 1.95}" rx="${es * 0.98}" fill="${sun}"/>` + text(mail, m + es * 0.95, yy, { ...o, fill: night }));
}

/* Circuit board. The full still grid is for reduced motion; the moving rows (build-static.mjs) play over the plain film. */
for (const tall of [false, true]) {
  const [W, H, cols, S, fs, top, row, m] = tall ? [720, 1760, 5, 92, 22, 176, 143, 20] : [1600, 1200, 9, 104, 27, 236, 158, 60], cw = (W - m * 2) / cols;
  let b = shade(W, H, night, [[0, 0.84], [tall ? 0.065 : 0.13, 0.78], [0.24, 0.44], [1, 0.46]], "y") + text("The tools I work with", tall ? 36 : 84, tall ? 108 : 142, { face: "title", size: tall ? 68 : 112, track: -0.015 });
  TOOLS.forEach(([slug, name, color], i) => {
    const n = TOOLS.length % cols, last = Math.floor(i / cols) === Math.floor((TOOLS.length - 1) / cols) && n ? (cols - n) * cw / 2 : 0;
    const x = m + last + (i % cols) * cw + (cw - S) / 2, y = top + Math.floor(i / cols) * row, w = measure(name, { face: "bold", size: fs }), f = Math.min(fs, (fs * (cw - 24)) / w), lw = (w * f) / fs;
    b += tile(slug, color, x, y, S);
    b += `<rect x="${x + S / 2 - lw / 2 - 9}" y="${y + S + fs * 0.24}" width="${lw + 18}" height="${fs * 1.26}" rx="${fs * 0.5}" fill="${night}" fill-opacity=".82"/>`;
    b += text(name, x + S / 2, y + S + fs * 1.12, { face: "bold", size: f, anchor: "middle" });
  });
  overlay(tall ? "board-tall" : "board", W, H, b);
}
overlay("board-bg", 1600, 900, shade(1600, 900, night, [[0, 0.84], [0.19, 0.78], [0.32, 0.46], [1, 0.4]], "y"));
overlay("board-bg-tall", 720, 900, shade(720, 900, night, [[0, 0.84], [0.19, 0.78], [0.32, 0.46], [1, 0.4]], "y"));
