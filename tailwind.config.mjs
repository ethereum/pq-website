/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        text: 'var(--text)',
        'text-secondary': 'var(--text-secondary)',
        line: 'var(--line)',
        dot: 'var(--dot)',
      },
      fontFamily: {
        serif: ['Playfair Display', 'Georgia', 'serif'],
        'body-serif': ['Source Serif 4', 'Georgia', 'serif'],
        mono: ['IBM Plex Mono', 'Courier New', 'monospace'],
      },
      maxWidth: {
        content: '780px',
        'content-narrow': '680px',
        'content-form': '560px',
      },
      fontSize: {
        hero: ['10vw', { lineHeight: '0.95', letterSpacing: '-0.02em' }],
        'hero-md': ['8vw', { lineHeight: '0.95', letterSpacing: '-0.02em' }],
        'section-title': ['clamp(36px, 5vw, 64px)', { lineHeight: '1.1' }],
        'page-title': ['clamp(40px, 6vw, 72px)', { lineHeight: '1', letterSpacing: '-0.02em' }],
        body: ['17px', { lineHeight: '1.8' }],
        label: ['11px', { letterSpacing: '0.2em' }],
        'mono-sm': ['12px', { letterSpacing: '0.15em' }],
        'mono-xs': ['10px', { letterSpacing: '0.12em' }],
      },
    },
  },
  plugins: [],
};
