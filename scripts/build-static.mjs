// Builds the vector pieces in assets/: work scenes and buttons. Run: node scripts/build-static.mjs
// (The films come from scripts/build-films.mjs + scripts/sky; live cards come from scripts/build-stats.mjs.)
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildShowcase } from "./build-showcase.mjs";
import { ROOT, SKY, dataUri, glyph, measure, svg, text } from "./theme.mjs";
import { TOOLS, tile } from "./tools.mjs";

const { night, cloud, sun } = SKY;
const write = (name, content) => {
  writeFileSync(join(ROOT, "assets", name), content);
  console.log(`assets/${name}  ${(content.length / 1024).toFixed(1)} KB`);
};

/* Tech stack: three lines of tiles gliding sideways without end over the circuit-board flight.
   The still sits under the film, so a device that cannot animate it still shows the board. */
function stack(tall) {
  const [W, H, S, fs, top, row, cell, size] = tall ? [720, 900, 132, 34, 208, 226, 236, 68] : [1600, 900, 138, 36, 226, 222, 262, 116];
  const per = Math.ceil(TOOLS.length / 3), name = `board-bg${tall ? "-tall" : ""}`; let defs = "", css = "", rows = "";
  for (let r = 0; r < 3; r++) {
    const list = TOOLS.slice(r * per, (r + 1) * per), width = list.length * cell, copies = Math.ceil(W / width) + 1;
    defs += `<g id="w${r}">${list.map(([slug, label, color], i) => {
      const x = i * cell + (cell - S) / 2, lw = measure(label, { face: "bold", size: fs }), f = Math.min(1, (cell - 30) / lw), pw = lw * f;
      return tile(slug, color, x, 0, S) + `<rect x="${x + S / 2 - pw / 2 - 12}" y="${S + fs * 0.24}" width="${pw + 24}" height="${fs * 1.3}" rx="${fs * 0.5}" fill="${night}" fill-opacity=".82"/>` + text(label, x + S / 2, S + fs * 1.18, { face: "bold", size: fs * f, anchor: "middle" });
    }).join("")}</g>`;
    css += `.w${r}{animation:w${r} ${Math.round(width / (tall ? 74 : 92))}s linear infinite${r === 1 ? " reverse" : ""}}@keyframes w${r}{to{transform:translateX(${-width}px)}}`;
    rows += `<g transform="translate(0 ${top + r * row})"><g class="w${r}">${Array.from({ length: copies }, (_, k) => `<use href="#w${r}" x="${k * width}"/>`).join("")}</g></g>`;
  }
  const pic = (f, cls) => existsSync(join(ROOT, f)) ? `<image${cls} width="${W}" height="${H}" href="${dataUri(f)}"/>` : "";
  write(`stack${tall ? "-tall" : ""}.svg`, svg(W, H, `<defs>${defs}</defs><style>${css}@media (prefers-reduced-motion:reduce){.w0,.w1,.w2{animation:none}.film{display:none}}</style>
<rect width="${W}" height="${H}" fill="${night}"/>${pic(`assets/sky/${name}-still.webp`, "")}${pic(`assets/sky/${name}.avif`, ' class="film"')}
${text("The tools I work with", tall ? 36 : 84, tall ? 118 : 150, { face: "title", size, track: -0.015 })}${rows}`, `Tools I work with: ${TOOLS.map(([, n]) => n).join(", ")}`));
}

/* Buttons */
function cta() {
  const W = 480, H = 116;
  write("cta-portfolio.svg", svg(W, H, `<rect width="${W}" height="${H}" rx="58" fill="${sun}"/>${text("View my portfolio", W / 2, 72, { face: "bold", size: 44, fill: night, anchor: "middle" })}`, "View my portfolio"));
}
const LINKEDIN = "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z";
const SOCIALS = [
  ["linkedin", "LinkedIn", "#0A66C2", LINKEDIN, "https://www.linkedin.com/in/joylan-dsouza-31b056263"],
  ["instagram", "Instagram", "#E4405F", glyph("instagram"), "https://instagram.com/joylan_7"],
  ["x", "X / Twitter", "#FFFFFF", glyph("x"), "https://x.com/joylan_7"],
  ["gmail", "Email", "#EA4335", glyph("gmail"), "mailto:joylan928@gmail.com"],
  ["facebook", "Facebook", "#1877F2", glyph("facebook"), "https://www.facebook.com/joylan.dsouza.792"],
  ["reddit", "Reddit", "#FF4500", glyph("reddit"), "https://reddit.com/user/joylan_7"],
  ["pinterest", "Pinterest", "#E60023", glyph("pinterest"), "https://pinterest.com/joylan_7"],
];
function socials() {
  const W = 400, H = 112;
  for (const [slug, label, , d] of SOCIALS) write(`social-${slug}.svg`, svg(W, H, `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="55" fill="${night}" stroke="${cloud}" stroke-opacity=".28" stroke-width="2"/>
<path d="${d}" fill="${cloud}" transform="translate(46 34) scale(1.85)"/>${text(label, 116, 69, { face: "bold", size: 40 })}`, label));
}
stack(false); stack(true); cta(); socials(); buildShowcase();
