/**
 * Builds every app icon from the one logo defined below.
 *
 *   node scripts/generate-icons.mjs
 *
 * Writes, all picked up by Next.js file conventions or the manifest:
 *   src/app/icon.svg               browser tab (scalable)
 *   public/logo.svg                the same, at a stable URL for the header logo
 *   src/app/favicon.ico            16/32/48px, for browsers and tools that only ask for /favicon.ico
 *   src/app/apple-icon.png         180px iOS home screen (square: iOS rounds it itself)
 *   public/icons/icon-192.png      install icons for the web manifest
 *   public/icons/icon-512.png
 *   public/icons/maskable-512.png  Android adaptive icon: full bleed, artwork inside the safe zone
 *   src/app/opengraph-image.png    1200x630 link preview (chat apps, social media)
 *
 * Re-run after changing the logo; the outputs are committed, so the build
 * itself never needs sharp.
 */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// Brand colours, matching --accent and --background in globals.css.
const ACCENT_FROM = "#ff2d6a";
const ACCENT_TO = "#ff6b8b";
const TILE = "#12151b";
const BACKGROUND = "#090b0e";

/** The mark: a comic speech bubble carrying an "update" arrow. 512x512 space. */
function mark() {
  return `
    <path d="M256 92c-104 0-180 62-180 142 0 47 26 88 68 114l-20 70 78-44c17 3 35 5 54 5 104 0 180-62 180-145S360 92 256 92z" fill="url(#accent)"/>
    <path d="M256 146l84 90h-48v92h-72v-92h-48z" fill="#fff"/>`;
}

/**
 * The full icon. `rounded` gives the tile its own rounded corners (browsers,
 * manifest "any"); platforms that mask icons themselves want a square.
 * `scale` shrinks the mark, for the maskable icon's safe zone.
 */
function iconSvg({ rounded = true, scale = 1 } = {}) {
  const offset = (512 * (1 - scale)) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${ACCENT_FROM}"/>
      <stop offset="1" stop-color="${ACCENT_TO}"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="${TILE}"/>
  <g transform="translate(${offset} ${offset}) scale(${scale})">${mark()}
  </g>
</svg>
`;
}

function ogSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  <defs>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${ACCENT_FROM}"/>
      <stop offset="1" stop-color="${ACCENT_TO}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.2" cy="0.3" r="0.8">
      <stop offset="0" stop-color="${ACCENT_FROM}" stop-opacity="0.22"/>
      <stop offset="1" stop-color="${ACCENT_FROM}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="${BACKGROUND}"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <g transform="translate(96 179) scale(0.53125)">
    <rect width="512" height="512" rx="112" fill="${TILE}"/>
    ${mark()}
  </g>
  <text x="412" y="300" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="92" font-weight="800" fill="#f3f5f8">Comic <tspan fill="url(#accent)">Updator</tspan></text>
  <text x="416" y="370" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="34" fill="#9aa3b2">New manhwa &amp; manhua debuts, tracked daily</text>
  <text x="416" y="420" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="26" fill="#6b7383">Vortex Scans · Thunder Scans · Kuaikan Manhua</text>
</svg>
`;
}

const png = (svg, size) =>
  sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

/** An .ico holding PNG images - valid since Windows Vista and in every browser. */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + 16 * images.length;
  for (const { size, data } of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

async function write(path, data) {
  const full = join(root, path);
  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, data);
  console.log(`wrote ${path} (${data.length} bytes)`);
}

const rounded = iconSvg();
const square = iconSvg({ rounded: false });
// Android masks to as little as the central circle of 80% diameter; 0.78
// keeps the bubble's tail inside it.
const maskable = iconSvg({ rounded: false, scale: 0.78 });

await write("src/app/icon.svg", rounded);
await write("public/logo.svg", rounded);
await write(
  "src/app/favicon.ico",
  ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(rounded, size) })))),
);
await write("src/app/apple-icon.png", await png(square, 180));
await write("public/icons/icon-192.png", await png(rounded, 192));
await write("public/icons/icon-512.png", await png(rounded, 512));
await write("public/icons/maskable-512.png", await png(maskable, 512));
await write(
  "src/app/opengraph-image.png",
  await sharp(Buffer.from(ogSvg()), { density: 144 }).resize(1200, 630).png({ compressionLevel: 9 }).toBuffer(),
);
await write(
  "src/app/opengraph-image.alt.txt",
  "Comic Updator logo: a pink comic speech bubble with an upward arrow, beside the tagline 'New manhwa & manhua debuts, tracked daily'.",
);
