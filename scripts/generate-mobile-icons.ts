import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SOURCE_SVG = path.join(ROOT, "public", "brand", "07_icone_app.svg");
const OUT_DIR = path.join(ROOT, "public", "icons");
const APP_APPLE_ICON = path.join(ROOT, "src", "app", "apple-icon.png");
const BG_COLOR = { r: 0x20, g: 0x2a, b: 0x27, alpha: 1 };

async function generate() {
  if (!fs.existsSync(SOURCE_SVG)) {
    throw new Error(`Logo source not found: ${SOURCE_SVG}`);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const svgBuffer = fs.readFileSync(SOURCE_SVG);

  // 192x192 standard icon
  await sharp(svgBuffer, { density: 384 })
    .resize(192, 192)
    .flatten({ background: BG_COLOR })
    .png()
    .toFile(path.join(OUT_DIR, "icon-192.png"));

  // 512x512 standard icon
  await sharp(svgBuffer, { density: 384 })
    .resize(512, 512)
    .flatten({ background: BG_COLOR })
    .png()
    .toFile(path.join(OUT_DIR, "icon-512.png"));

  // 512x512 maskable icon (~80% safe zone centered on solid #202A27)
  const innerBuffer = await sharp(svgBuffer, { density: 384 })
    .resize(408, 408)
    .flatten({ background: BG_COLOR })
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: BG_COLOR,
    },
  })
    .composite([{ input: innerBuffer, gravity: "center" }])
    .png()
    .toFile(path.join(OUT_DIR, "icon-maskable-512.png"));

  // 180x180 apple-touch-icon (iOS Home Screen requires opaque PNG)
  const appleBuffer = await sharp(svgBuffer, { density: 384 })
    .resize(180, 180)
    .flatten({ background: BG_COLOR })
    .png()
    .toBuffer();

  fs.writeFileSync(path.join(OUT_DIR, "apple-touch-icon.png"), appleBuffer);
  fs.writeFileSync(APP_APPLE_ICON, appleBuffer);

  console.log("Mobile icons generated successfully from public/brand/07_icone_app.svg");
}

generate().catch((err) => {
  console.error(err);
  process.exit(1);
});
