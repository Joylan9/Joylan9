// Shared design tokens + SVG helpers for every generated profile asset.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Deterministic RNG so rebuilt assets don't churn in git.
export function rng(seed = 7) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export const svg = (w, h, body, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}" fill="none">
<title>${esc(title)}</title>
${body}
</svg>
`;

// Load a skill icon (256x256 tile) with ids namespaced so many can share one document.
export function icon(name, x, y, size, cls = "") {
  let raw = readFileSync(join(ROOT, "assets/icons", `${name}.svg`), "utf8");
  // skillicons wraps the real icon in an outer 48px svg — keep the inner one.
  const inner = raw.match(/<g transform="translate\(0, 0\)">([\s\S]*)<\/g>\s*<\/svg>\s*$/);
  raw = (inner ? inner[1] : raw).trim();
  raw = raw.replace(/\bid="([^"]+)"/g, `id="${name}-$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${name}-$1)`)
    .replace(/href="#([^"]+)"/g, `href="#${name}-$1"`);
  raw = raw.replace(/^<svg[^>]*>/, `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 256 256" class="${cls}">`);
  return raw;
}

// Path data of a 24x24 Simple Icons glyph.
export function glyph(name) {
  const raw = readFileSync(join(ROOT, "assets/icons", `si-${name}.svg`), "utf8");
  return raw.match(/ d="([^"]+)"/)[1];
}

/* ------------------------------------------------------------ "Above the clouds" design system */
export const SKY = { night: "#0A1026", dusk: "#3A3566", sky: "#0A9ADB", rose: "#E58E7B", cloud: "#F4F1EE", sun: "#FFB84D" };

const GLYPHS = JSON.parse(readFileSync(join(ROOT, "scripts/type/glyphs.json"), "utf8"));
const at = (face, str, i) => GLYPHS[face].glyphs[str[i]] ?? GLYPHS[face].glyphs["?"];
// Width of a line set in one of the exported faces (display, title, sans, bold).
export function measure(str, { face = "sans", size = 32, track = 0 } = {}) {
  str = String(str); let w = 0;
  for (let i = 0; i < str.length; i++) w += at(face, str, i)[0] + (GLYPHS[face].kern[str.slice(i, i + 2)] ?? 0) + track * 1000;
  return (w * size) / 1000;
}
// Text drawn as outlines: identical on every device, no fonts needed.
export function text(str, x, y, { face = "sans", size = 32, fill = SKY.cloud, anchor = "start", track = 0, attrs = "" } = {}) {
  str = String(str); const k = size / 1000; let cx = 0, d = "";
  const x0 = x - measure(str, { face, size, track }) * (anchor === "middle" ? 0.5 : anchor === "end" ? 1 : 0);
  for (let i = 0; i < str.length; i++) {
    const g = at(face, str, i);
    if (g[1]) d += `<path transform="translate(${cx})" d="${g[1]}"/>`;
    cx += g[0] + (GLYPHS[face].kern[str.slice(i, i + 2)] ?? 0) + track * 1000;
  }
  return `<g transform="translate(${x0.toFixed(1)} ${y}) scale(${k})" fill="${fill}" ${attrs}>${d}</g>`;
}
export const dataUri = (rel) => {
  const ext = rel.split(".").pop(), mime = { jpg: "image/jpeg", webp: "image/webp", avif: "image/avif", png: "image/png" }[ext];
  return `data:${mime};base64,${readFileSync(join(ROOT, rel)).toString("base64")}`;
};
