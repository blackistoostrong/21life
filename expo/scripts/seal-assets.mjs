import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
// Canonical approved master ships with the app; generation must also work in CI
// where the exploratory artifacts directory is intentionally absent.
export const source = path.join(root, 'public/logo-def.png');
// image_gen background-extraction sibling; original approved master is immutable.
export const cutoutSource = path.join(root, 'public/brand/sigillo-transparent.png');
export const assetsDir = path.join(root, 'expo/assets');
export const publicDir = path.join(root, 'public');
export const transparent = { r: 0, g: 0, b: 0, alpha: 0 };

// Used only to measure artwork against the approved near-black ground. This
// threshold never changes source RGB or alpha and never creates a cutout.
export const artworkThreshold = 18;
export const androidSafeDiameter = 66 / 108;
export const androidSafetyMargin = 0.012;

export async function artworkRadius(input) {
  const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let radius = 0;
  const centerX = (info.width - 1) / 2;
  const centerY = (info.height - 1) / 2;
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const index = (y * info.width + x) * info.channels;
      if (Math.max(data[index], data[index + 1], data[index + 2]) > artworkThreshold) {
        radius = Math.max(radius, Math.hypot(x - centerX, y - centerY));
      }
    }
  }
  return radius / info.width;
}

export async function adaptiveScale() {
  // Round down to a hundredth, leaving margin for resize interpolation.
  const maximum = (androidSafeDiameter / 2 - androidSafetyMargin) / await artworkRadius(source);
  return Math.floor(maximum * 100) / 100;
}

// Preserve supplied native alpha. No chroma-keying, thresholding or custom matte.
export async function paddedSeal(size, scale, input = source) {
  const side = Math.round(size * scale);
  const seal = await sharp(input).resize(side, side).png().toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: transparent } })
    .composite([{ input: seal, gravity: 'center' }]).png();
}
