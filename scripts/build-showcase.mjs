// Work scenes: one colour field per project, a centred slide with its neighbours peeking in, sliding by itself in an endless loop.
// Screenshots (assets/shots/<slug>-1..4.jpg) are embedded because GitHub shows SVGs as images, which blocks outside files.
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, SKY, dataUri, measure, svg, text } from "./theme.mjs";

const { night, cloud, sun } = SKY;
export const SHOWCASE = [
  { slug: "portfolio", title: "3D Portfolio", line: "Scroll-driven WebGL, built with Next.js and Three.js", field: "#0A7FC0", ink: "#FFFFFF" },
  { slug: "isha", title: "ISHA Pro", line: "Smart-home app that runs lights, fans and scenes", field: "#DCE5FB", ink: night },
  { slug: "sovir", title: "SoVir Technologies", line: "Website for an industrial automation company", field: "#101C46", ink: cloud },
];

// tall: the phone version, with larger type and the button under the slides.
function card({ slug, title, line, field, ink }, tall) {
  const shots = [1, 2, 3, 4].map((k) => `assets/shots/${slug}-${k}.jpg`).filter((p) => existsSync(join(ROOT, p)));
  if (!shots.length) return null;
  const [W, SW, SH, GAP, Y, H, B, M, ts] = tall ? [720, 624, 390, 22, 256, 800, 40, 44, 78] : [1600, 1240, 775, 44, 290, 1155, 40, 84, 124];
  const X = (W - SW) / 2, N = shots.length, STEP = SW + GAP, P = tall ? 23 : 46;
  const HOLD = 2.6, MOVE = 1, DUR = N * (HOLD + MOVE), kf = (fn) => Array.from({ length: N }, (_, k) => {
    const a = (k * (HOLD + MOVE) / DUR) * 100, b = a + (HOLD / DUR) * 100; return `${a.toFixed(2)}%,${b.toFixed(2)}%{${fn(k)}}`; }).join("") + `100%{${fn(N)}}`;
  const defs = shots.map((p, k) => `<image id="s${k}" width="${SW + P * 2.6}" height="${SH}" x="${-P * 1.3}" preserveAspectRatio="xMidYMin slice" href="${dataUri(p)}"/>`).join("");
  // Slides -1..N+1 reuse the same pictures, so the last one flows into the first without a jump.
  const slides = Array.from({ length: N + 2 }, (_, j) => j - 1).map((k) =>
    `<g transform="translate(${k * STEP} 0)" clip-path="url(#r)"><g class="px"><use href="#s${(k + N) % N}" transform="translate(${k * P} 0)"/></g></g>`).join("");
  const lw = measure("Open live site", { face: "bold", size: B }) + 76, bx = tall ? M : W - M - lw, by = tall ? Y + SH + 36 : 76, words = line.split(" ");
  const rows = [""]; for (const w of words) { const t = `${rows.at(-1)} ${w}`.trim(); if (measure(t, { face: "bold", size: 35 }) > W - M * 2 && tall) rows.push(w); else rows[rows.length - 1] = t; }
  const body = `
<defs>${defs}<clipPath id="r"><rect width="${SW}" height="${SH}" rx="22"/></clipPath></defs>
<style>
  .st{animation:st ${DUR}s cubic-bezier(.76,0,.24,1) infinite}@keyframes st{${kf((k) => `transform:translateX(${-k * STEP}px)`)}}
  .px{animation:px ${DUR}s cubic-bezier(.76,0,.24,1) infinite}@keyframes px{${kf((k) => `transform:translateX(${-k * P}px)`)}}
  @media (prefers-reduced-motion:reduce){.st,.px{animation:none}}
</style>
<rect width="${W}" height="${H}" fill="${field}"/>
${text(title, M, tall ? 104 : 150, { face: "title", size: Math.min(ts, (ts * (W - M * 2)) / measure(title, { face: "title", size: ts })), fill: ink, track: -0.015 })}
${rows.map((t, i) => text(t, M + (tall ? 2 : 6), (tall ? 166 : 224) + i * 46, { face: "bold", size: tall ? 35 : 44, fill: ink })).join("")}
<rect x="${bx}" y="${by}" width="${lw}" height="84" rx="42" fill="${sun}"/>${text("Open live site", bx + lw / 2, by + 56, { face: "bold", size: B, fill: night, anchor: "middle" })}
<g transform="translate(${X} ${Y})"><g class="st">${slides}</g></g>`;
  return svg(W, H, body, `${title}: ${line}. Four live screenshots.`);
}
export function buildShowcase() {
  for (const p of SHOWCASE) for (const tall of [false, true]) {
    const out = card(p, tall), name = `showcase-${p.slug}${tall ? "-tall" : ""}.svg`;
    if (!out) { console.log(`${name}: no screenshots, skipped`); continue; }
    writeFileSync(join(ROOT, "assets", name), out);
    console.log(`assets/${name}  ${(out.length / 1024).toFixed(0)} KB`);
  }
}
