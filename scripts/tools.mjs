// The tech stack. Two-item rows use a ready tile from assets/icons; three-item rows draw a Simple Icons glyph
// (assets/icons/si-*.svg) in the given colour on the same dark tile.
import { SKY, glyph, icon } from "./theme.mjs";

export const TOOLS = [
  ["typescript", "TypeScript"], ["javascript", "JavaScript"], ["python", "Python"], ["java", "Java"], ["si-rust", "Rust", "#F7A072"], ["si-cplusplus", "C++", "#6FA8DC"], ["dart", "Dart"], ["html", "HTML"], ["css", "CSS"],
  ["react", "React"], ["nextjs", "Next.js"], ["tailwind", "Tailwind"], ["flutter", "Flutter"], ["si-vite", "Vite", "#A78BFA"], ["si-framer", "Motion", "#FF6BD6"], ["nodejs", "Node.js"], ["express", "Express"], ["si-fastify", "Fastify", "#FFFFFF"],
  ["fastapi", "FastAPI"], ["si-zod", "Zod", "#7AA2F7"], ["si-postgresql", "PostgreSQL", "#6FA8DC"], ["mongodb", "MongoDB"], ["mysql", "MySQL"], ["redis", "Redis"], ["si-drizzle", "Drizzle", "#C5F74F"], ["firebase", "Firebase"], ["si-mqtt", "MQTT", "#C77DFF"],
  ["docker", "Docker"], ["si-nginx", "nginx", "#2FD07A"], ["si-githubactions", "Actions", "#5AA9FF"], ["si-linux", "Linux", "#FCC624"], ["si-awslambda", "Lambda", "#FF9900"], ["si-googlecloud", "Google Cloud", "#6FA5FF"], ["hostinger", "Hostinger"], ["si-pm2", "PM2", "#8F9BFF"], ["si-wireguard", "WireGuard", "#FF6B6B"],
  ["si-tailscale", "Tailscale", "#FFFFFF"], ["si-homeassistant", "Home Assistant", "#41BDF5"], ["si-espressif", "ESP32", "#FF5A4F"], ["si-esphome", "ESPHome", "#FFFFFF"], ["si-raspberrypi", "Raspberry Pi", "#F0508C"], ["si-claude", "Claude Code", "#E58E6B"], ["si-openai", "Codex", "#FFFFFF"], ["si-ollama", "Ollama", "#FFFFFF"], ["si-meta", "Llama 3", "#4DA3FF"],
  ["tensorflow", "TensorFlow"], ["pytorch", "PyTorch"], ["opencv", "OpenCV"], ["git", "Git"], ["github", "GitHub"], ["vscode", "VS Code"], ["postman", "Postman"], ["figma", "Figma"], ["notion", "Notion"],
];
export const tile = (slug, color, x, y, S) => `<rect x="${x - 2}" y="${y - 2}" width="${S + 4}" height="${S + 4}" rx="${S * 0.25}" fill="${SKY.cloud}" fill-opacity=".34"/>` +
  (color ? `<rect x="${x}" y="${y}" width="${S}" height="${S}" rx="${S * 0.235}" fill="#1B2030"/><path d="${glyph(slug.slice(3))}" fill="${color}" transform="translate(${x + S * 0.19} ${y + S * 0.19}) scale(${(S * 0.62) / 24})"/>` : icon(slug, x, y, S));
