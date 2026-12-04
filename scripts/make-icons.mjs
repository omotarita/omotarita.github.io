// Generates the site icon set: the stamped rocking horse, tilted 30deg, centred on the paper background.
// Run: node scripts/make-icons.mjs   (needs `sharp`, which Astro already installs)
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

const TILT = 30; // degrees, clockwise
const PAPER = '#fefdfb';
const INK = '#262626';
const FILL = 0.92; // rotated horse fills this share of the tile's shorter side
const SEED = Number(process.env.SEED ?? 2);

// Horse paths (same artwork as src/components/Afterimage.astro), drawn in a 400x340 box.
const horse = `
<path d="M18 238 C120 312 280 312 382 238 L386 252 C285 338 115 338 14 252 Z"/>
<circle cx="22" cy="246" r="17"/><circle cx="378" cy="246" r="17"/>
<path d="M96 132 C92 108 128 98 170 102 C196 104 214 112 238 110 C246 90 252 70 266 52 C272 42 284 36 296 40 L300 24 L309 40 C322 52 330 74 332 92 C333 102 326 108 316 105 C306 102 298 94 292 86 C284 96 278 108 272 124 C268 138 266 152 262 164 C272 190 286 232 298 286 L268 290 C254 232 240 202 226 190 C206 196 172 196 152 186 C142 210 128 234 118 288 L86 284 C98 232 108 192 104 172 C98 156 96 144 96 132 Z"/>
<path d="M98 134 C70 120 44 134 46 162 C48 178 58 188 72 186 C60 172 60 154 88 144 Z"/>
<circle cx="236" cy="98" r="9"/><circle cx="242" cy="85" r="9"/><circle cx="249" cy="72" r="9"/><circle cx="257" cy="60" r="9"/><circle cx="267" cy="50" r="8"/>`;

// Bounding box of the artwork, and its extent once rotated by TILT.
const BOX = { x: 14, y: 24, w: 372, h: 314 };
const rad = (TILT * Math.PI) / 180;
const rotW = BOX.w * Math.cos(rad) + BOX.h * Math.sin(rad);
const rotH = BOX.w * Math.sin(rad) + BOX.h * Math.cos(rad);

function svg(W, H, { rx = 0, seed = SEED } = {}) {
  const k = (Math.min(W, H) * FILL) / Math.max(rotW, rotH);
  const cx = BOX.x + BOX.w / 2, cy = BOX.y + BOX.h / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
  <filter id="stamp" filterUnits="userSpaceOnUse" x="-20" y="-20" width="440" height="380" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="${seed}" result="f0"/>
    <feColorMatrix in="f0" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="fine"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="2" seed="${seed + 9}" result="c0"/>
    <feColorMatrix in="c0" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="coarse"/>
    <feComposite in="fine" in2="coarse" operator="arithmetic" k1="0" k2="0.9" k3="1.4" k4="-0.6" result="mix"/>
    <feColorMatrix in="mix" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  16 0 0 0 -7.4" result="mask"/>
    <feComposite in="SourceGraphic" in2="mask" operator="in"/>
  </filter>
  <filter id="paper" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7" stitchTiles="stitch"/>
    <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.42  0 0 0 0 0.38  0.4 0 0 0 -0.17"/>
  </filter>
  <clipPath id="tile"><rect width="${W}" height="${H}" rx="${rx}"/></clipPath>
</defs>
<g clip-path="url(#tile)">
  <rect width="${W}" height="${H}" fill="${PAPER}"/>
  <rect width="${W}" height="${H}" filter="url(#paper)"/>
  <g transform="translate(${W / 2 - W * 0.02} ${H / 2 - Math.min(W, H) * 0.03}) rotate(${TILT}) scale(${k}) translate(${-cx} ${-cy})">
    <g filter="url(#stamp)" fill="${INK}">${horse}</g>
  </g>
</g>
</svg>`;
}

const png = (s, w, h) => sharp(Buffer.from(s), { density: 72 }).resize(w, h).png().toBuffer();
const out = (f, b) => writeFileSync(new URL(`../public/${f}`, import.meta.url), b);

// Square icons render from a 512 master so the texture looks the same at every size.
const master = svg(512, 512);
const sq = (n) => png(master, n, n);

out('favicon.svg', svg(64, 64, { rx: 14 }));
out('favicon-32.png', await sq(32));
out('apple-touch-icon.png', await sq(180));
out('icon-192.png', await sq(192));
out('icon-512.png', await sq(512));
out('assets/ita-blog-share-image.png', await png(svg(1200, 630), 1200, 630));

// favicon.ico: PNG-compressed entries at 16, 32, 48.
const sizes = [16, 32, 48];
const imgs = await Promise.all(sizes.map(sq));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let off = head.length;
sizes.forEach((n, i) => {
  const e = 6 + 16 * i;
  head[e] = n; head[e + 1] = n; head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(imgs[i].length, e + 8); head.writeUInt32LE(off, e + 12);
  off += imgs[i].length;
});
out('favicon.ico', Buffer.concat([head, ...imgs]));

out('site.webmanifest', JSON.stringify({
  name: "Omotara's Blog", short_name: 'Omotara',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
  ],
  theme_color: PAPER, background_color: PAPER, display: 'browser',
}, null, 2));
console.log('icons written');
