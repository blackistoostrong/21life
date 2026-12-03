import path from 'node:path';
import { assetsDir, paddedSeal, adaptiveScale } from './seal-assets.mjs';

// Protect actual artwork inside Android's safe circle; only the unchanged dark
// square's background corners can extend beyond it. Never cut out the artwork.
const scale = await adaptiveScale();
await (await paddedSeal(1024, scale)).toFile(path.join(assetsDir, 'adaptive-icon.png'));
console.log(`Wrote adaptive-icon.png (1024x1024; ${scale * 100}% square, seal inside Android safe circle)`);
