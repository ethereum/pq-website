// Each page's OG image, rendered at build time from the site image's design (public/og-image-v2.svg):
// the page's name, a line on what it holds, and its address. Text is set in the same fonts as the
// site image (src/assets/og/, SIL Open Font License), so the render does not depend on the build
// machine's fonts. The homepage keeps /og-image-v2.png.
import type { APIRoute, GetStaticPaths } from 'astro';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { PAGE_IDS, PAGES, type PageId } from '../../lib/seo';

// Paths from the project root: the build runs this from a bundled chunk, so import.meta.url is not here.
const font = (f: string) => resolve('src/assets/og', f);
const FONTS = [font('Figtree-Black.ttf'), font('JetBrainsMono-Regular.ttf')];

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The large line shrinks so it never runs into the drawing on the right (x 700). */
const fit = (text: string, max: number, perChar: number) => Math.min(max, Math.floor(620 / (text.length * perChar)));

function svg(id: PageId) {
  const p = PAGES[id];
  const big = fit(p.name, 96, 0.6);
  const sub = fit(p.og!, 44, 0.56);
  const path = `PQ.ETHEREUM.ORG${p.path.replace(/\/$/, '').toUpperCase()}`;
  const template = readFileSync(resolve('public/og-image-v2.svg'), 'utf8');
  return template
    .replace(/>Mission PQAI<\/text>/, ` font-size="${big}">${esc(p.name)}</text>`)
    .replace(/ font-size="96"/, '')
    .replace(/>Futureproof Ethereum<\/text>/, ` font-size="${sub}">${esc(p.og!)}</text>`)
    .replace(/ font-size="44"/, '')
    .replace(/>SECURING THE PROTOCOL FOR THE NEXT CENTURY AND BEYOND</, '>MISSION PQAI · FUTUREPROOF ETHEREUM<')
    .replace(/>TRANSITION · ROADMAP · RECORD · RESOURCES · FAQ</, '>POST-QUANTUM AND AI-ERA SECURITY FOR ETHEREUM<')
    .replace(/>PQ\.ETHEREUM\.ORG</, `>${esc(path)}<`);
}

export const getStaticPaths = (() => PAGE_IDS.filter((id) => PAGES[id].og).map((id) => ({ params: { page: id } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => {
  const png = new Resvg(svg(params.page as PageId), {
    font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'Figtree' },
    fitTo: { mode: 'width', value: 1200 },
  }).render().asPng();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
