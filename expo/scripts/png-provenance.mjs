import { Buffer } from 'node:buffer';
import fs from 'node:fs/promises';

// PNG tEXt metadata only: preserve every existing image-data byte and RGBA value.
// Uses the same key read by Impeccable embed-prompt --read / --scan.
export async function embedPngOrigin(file, origin) {
  const png = await fs.readFile(file);
  const payload = Buffer.from(`impeccable:prompt\0${origin}`, 'latin1');
  const typeAndData = Buffer.concat([Buffer.from('tEXt'), payload]);
  let crc = 0xffffffff;
  for (const byte of typeAndData) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  const chunk = Buffer.alloc(payload.length + 12);
  chunk.writeUInt32BE(payload.length, 0);
  typeAndData.copy(chunk, 4);
  chunk.writeUInt32BE((crc ^ 0xffffffff) >>> 0, chunk.length - 4);
  // Sharp-generated PNGs have no previous provenance; place before IEND.
  await fs.writeFile(file, Buffer.concat([png.subarray(0, -12), chunk, png.subarray(-12)]));
}
