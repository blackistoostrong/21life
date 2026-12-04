import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { source, cutoutSource, assetsDir, publicDir, paddedSeal } from './seal-assets.mjs';
import { embedPngOrigin } from './png-provenance.mjs';

// Keep the approved opaque master intact. UI marks use the image_gen cutout.
await fs.copyFile(source, path.join(assetsDir, 'brand-master.png'));
for (const [directory, file, size, scale] of [
  [assetsDir, 'brand-logo-transparent.png', 1254, 0.84],
  [assetsDir, 'logo.png', 1024, 0.84],
  [publicDir, 'logo-transparent.png', 1024, 0.84],
  [assetsDir, 'splash-icon.png', 512, 0.84],
]) {
  await (await paddedSeal(size, scale, cutoutSource)).toFile(path.join(directory, file));
  await embedPngOrigin(path.join(directory, file),
    `Origin: public/brand/sigillo-transparent.png; image_gen background-extraction with native alpha. Deterministic sharp resize and centered transparent padding to ${size}x${size}, source square scale ${scale}. No matte generation, recoloring or alpha thresholding. See public/brand/sigillo-transparent-generation.json for exact source generation prompt.`);
  console.log(`Wrote ${file} (${size}x${size}, genuine transparent background and gaps)`);
}
for (const [file, size] of [['icon.png', 1024], ['favicon.png', 192]]) {
  await sharp(source).resize(size, size).removeAlpha().png().toFile(path.join(assetsDir, file));
  console.log(`Wrote assets/${file} (${size}x${size}, original full-color seal)`);
}
