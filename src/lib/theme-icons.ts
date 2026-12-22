// The theme switch's three icons, one for each choice: for the switch itself
// (src/components/ThemeSwitch.astro) and for the one a game builds (src/lib/game-top.ts).
export const THEME_ICONS = [
  { id: 'system', icon: '<rect x="1.75" y="2.75" width="12.5" height="8.5" /><path d="M5.5 13.75h5M8 11.25v2.5" />' },
  { id: 'light', icon: '<circle cx="8" cy="8" r="2.75" /><path d="M8 1.25v1.5M8 13.25v1.5M1.25 8h1.5M13.25 8h1.5M3.23 3.23l1.06 1.06M11.71 11.71l1.06 1.06M3.23 12.77l1.06-1.06M11.71 4.29l1.06-1.06" />' },
  { id: 'dark', icon: '<path d="M13.5 9.6A5.75 5.75 0 0 1 6.4 2.5a5.75 5.75 0 1 0 7.1 7.1z" />' },
];
