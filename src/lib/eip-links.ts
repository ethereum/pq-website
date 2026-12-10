// An EIP named in body text becomes a link to its page on Forkcast: "EIP-8141", and the spelled-out
// "Ethereum Improvement Proposal (EIP) 7702". Returns HTML, with the text escaped.
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const EIP = /Ethereum Improvement Proposal \(EIP\) (\d{3,5})|\bEIP-(\d{3,5})\b/g;

export const forkcastEip = (n: string | number) => `https://forkcast.org/eips/${n}/`;

export function linkEips(text: string) {
  let out = '';
  let at = 0;
  for (const m of text.matchAll(EIP)) {
    out += esc(text.slice(at, m.index));
    out += `<a href="${forkcastEip(m[1] ?? m[2])}" class="eip-link link-draw" target="_blank" rel="noopener">${esc(m[0])}</a>`;
    at = m.index! + m[0].length;
  }
  return out + esc(text.slice(at));
}
