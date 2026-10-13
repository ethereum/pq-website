// The published Cambridge agenda. This is the source of truth: the build reads it directly and
// fetches nothing. Frozen from the organisers' sheet (hash 219bd7bd0106) on 13 October 2026, after
// the workshop. To re-import from a sheet, run `npx tsx scripts/freeze-agenda.ts`.
export type Room = 'elena' | 'sibilla';
export type Kind = 'talk' | 'workshop' | 'keynote' | 'welcome' | 'debrief' | 'idea';
export interface Speaker { name: string; role?: 'moderator' | 'intro' }
export interface Session { room: Room; start: string; end: string; kind: Kind; title: string; speakers: Speaker[] }
export interface Break { start: string; end: string; title: string; location?: string }
export interface Day {
  id: string; label: string; date: string;
  tracks: Record<Room, string>;
  breaks: Break[];
  sessions: Session[];
  dinnerTalks?: { location: string; talks: { title: string; speakers: Speaker[] }[] };
}

export const event = {
  name: 'Post-Quantum Research Workshop',
  city: 'Cambridge, UK',
  timezone: 'Europe/London',
  rooms: { elena: 'Elena Hall', sibilla: 'Sibilla Room' } as Record<Room, string>,
};

const p = (...names: string[]): Speaker[] => names.map((name) => ({ name }));
const mod = (name: string): Speaker => ({ name, role: 'moderator' });

