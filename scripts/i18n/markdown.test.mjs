// The Markdown twins of translated pages (markdown.mjs): node --test, npm run test:i18n.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pageToMarkdown } from './markdown.mjs';

const at = { url: 'https://pq.ethereum.org/es/plan/', source: 'https://pq.ethereum.org/plan/' };
const md = (main, opts = {}) => pageToMarkdown(`<!DOCTYPE html><html lang="es"><head><meta name="description" content="Resumen."></head><body><nav>Menú</nav><main>${main}</main></body></html>`, { ...at, ...opts });
const body = (main, opts) => md(`<h1>El plan</h1>${main}`, opts).split('> Resumen.\n')[1].trim();

test('the header names the page, its language and the English it translates', () => {
  const out = md('<p>Antes</p><h1>El plan</h1><script type="application/ld+json">{"dateModified":"2026-12-29"}</script>');
  assert.equal(out, '---\nurl: https://pq.ethereum.org/es/plan/\nlanguage: es\ntranslation_of: https://pq.ethereum.org/plan/\nlast_modified: 2026-12-29\n---\n\n# El plan\n\n> Resumen.\n\nAntes\n');
});

test('a heading links its section once; links are absolute', () => {
  assert.equal(body('<section id="path"><h2>Camino</h2><h3>Detalle</h3><p>Lee <a href="/es/faq/#q-x">esto</a>.</p></section>'),
    '## [Camino](https://pq.ethereum.org/es/plan/#path)\n\n### Detalle\n\nLee [esto](https://pq.ethereum.org/es/faq/#q-x).');
});

test('a FAQ item keeps its question and closed answer, and links its current id, not an older one', () => {
  assert.equal(body('<div class="faq-item" id="q-now"><span id="q-old" data-faq-alias></span><h3><button class="faq-question" aria-expanded="false"><span>¿Qué?</span><span aria-hidden="true">v</span></button></h3><div><p>Esto.</p></div></div>'),
    '### [¿Qué?](https://pq.ethereum.org/es/plan/#q-now)\n\nEsto.');
});

test('a hidden detail panel is kept and links its box; controls and script-only labels are left out', () => {
  assert.equal(body('<button id="path-a">A</button><div data-panel="a" hidden><h3>Pausa</h3><p>El 7 de enero.</p></div><p>5 ene <span hidden>Hoy</span></p><svg><title>x</title></svg>'),
    '### [Pausa](https://pq.ethereum.org/es/plan/#path-a)\n\nEl 7 de enero.\n\n5 ene');
});

test('lists, labels beside values, tables and omitted blocks', () => {
  assert.equal(body('<ul><li><b>Uno</b><span>dos</span></li><li>Tres<ul><li>cuatro</li></ul></li></ul><table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>x|y</td></tr></table><div id="log"><p>fuera</p></div>', { omit: ['log'] }),
    '- **Uno** dos\n- Tres\n  - cuatro\n\n| A | B |\n|---|---|\n| 1 | x\\|y |');
});
