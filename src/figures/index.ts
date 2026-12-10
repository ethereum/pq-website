// Every isometric figure on the site, by name. Figures are built at build time; only their states
// reach the browser.
import type { Figure } from './types';
import { frames } from './frames';
import { leanvm } from './leanvm';
import { protocol } from './protocol';
import { tree } from './tree';
import { groupsFigure } from './groups';
import { inflight } from './inflight';
import { tldrChanging, tldrTarget, tldrNext } from './tldr';
import { layerAccounts, layerAccountsAlt, layerConsensus, layerData, layerCode } from './layers';
import { sizes } from './sizes';
import { EXPLAINER_FIGURES } from './explainer-figs';
import { PAGE_FIGURES } from './page-figs';
import { HEADER_FIGURES } from './page-headers';

export const FIGURES: Record<string, Figure> = {
  frames,
  leanvm,
  protocol,
  tree,
  groups: groupsFigure,
  inflight,
  'tldr-changing': tldrChanging,
  'tldr-target': tldrTarget,
  'tldr-next': tldrNext,
  'layer-accounts': layerAccounts,
  'layer-accounts-alt': layerAccountsAlt,
  'layer-consensus': layerConsensus,
  'layer-data': layerData,
  'layer-code': layerCode,
  sizes,
  ...EXPLAINER_FIGURES,
  ...PAGE_FIGURES,
  ...HEADER_FIGURES,
};
// Built from page data where they are used: gatesFigure (gates.ts), forksFigure (forks.ts) and
// standsFigure (tldr.ts, the TL;DR's "Where it stands").
export type FigureName = keyof typeof FIGURES;