export const days: Day[] = [
  {
    id: 'day-1', label: 'Day 1', date: '2026-10-10',
    tracks: { elena: 'Performance', sibilla: 'Privacy' },
    breaks: [
      { start: '08:30', end: '09:00', title: 'Doors open' },
      { start: '12:30', end: '13:30', title: 'Lunch' },
      { start: '15:00', end: '15:30', title: 'Coffee' },
      { start: '17:30', end: '18:00', title: 'Walk to Westminster College' },
    ],
    sessions: [
      { room: 'elena', start: '09:00', end: '10:00', kind: 'welcome', title: 'defensive acceleration', speakers: p('Justin Drake') },
      { room: 'elena', start: '10:00', end: '11:00', kind: 'keynote', title: '𝔹itℤ are all you need', speakers: p('Albert Garreta', 'Remco Bloemen') },
      { room: 'elena', start: '11:00', end: '11:30', kind: 'talk', title: 'fast binary field RISC-V proving', speakers: p('Srinath Setty') },
      { room: 'sibilla', start: '11:00', end: '12:30', kind: 'workshop', title: 'PQ Tachyon', speakers: [mod('Ulrich Habock')] },
      { room: 'elena', start: '11:30', end: '12:30', kind: 'workshop', title: 'binary field RISC-V zkVMs', speakers: [mod('Emile')] },
      { room: 'elena', start: '13:30', end: '14:00', kind: 'talk', title: 'binary field NVIDIA instructions', speakers: p('Jean-Luc Watson') },
      { room: 'sibilla', start: '13:30', end: '14:00', kind: 'idea', title: 'essentially free zero knowledge?', speakers: p('Emile') },
      { room: 'elena', start: '14:00', end: '14:30', kind: 'talk', title: 'algebraic geometry for SNARKs', speakers: p('Rahul Dalal') },
      { room: 'sibilla', start: '14:00', end: '14:30', kind: 'talk', title: 'Ethereum privacy', speakers: p('Thomas Thiery') },
      { room: 'elena', start: '14:30', end: '15:00', kind: 'talk', title: 'faster Merkleisation', speakers: p('Eylon Yogev', 'Thomas Coratger') },
      { room: 'sibilla', start: '14:30', end: '15:00', kind: 'talk', title: 'Zcash quantum recoverability', speakers: p('Pierre Daix-Moreux', 'Derek Sorensen') },
      { room: 'elena', start: '15:30', end: '16:00', kind: 'talk', title: 'ZisK recursion in Lean 4', speakers: p('Héctor Masip') },
      { room: 'sibilla', start: '15:30', end: '16:00', kind: 'talk', title: 'Provekit local proving', speakers: p('Remco Bloemen') },
      { room: 'elena', start: '16:00', end: '17:30', kind: 'workshop', title: 'recursion.fast', speakers: [mod('Alex Hicks')] },
      { room: 'sibilla', start: '16:00', end: '17:30', kind: 'workshop', title: 'BTC, ETH, WLD, ZEC privacy', speakers: [mod('Ying Tong Lai')] },
      { room: 'elena', start: '18:00', end: '18:15', kind: 'talk', title: '(Westminster College) assembly room', speakers: p('drinks reception') },
      { room: 'elena', start: '18:15', end: '19:30', kind: 'talk', title: '(Westminster College) main hall', speakers: p('dinner') },
      { room: 'elena', start: '19:30', end: '20:30', kind: 'keynote', title: 'qday', speakers: p('Steve Brierly') },
      { room: 'elena', start: '20:30', end: '21:00', kind: 'talk', title: 'open multiplayer research', speakers: p('Sreeram Kannan') },
    ],
  },
  {
    id: 'day-2', label: 'Day 2', date: '2026-10-11',
    tracks: { elena: 'Signatures', sibilla: 'Security' },
    breaks: [
      { start: '08:30', end: '09:00', title: 'Doors open' },
      { start: '12:30', end: '13:30', title: 'A' },
      { start: '15:00', end: '15:30', title: 'Coffee & group photo' },
      { start: '17:30', end: '20:30', title: 'Dinner (self-organised)' },
    ],
    sessions: [
      { room: 'elena', start: '09:00', end: '09:30', kind: 'debrief', title: 'day 1 learnings', speakers: [] },
      { room: 'elena', start: '09:30', end: '10:30', kind: 'keynote', title: 'constrained signing', speakers: p('Matteo Vena', 'Antonio Sanso') },
      { room: 'elena', start: '10:30', end: '11:00', kind: 'talk', title: 'MPC signing', speakers: p('Yash Kondi') },
      { room: 'sibilla', start: '10:30', end: '11:00', kind: 'talk', title: 'Fiat-Shamir', speakers: p('Giacomo Fenzi') },
      { room: 'elena', start: '11:00', end: '12:30', kind: 'workshop', title: 'threshold signing', speakers: [mod('Conor Deegan')] },
      { room: 'sibilla', start: '11:00', end: '12:30', kind: 'workshop', title: 'recursion security', speakers: [mod('Ron Rothblum'), { name: 'Benedikt Wagner', role: 'intro' }] },
      { room: 'elena', start: '13:30', end: '14:00', kind: 'talk', title: 'ROM lower bounds', speakers: p('Iftach Haitner') },
      { room: 'sibilla', start: '13:30', end: '14:00', kind: 'talk', title: 'unifying succinct arguments', speakers: p('Nico Mohnblatt') },
      { room: 'elena', start: '14:00', end: '14:30', kind: 'talk', title: 'QROM Grover barrier', speakers: p('Ziyi Guan') },
      { room: 'sibilla', start: '14:00', end: '14:30', kind: 'talk', title: 'hash-based proofs without hashes', speakers: p('Ron Rothblum') },
      { room: 'elena', start: '14:30', end: '15:00', kind: 'talk', title: '1.5-time signatures and more', speakers: p('Mikhail Kudinov') },
      { room: 'sibilla', start: '14:30', end: '15:00', kind: 'talk', title: 'Ethena cryptanalysis, BLAKE3 tweak', speakers: p('Adrian Hamelink') },
      { room: 'elena', start: '15:30', end: '16:00', kind: 'talk', title: 'leanXMSS/leanSPHINCS in Lean 4', speakers: p('Benedikt Wagner') },
      { room: 'sibilla', start: '15:30', end: '16:00', kind: 'talk', title: 'introducing hashsma.sh', speakers: p('Zooko Wilcox') },
      { room: 'elena', start: '16:00', end: '17:30', kind: 'workshop', title: 'sig.golf', speakers: [mod('Nico Consigny')] },
      { room: 'sibilla', start: '16:00', end: '17:30', kind: 'workshop', title: 'Ethereum hash decision tree', speakers: [mod('Dmitry Khovratovich')] },
    ],
  },
  {
    id: 'day-3', label: 'Day 3', date: '2026-10-12',
    tracks: { elena: 'Succinctness', sibilla: 'Development' },
    breaks: [
      { start: '08:30', end: '09:00', title: 'Doors open' },
      { start: '12:30', end: '13:30', title: 'Lunch' },
      { start: '15:00', end: '15:30', title: 'Coffee' },
      { start: '18:30', end: '20:30', title: 'Dinner', location: 'Murray Edwards College' },
    ],
    sessions: [
      { room: 'elena', start: '09:00', end: '09:30', kind: 'debrief', title: 'day 2 learnings', speakers: [] },
      { room: 'elena', start: '09:30', end: '10:30', kind: 'keynote', title: 'optimised Merkle caps', speakers: p('Pratyush Mishra') },
      { room: 'sibilla', start: '09:30', end: '10:30', kind: 'workshop', title: 'leanSPHINCS roadmapping', speakers: p('KFC') },
      { room: 'elena', start: '10:30', end: '11:00', kind: 'idea', title: 'soundness with collisions?', speakers: p('Eylon Yogev') },
      { room: 'sibilla', start: '10:30', end: '11:00', kind: 'talk', title: 'Ethereum PQ integration', speakers: p('Kev Wedderburn') },
      { room: 'elena', start: '11:00', end: '12:30', kind: 'workshop', title: '<100KiB 128-bit proofs', speakers: [mod('Albert Garreta')] },
      { room: 'sibilla', start: '11:00', end: '12:30', kind: 'workshop', title: 'Ethereum specs in Lean 4', speakers: [mod('Thomas Coratger')] },
      { room: 'elena', start: '13:30', end: '14:00', kind: 'talk', title: 'proximity prize', speakers: p('Giacomo Fenzi') },
      { room: 'sibilla', start: '13:30', end: '14:00', kind: 'talk', title: 'leanDA and da.fast', speakers: p('Francesco Risitano') },
      { room: 'elena', start: '14:00', end: '14:30', kind: 'talk', title: 'digesting better.codes', speakers: p('Ariel Gabizon') },
      { room: 'sibilla', start: '14:00', end: '14:30', kind: 'talk', title: 'Ethlambda experiments', speakers: p('Tomás "Mega" Grüner') },
      { room: 'elena', start: '14:30', end: '15:00', kind: 'talk', title: 'binary counterexamples', speakers: p('Quang Dao') },
      { room: 'sibilla', start: '14:30', end: '15:00', kind: 'talk', title: 'digesting snark.fast', speakers: p('Thomas Coratger') },
      { room: 'elena', start: '15:30', end: '17:00', kind: 'workshop', title: 'better.codes', speakers: [mod('Angus Gruen')] },
      { room: 'sibilla', start: '15:30', end: '16:00', kind: 'talk', title: 'leanVM in Lean 4', speakers: p('Nic Schleicher') },
      { room: 'sibilla', start: '16:00', end: '17:30', kind: 'workshop', title: 'RISC-V zkVMs in Lean 4', speakers: [mod('George Kadianakis')] },
      { room: 'elena', start: '17:00', end: '17:30', kind: 'talk', title: 'generative cryptography', speakers: p('Nicola Greco') },
    ],
  },
];
