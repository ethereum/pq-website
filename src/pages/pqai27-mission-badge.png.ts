// The mission badge as a square image to download (the button in the homepage's mission callout):
// 1080 by 1080 with a transparent background, the badge in the middle, upright, 820px across
// (enlarged from its 640px file). Drawn at build time.
import type { APIRoute } from 'astro';
import { resolve } from 'node:path';
import sharp from 'sharp';

const SIZE = 1080, BADGE = 820;
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

export const GET: APIRoute = async () => {
  const badge = await sharp(resolve('public/mission-badge.webp')).resize(BADGE, BADGE, { fit: 'contain', background: CLEAR, kernel: 'lanczos3' }).png().toBuffer();
  const at = (SIZE - BADGE) / 2;
  const png = await sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: CLEAR } })
    .composite([{ input: badge, left: at, top: at }])
    .png({ compressionLevel: 9 }).toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
