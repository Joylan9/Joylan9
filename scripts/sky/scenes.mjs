// One sky across one day. Colours are display hex; light comes from the sun's angle and power.
const DAWN = { sunAz: 9, sunEl: 7, sun: "#FFA36B", sunPow: 1.75, zenith: "#0A1B45", mid: "#3F4C7E", horizon: "#E8896C", ambient: "#50639C", shade: "#0E1B45", expo: 0.86 };
// FPV flight. Keys: u, x, y, z, yaw, pitch, roll, fov, white-out. Letters stand at z = 0.
const FLIGHT = [
  [0.00, -19, 3.2, -84, 14, -10, 34, 1.5, 1],
  [0.05, -17, 3.6, -78, 15, -8, 30, 1.5, 0.55],
  [0.12, -12, 4.6, -68, 17, -5, 16, 1.48, 0],
  [0.24, -1, 4.0, -51, 6, -2, -24, 1.42, 0],
  [0.35, 5, 3.9, -37, -7, 0, -10, 1.3, 0],
  [0.46, 3.2, 4.6, -28, -5, 2.5, 4, 1.16, 0],
  [0.60, 0.8, 5.0, -22.5, -1.5, 3, 1.5, 1.08, 0],
  [0.84, 0, 4.9, -19.2, 0, 3, 0, 1.05, 0],
  [0.94, 0.3, 4.4, -12, 2, 0, -8, 1.2, 0.18],
  [1.00, 1.2, 2.6, -5, 4, -12, -20, 1.45, 1],
];
// Phones: same flight, standing further back so the full name fits a tall frame.
const FLIGHT_TALL = FLIGHT.map(([u, x, y, z, yaw, pitch, roll, fov, w]) => [u, x * 0.7, y + (u > 0.3 && u < 0.9 ? 0.6 : 0), u > 0.3 && u < 0.96 ? z * 1.72 : z - 8 * (u <= 0.3), yaw * 0.7, pitch, roll, fov, w]);
// One signature manoeuvre per section. Every flight starts and ends inside cloud, so the loop point is hidden.
const DIVE = [ // morning: nose-dive from height, pull out just above the cloud tops
  [0, 0, 19, -40, -8, -52, -22, 1.4, 1], [0.1, 1, 16.5, -34, -6, -50, -18, 1.4, 0], [0.32, 3, 7.6, -20, 2, -30, 10, 1.45, 0], [0.5, 3, 3.9, -6, 8, 2, 26, 1.45, 0],
  [0.7, 7, 4.2, 10, 2, 4, -18, 1.4, 0], [0.88, 8, 4.0, 25, -6, -3, -30, 1.45, 0.05], [1, 6, 2.4, 35, -10, -14, -36, 1.5, 1]];
const BARREL = [ // noon: full 360 degree barrel roll
  [0, -6, 2.8, -40, 8, 4, 0, 1.45, 1], [0.12, -4, 4.4, -30, 8, 5, 10, 1.45, 0], [0.3, 0, 5.2, -14, 5, 3, 70, 1.5, 0], [0.5, 3, 5.8, 3, 2, 2, 190, 1.55, 0],
  [0.68, 5, 5.2, 19, -2, 2, 318, 1.5, 0], [0.84, 5, 4.4, 33, -4, 2, 362, 1.42, 0.02], [1, 3, 2.6, 47, -6, -8, 372, 1.5, 1]];
const CANYON = [ // golden hour: slalom low between cloud towers
  [0, -4, 2.6, -46, 16, 2, -20, 1.5, 1], [0.12, 0, 3.6, -37, 18, 3, -34, 1.5, 0], [0.3, 6, 3.5, -22, -14, 2, 38, 1.5, 0], [0.48, 1, 3.4, -6, -20, 3, 44, 1.5, 0],
  [0.66, -5, 3.6, 10, 12, 3, -42, 1.5, 0], [0.86, -1, 3.7, 27, 16, 1, -36, 1.48, 0.04], [1, 4, 2.4, 40, 8, -10, -18, 1.5, 1]];
const BANK = [ // dusk: one long, steep knife-edge turn round the last light
  [0, -16, 3.0, -20, 48, -4, -40, 1.45, 1], [0.12, -12, 4.2, -14, 44, 0, -50, 1.45, 0], [0.4, -2, 4.8, -2, 20, 2, -58, 1.5, 0], [0.65, 6, 4.6, 14, -6, 3, -30, 1.45, 0],
  [0.86, 8, 4.3, 30, -18, 2, 18, 1.42, 0.03], [1, 5, 2.6, 42, -22, -10, 30, 1.5, 1]];
const CLIMB = [ // night: skim the clouds, then pull up hard towards the moon
  [0, 0, 2.6, -40, 4, -6, 24, 1.5, 1], [0.12, 1, 3.7, -31, 6, -2, 20, 1.5, 0], [0.38, 5, 3.9, -9, 12, 2, -26, 1.5, 0], [0.6, 9, 6.0, 9, 17, 17, -12, 1.4, 0],
  [0.8, 14, 11, 24, 18, 20, 8, 1.3, 0], [0.9, 17, 13, 31, 15, -6, 24, 1.4, 0.15], [1, 19, 11, 38, 12, -26, 30, 1.5, 1]];
