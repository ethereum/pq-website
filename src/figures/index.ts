// Every isometric figure on the site, by name. Figures are built at build time; only their states
// reach the browser.
import type { Figure } from './types';
import { frames } from './frames';
import { leanvm } from './leanvm';
import { protocol } from './protocol';
import { tree } from './tree';
import { groupsFigure } from './groups';

export const FIGURES: Record<string, Figure> = {
  frames,
  leanvm,
  protocol,
  tree,
  groups: groupsFigure,
};
export type FigureName = keyof typeof FIGURES;
