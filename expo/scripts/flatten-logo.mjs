import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { source, assetsDir, publicDir, paddedSeal } from './seal-assets.mjs';

// The approved raster includes its own dark ground. Never tint or mask it.
await fs.copyFile(source, path.join(assetsDir, 'brand-master.png'));
for (const [directory, file, size, scale] of [
  [assetsDir, 'brand-logo-transparent.png', 1254, 0.84],
  [assetsDir, 'logo.png', 1024, 0.84],
  [publicDir, 'logo-transparent.png', 1024, 0.84],
  [assetsDir, 'splash-icon.png', 512, 0.84],
]) {
  await (await paddedSeal(size, scale)).toFile(path.join(directory, file));
  console.log(`Wrote ${file} (${size}x${size}, transparent outer padding)`);
}
for (const [file, size] of [['icon.png', 1024], ['favicon.png', 192]]) {
  await sharp(source).resize(size, size).removeAlpha().png().toFile(path.join(assetsDir, file));
  console.log(`Wrote assets/${file} (${size}x${size}, original full-color seal)`);
}