const FLY = { w: 1600, h: 900, frames: 144, samples: 4, grain: 0.006, near: 0.4, far: 130, boil: 1.2 };
// Low, weaving pass over the circuit board. Moves exactly one 64-unit repeat, so it loops with no cut at all.
const PI2 = Math.PI * 2;
const WEAVE = Array.from({ length: 33 }, (_, i) => { const u = i / 32, a = u * PI2; return [u, 2.2 * Math.sin(a), 2.6 + 0.9 * Math.cos(a * 2), u * 64, 9 * Math.cos(a), -17 - 5 * Math.sin(a * 2), -24 * Math.sin(a), 1.35, 0]; });
const BOARD = { board: true, frames: 144, samples: 10, grain: 0.006, path: WEAVE, offset: [0, 0, 0], fog: 0.03, hBase: 0, hAmp: 1, near: 0, far: 90, sunAz: 12, sunEl: 14, sun: "#FFB070", sunPow: 1.9, zenith: "#070C22", mid: "#1B1E4A", horizon: "#5C4A86", ambient: "#4A5A9C", shade: "#0A1026", expo: 1.0 };
export const SCENES = {
  "dawn-flight": { w: 1920, h: 1080, frames: 192, samples: 4, ...DAWN, path: FLIGHT, grain: 0.006, hBase: 0.2, hAmp: 1.7, near: 0.4, far: 130, fog: 0.012, offset: [3, 0, 95], boil: 1.2,
    text: { lines: ["Joylan", "Dsouza"], em: 7.6, x: 0, y: 6.2, lead: 0.84, depth: 0.85, bevel: 0.11 } },
  "dawn-flight-tall": { w: 1080, h: 1350, frames: 192, samples: 4, ...DAWN, path: FLIGHT_TALL, grain: 0.006, hBase: 0.2, hAmp: 1.7, near: 0.4, far: 130, fog: 0.012, offset: [3, 0, 95], boil: 1.2,
    text: { lines: ["Joylan", "Dsouza"], em: 7.6, x: 0, y: 6.9, lead: 0.84, depth: 0.85, bevel: 0.11 } },

  // Later in the day: same renderer, new sun.
  "morning": { ...FLY, path: DIVE, sunAz: -24, sunEl: 20, sun: "#FFE2BD", sunPow: 2.0, zenith: "#2C6FB5", mid: "#7FB2DC", horizon: "#F6D9C4", ambient: "#9DB6D6", shade: "#4A6796", expo: 0.8, hBase: 0, hAmp: 1.9, fog: 0.014, offset: [60, 0, 40] },
  "noon": { ...FLY, path: BARREL, sunAz: 30, sunEl: 48, sun: "#FFF4E2", sunPow: 2.3, zenith: "#0A6FC0", mid: "#0A9ADB", horizon: "#A9DCF2", ambient: "#8FC2E6", shade: "#3A74A8", expo: 0.78, hBase: 0.1, hAmp: 2.3, fog: 0.012, offset: [140, 0, 70] },
  "golden": { ...FLY, path: CANYON, sunAz: -14, sunEl: 9, sun: "#FFB45E", sunPow: 2.1, zenith: "#35507F", mid: "#B98A7C", horizon: "#FFC27A", ambient: "#8C7C92", shade: "#3C3A62", expo: 0.82, hBase: -0.2, hAmp: 2.9, fog: 0.013, offset: [210, 0, 20] },
  "dusk": { ...FLY, path: BANK, sunAz: 10, sunEl: 1.2, sun: "#E88A72", sunPow: 0.75, zenith: "#0C1236", mid: "#3A3566", horizon: "#8A6288", ambient: "#3F3F78", shade: "#0D1236", expo: 0.95, stars: 0.5, hBase: 0, hAmp: 1.7, fog: 0.013, offset: [300, 0, 120] },
  "night": { ...FLY, path: CLIMB, sunAz: 18, sunEl: 17, sun: "#C9D8FF", sunPow: 0.62, zenith: "#03060F", mid: "#0A1434", horizon: "#22345F", ambient: "#1B2A55", shade: "#050A1C", expo: 1.0, stars: 1.6, hBase: 0, hAmp: 1.8, fog: 0.012, offset: [380, 0, 50] },
  // Stills for the live contribution city.
  "city-sky": { w: 1920, h: 1216, samples: 4, sunAz: 10, sunEl: 1.2, sun: "#E88A72", sunPow: 0.75, zenith: "#0C1236", mid: "#3A3566", horizon: "#8A6288", ambient: "#3F3F78", shade: "#0D1236", expo: 0.95, stars: 0.5, camY: 4.4, pitch: 0.1, fov: 1.05, hBase: 0, hAmp: 1.7, near: 1, far: 130, fog: 0.013, offset: [300, 0, 120] },
  "city-front": { w: 2200, h: 620, samples: 4, sunAz: 10, sunEl: 1.2, sun: "#E88A72", sunPow: 0.75, zenith: "#0C1236", mid: "#3A3566", horizon: "#8A6288", ambient: "#3F3F78", shade: "#0D1236", expo: 0.95, stars: 0.5, alpha: true, stars: 0, camY: 2.3, pitch: 0.07, fov: 0.42, hBase: 0.55, hAmp: 1.5, near: 3.6, far: 12, fog: 0.01, offset: [12, 0, 60] },
  "board": { w: 1600, h: 1200, ...BOARD },
};
