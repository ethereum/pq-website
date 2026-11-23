// Every isometric figure on the site, by name. Figures are built at build time; only their states
// reach the browser.
import type { Figure } from './types';
import { frames } from './frames';
import { leanvm } from './leanvm';
import { protocol } from './protocol';
import { tree } from './tree';
import { groupsFigure } from './groups';
import { inflight } from './inflight';
import { tldrChanging, tldrStands, tldrTarget, tldrNext } from './tldr';
import { layerAccounts, layerConsensus, layerData, layerCode } from './layers';
import { sizes } from './sizes';

export const FIGURES: Record<string, Figure> = {
  frames,
  leanvm,
  protocol,
  tree,
  groups: groupsFigure,
  inflight,
  'tldr-changing': tldrChanging,
  'tldr-stands': tldrStands,
  'tldr-target': tldrTarget,
  'tldr-next': tldrNext,
  'layer-accounts': layerAccounts,
  'layer-consensus': layerConsensus,
  'layer-data': layerData,
  'layer-code': layerCode,
  sizes,
};
// Built from page data where they are used: gatesFigure (src/figures/gates.ts) and forksFigure (forks.ts).
export type FigureName = keyof typeof FIGURES;
