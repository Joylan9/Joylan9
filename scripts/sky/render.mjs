// Renders the cloud scenes in scenes.mjs with local Chrome's GPU and saves them as WebP in assets/sky/.
// Animated scenes write PNG frames to dist/frames/<name>/; encode.py turns those into a loop.
// --pick=10,60 renders only those frames.
// Run: node scripts/sky/render.mjs [--draft] [name-prefix ...]      (--draft = quarter size, saved to dist/sky/)
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "../theme.mjs";
import { SCENES } from "./scenes.mjs";

const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const args = process.argv.slice(2), draft = args.includes("--draft"), want = args.filter((a) => !a.startsWith("--"));
const pick = args.find((a) => a.startsWith("--pick="))?.slice(7).split(",").map(Number);
const scenes = Object.entries(SCENES).filter(([n]) => !want.length || want.some((w) => n.startsWith(w)))
  .map(([name, s]) => ({ name, ...s, ...(draft ? { w: Math.round(s.w / 2.5), h: Math.round(s.h / 2.5), samples: 2 } : {}), ...(pick ? { pick } : {}) }));
const out = join(ROOT, draft ? "dist/sky" : "assets/sky");
mkdirSync(out, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), "sky-"));
let chrome;
const finish = (code) => { chrome?.kill(); server.close(); setTimeout(() => { try { rmSync(profile, { recursive: true, force: true }); } catch {} process.exit(code); }, 800); };

// Give up if the page goes quiet, so a stuck render never hangs the terminal.
let watchdog; const alive = () => { clearTimeout(watchdog); watchdog = setTimeout(() => { console.error("No progress for 30s, stopping."); finish(1); }, 30000); };

const server = createServer(async (req, res) => {
  alive();
  const url = new URL(req.url, "http://localhost");
  const parts = []; for await (const c of req) parts.push(c);
  const body = Buffer.concat(parts);
  if (url.pathname === "/") return res.setHeader("content-type", "text/html").end(readFileSync(join(ROOT, "scripts/sky/sky.html")));
  if (url.pathname === "/scenes") return res.end(JSON.stringify({ scenes, glyphs: JSON.parse(readFileSync(join(ROOT, "scripts/type/glyphs.json"), "utf8")) }));
  if (url.pathname === "/log") { console.log(body.toString()); if (body.toString().startsWith("ERROR")) finish(1); }
  if (url.pathname === "/save" && SCENES[url.searchParams.get("name")]) {
    const name = url.searchParams.get("name"), fr = url.searchParams.get("frame");
    if (fr === null) writeFileSync(join(out, `${name}.webp`), body);
    else { const dir = join(ROOT, "dist/frames", name); mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, `${String(Number(fr)).padStart(4, "0")}.png`), body); }
  }
  res.end();
  if (url.pathname === "/done") finish(0);
});
server.listen(0, "127.0.0.1", () => {
  chrome = spawn(CHROME, ["--headless=new", "--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11", "--no-first-run", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/`], { stdio: "ignore" });
});
