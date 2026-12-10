// Explainer-section figures (round 7, part E). Registered in index.ts.
// Frame transactions: src/figures/ft-figs.ts. leanVM: src/figures/lvm-figs.ts.
import type { Figure } from './types';
import { ftRules, ftApprove, ftGas, ftSponsor, ftMempool } from './ft-figs';
import { lvmMachine, lvmBus, lvmCommit, lvmKeccak, lvmSwaps } from './lvm-figs';

export const EXPLAINER_FIGURES: Record<string, Figure> = Object.fromEntries(
  [ftRules, ftApprove, ftGas, ftSponsor, ftMempool, lvmMachine, lvmBus, lvmCommit, lvmKeccak, lvmSwaps].map((f) => [f.name, f]),
);
