/* ============================================================
   Generated artwork — self-contained SVG data URIs.
   Demo pages and empty media slots need imagery that ships with
   the app: no external hosts, no broken thumbnails offline.
   ============================================================ */

const PALETTES: [string, string, string][] = [
  ["#ff6a00", "#8a5cff", "#0a0a0f"],
  ["#39d7ff", "#8a5cff", "#07070c"],
  ["#ff4d8d", "#ff9d47", "#0c0810"],
  ["#c9f24d", "#39d7ff", "#06090a"],
  ["#ff9d47", "#ff2d55", "#100609"],
  ["#8a5cff", "#39d7ff", "#08080f"],
  ["#ffbe55", "#ff6a00", "#0d0805"],
  ["#95e9ff", "#3ddc97", "#04090a"],
];

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * A deterministic abstract cover for a given seed.
 * Reads as club lighting: two hot lobes over a dark ground, plus grain.
 */
export function cover(seed: string, w = 900, h = 1200): string {
  const n = hash(seed);
  const [a, b, ground] = PALETTES[n % PALETTES.length];
  const x1 = 20 + (n % 55);
  const y1 = 12 + ((n >> 3) % 45);
  const x2 = 40 + ((n >> 6) % 55);
  const y2 = 45 + ((n >> 9) % 45);
  const rot = ((n >> 12) % 60) - 30;
  const bars = 5 + (n % 4);

  const lines = Array.from({ length: bars }, (_, i) => {
    const y = 10 + ((i * 97 + (n % 40)) % 80);
    const op = 0.05 + ((i * 7 + (n % 5)) % 9) / 60;
    return `<rect x="-10%" y="${y}%" width="120%" height="${0.3 + (i % 3) * 0.25}%" fill="#fff" opacity="${op.toFixed(2)}"/>`;
  }).join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
<radialGradient id="a" cx="${x1}%" cy="${y1}%" r="62%"><stop offset="0" stop-color="${a}" stop-opacity=".95"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>
<radialGradient id="b" cx="${x2}%" cy="${y2}%" r="58%"><stop offset="0" stop-color="${b}" stop-opacity=".85"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient>
<linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="${ground}" stop-opacity="0"/><stop offset="1" stop-color="${ground}" stop-opacity=".92"/></linearGradient>
<filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3"/><feColorMatrix type="saturate" values="0"/></filter>
</defs>
<rect width="100%" height="100%" fill="${ground}"/>
<rect width="100%" height="100%" fill="url(#a)"/>
<rect width="100%" height="100%" fill="url(#b)"/>
<g transform="rotate(${rot} ${w / 2} ${h / 2})">${lines}</g>
<rect width="100%" height="100%" fill="url(#v)"/>
<rect width="100%" height="100%" filter="url(#n)" opacity=".14"/>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg.replace(/\n/g, ""))}`;
}

/** Square artwork for tracks, merch and gallery tiles. */
export function art(seed: string, size = 600): string {
  return cover(seed, size, size);
}

/** A circular-friendly portrait placeholder. */
export function portrait(seed: string): string {
  return cover(`portrait-${seed}`, 600, 600);
}

/** css background shorthand */
export function bg(url: string): string {
  return `url("${url}")`;
}
