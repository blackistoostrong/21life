import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { source, cutoutSource, publicDir, paddedSeal, adaptiveScale, artworkRadius, androidSafeDiameter, androidSafetyMargin } from './seal-assets.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.join(scriptDir, '..', 'assets');
const assets = {
  master: { file: 'brand-master.png', size: 1254, alpha: false },
  transparentMaster: { file: 'brand-logo-transparent.png', size: 1254, alpha: true },
  logo: { file: 'logo.png', size: 1024, alpha: true },
  icon: { file: 'icon.png', size: 1024, alpha: false },
  adaptiveIcon: { file: 'adaptive-icon.png', size: 1024, alpha: true },
  splashIcon: { file: 'splash-icon.png', size: 512, alpha: true },
  favicon: { file: 'favicon.png', size: 192, alpha: false },
};

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function embeddedProvenance(file) {
  const png = fs.readFileSync(file);
  for (let offset = 8; offset < png.length;) {
    const length = png.readUInt32BE(offset);
    const type = png.toString('ascii', offset + 4, offset + 8);
    const value = png.toString('latin1', offset + 8, offset + 8 + length);
    if (type === 'tEXt' && value.startsWith('impeccable:prompt\0')) return value.slice(18);
    offset += length + 12;
  }
  return '';
}

async function transparentRatio(filePath) {
  const { data, info } = await sharp(filePath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let transparent = 0;
  for (let index = 3; index < data.length; index += info.channels) {
    if (data[index] < 16) transparent += 1;
  }
  return transparent / (info.width * info.height);
}

for (const [name, expected] of Object.entries(assets)) {
  const filePath = path.join(assetsDir, expected.file);
  assert(fs.existsSync(filePath), `Missing brand asset: ${expected.file}`);
  const metadata = await sharp(filePath).metadata();
  assert(
    metadata.width === expected.size && metadata.height === expected.size,
    `${expected.file}: expected ${expected.size}x${expected.size}`,
  );
  if (expected.alpha) {
    const ratio = await transparentRatio(filePath);
    assert(ratio > 0.2, `${expected.file}: transparent safe area is missing`);
  } else {
    assert(!metadata.hasAlpha, `${expected.file}: launcher asset must be opaque`);
  }
  console.log(`OK ${name}: ${expected.size}x${expected.size}`);
}

assert(
  !fs.existsSync(path.join(assetsDir, 'logo-wordmark.png')),
  'Obsolete logo-wordmark.png must be removed',
);

console.log('All brand transparency and launcher safe-area checks passed.');

for (const file of [path.join(assetsDir, 'brand-master.png'), path.join(publicDir, 'logo-def.png')]) {
  assert(fs.readFileSync(file).equals(fs.readFileSync(source)), `${file}: approved master bytes changed`);
}
const provenance = JSON.parse(fs.readFileSync(path.join(publicDir, 'brand/asset-provenance.json'), 'utf8'));
assert(createHash('sha256').update(fs.readFileSync(source)).digest('hex') === provenance.approvedSeal.sha256,
  'Canonical source changed from the approved raster');
assert(createHash('sha256').update(fs.readFileSync(cutoutSource)).digest('hex') === provenance.transparentSeal.sha256,
  'Transparent derived source changed');
const cutout = await sharp(cutoutSource).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const generation = JSON.parse(fs.readFileSync(path.join(publicDir, 'brand/sigillo-transparent-generation.json'), 'utf8'));
assert(embeddedProvenance(cutoutSource) === generation.prompt, 'Cutout generation prompt metadata missing or changed');
assert(createHash('sha256').update(cutout.data).digest('hex') === provenance.transparentSeal.rgbaSha256,
  'Metadata embedding changed cutout RGBA');
assert(cutout.info.width === 1254 && cutout.info.height === 1254, 'Cutout framing changed');
const alphaAt = (x, y) => cutout.data[(y * cutout.info.width + x) * 4 + 3];
// These samples distinguish a true cutout from an opaque plate on padded alpha:
// exterior and internal breathing gap transparent; die faces stay near opaque.
for (const [x, y] of [[100, 100], [250, 627], [1030, 500]]) {
  assert(alphaAt(x, y) < 16, `Cutout background at ${x},${y} is not transparent`);
}
for (const [x, y] of [[627, 627], [500, 800], [650, 880]]) {
  assert(alphaAt(x, y) >= 245, `Dark green die face at ${x},${y} was erased`);
}
assert(await transparentRatio(cutoutSource) > 0.5, 'Cutout background removal missing');
for (const [file, size, scale] of [
  ['brand-logo-transparent.png', 1254, 0.84], ['logo.png', 1024, 0.84],
  ['splash-icon.png', 512, 0.84], ['adaptive-icon.png', 1024, await adaptiveScale()],
]) {
  const actual = await sharp(path.join(assetsDir, file)).raw().toBuffer();
  const expected = await (await paddedSeal(size, scale, file === 'adaptive-icon.png' ? source : cutoutSource)).raw().toBuffer();
  assert(actual.equals(expected), `${file}: artwork differs from approved full-color source`);
  if (file !== 'adaptive-icon.png') {
    assert(embeddedProvenance(path.join(assetsDir, file)).startsWith('Origin: public/brand/sigillo-transparent.png;'),
      `${file}: derivative origin metadata missing`);
  }
}
const adaptiveRadius = await artworkRadius(path.join(assetsDir, 'adaptive-icon.png'));
assert(adaptiveRadius < androidSafeDiameter / 2 - androidSafetyMargin,
  'Android visible seal exceeds guaranteed safe circle with margin');
console.log(`Android artwork radius ${(adaptiveRadius * 1024).toFixed(2)}px; safe radius ${(androidSafeDiameter / 2 * 1024).toFixed(2)}px`);
assert(fs.readFileSync(path.join(publicDir, 'logo-transparent.png')).equals(
  fs.readFileSync(path.join(assetsDir, 'logo.png'))), 'Web and native logo differ');
for (const [file, size] of [['icon.png', 1024], ['favicon.png', 192]]) {
  const actual = await sharp(path.join(assetsDir, file)).raw().toBuffer();
  const expected = await sharp(source).resize(size, size).removeAlpha().raw().toBuffer();
  assert(actual.equals(expected), `${file}: opaque artwork differs from approved source`);
}

const ico = fs.readFileSync(path.join(publicDir, 'favicon.ico'));
assert(ico.readUInt16LE(2) === 1 && ico.readUInt16LE(4) === 2, 'Invalid ICO header');
for (let index = 0; index < 2; index += 1) {
  const entry = 6 + index * 16;
  const length = ico.readUInt32LE(entry + 8);
  const offset = ico.readUInt32LE(entry + 12);
  assert(offset >= 38 && offset + length <= ico.length, 'Invalid ICO image offset');
  const image = await sharp(ico.subarray(offset, offset + length)).metadata();
  assert(image.width === [16, 32][index], 'ICO resolution mismatch');
}
for (const [file, size] of [['favicon-32.png', 32], ['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  const actual = await sharp(path.join(publicDir, file)).raw().toBuffer();
  const expected = await sharp(path.join(assetsDir, 'icon.png')).resize(size, size).raw().toBuffer();
  assert(actual.equals(expected), `${file}: web icon differs from launcher artwork`);
}
console.log('Approved master, genuine-alpha cutout, opaque die faces, derivatives, Android safe circle and web ICO/PNG checks passed.');
