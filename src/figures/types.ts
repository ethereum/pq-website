// An isometric figure is data: parts placed in world units, the states it moves between, and a text
// description. src/components/iso/IsoFigure.astro draws it; src/lib/iso-runtime.ts animates it.
import type { Face, V3 } from '../lib/iso';

export type Part = {
  id: string;
  faces: Face[];
  /** Shown in the margin when the pointer is over this part, which lifts slightly. */
  label?: string;
  /** Moves at a constant speed while playing (a conveyor), instead of easing between states. */
  steady?: boolean;
};

export type State = {
  /** The margin readout while this state shows. */
  label: string;
  /** Offsets along the isometric axes, in world units, from each part's drawn position. */
  move?: Record<string, V3>;
  /** Parts drawn solid. One per state carries the emphasis. */
  lit?: string[];
  /** Parts not shown. */
  hide?: string[];
  /** How much of a part's draw-in strokes is drawn, 0 to 1. */
  draw?: Record<string, number>;
  /** Time to reach this state when playing, in ms. */
  ms?: number;
};

export type Figure = {
  name: string;
  /** Short accessible name (role="img"). */
  title: string;
  /** What the mechanism shows, for screen readers. */
  desc: string;
  parts: Part[];
  /** World points the drawing must fit, including where parts travel. */
  bounds: V3[];
  rest: State;
  /** Hover or focus: a slight explosion along one axis. Optional; parts with labels lift on their own. */
  preview?: State;
  /** Click, Enter or Space plays these in order (2 to 4 s in all); arrow keys step through them. */
  play: State[];
  /** States other parts of the page can select by name (the iso-state event). */
  named?: Record<string, State>;
  /** The point of the figure, one line, shown under the drawing in the label style. */
  caption?: string;
  /** Where the work stands, as a claim mark: a brief id (its claim and status are read from
   *  resources.json), or a claim and a label given here. A swap animation never implies done. */
  status?: { brief: string; label?: string } | { claim: string; label: string };
  /** Staged figures: a dot per stage under the drawing; a dot (or an arrow key) jumps to play[state]. */
  stages?: { label: string; state: number }[];
  /** The part that lifts on hover or keyboard focus, when the pointer is not over another labeled part. */
  focus?: string;
  /** A switch of the figure's own (only "Is my account exposed?"): its label, and the named states for off and on. */
  toggle?: { label: string; off: string; on: string };
  /** Margin note shown under the caption (for example "Signature scheme still being compared"). */
  note?: string;
};

export const up = (z: number): V3 => [0, 0, z];
