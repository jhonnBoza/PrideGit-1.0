// Genera todos los tamaños del logo (web, favicon y Android) desde un original.
//   node scripts/logo.mjs [ruta-del-original]
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const at = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const source = process.argv[2] ?? at("web/public/logo.png");
const NAVY = "#0d1f2d";
const clear = { r: 0, g: 0, b: 0, alpha: 0 };

// Recorte circular desde el centro; radius va en píxeles del original (1024).
async function disc(radius, size) {
  const side = radius * 2;
  const mask = Buffer.from(`<svg width="${side}" height="${side}"><circle cx="${radius}" cy="${radius}" r="${radius}"/></svg>`);
  const cut = await sharp(original)
    .extract({ left: 512 - radius, top: 512 - radius, width: side, height: side })
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
  return sharp(cut).resize(size, size).png().toBuffer();
}
const save = (image, path) => sharp(image).toFile(at(path));

const original = await sharp(source).resize(1024, 1024).ensureAlpha().png().toBuffer();
const full = await disc(511, 512);
const cats = 420; // sin el aro: se lee mejor en tamaños chicos

mkdirSync(at("web/public"), { recursive: true });
mkdirSync(at("mobile/assets"), { recursive: true });
await save(await disc(511, 1024), "web/public/logo.png");
await save(await disc(cats, 128), "web/public/logo-small.png");
await save(await disc(cats, 96), "web/app/icon.png");
await save(await sharp(full).resize(180, 180).flatten({ background: NAVY }).png().toBuffer(), "web/app/apple-icon.png");
await save(full, "mobile/assets/logo.png");
for (const size of [192, 512]) {
  await save(await sharp(full).resize(size, size).flatten({ background: NAVY }).png().toBuffer(), `mobile/web/icon-${size}.png`);
}

const res = "mobile/android/app/src/main/res";
for (const [density, scale] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  await save(await disc(511, 48 * scale), `${res}/mipmap-${density}/ic_launcher.png`);
  // Icono adaptable: lienzo de 108 dp del que el teléfono muestra unos 72.
  const margin = 18 * scale;
  const foreground = await sharp(await disc(511, 72 * scale))
    .extend({ top: margin, bottom: margin, left: margin, right: margin, background: clear })
    .png()
    .toBuffer();
  await save(foreground, `${res}/mipmap-${density}/ic_launcher_foreground.png`);
}
