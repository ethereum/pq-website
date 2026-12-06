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
        accent: 'var(--accent)',
        'accent-2': 'var(--accent-2)',
        display: 'var(--display)',
        link: 'var(--link)',
        label: 'var(--label)',
      },
      fontFamily: {
        // The display face (the class font-serif, kept so markup does not change): Figtree Black.
        serif: ['Figtree', 'system-ui', 'sans-serif'],
        // The body face (the class font-body): the same Figtree variable file, 400 to 700.
        body: ['Figtree', 'system-ui', 'sans-serif'],
        // Labels, tags, buttons and the nav: Cutive Mono, one weight (400).
        mono: ['Cutive Mono', 'Courier New', 'monospace'],
      },
      // The type scale: values live in src/styles/global.css (:root, --fs-* and --lh-*).
      fontSize: {
        hero: ['var(--fs-hero)', { lineHeight: 'var(--lh-hero)' }],
        display: ['var(--fs-display)', { lineHeight: 'var(--lh-display)' }],
        h1: ['var(--fs-h1)', { lineHeight: 'var(--lh-h1)' }],
        h2: ['var(--fs-h2)', { lineHeight: 'var(--lh-h2)' }],
        h3: ['var(--fs-h3)', { lineHeight: 'var(--lh-h3)' }],
        lead: ['var(--fs-lead)', { lineHeight: 'var(--lh-lead)' }],
        body: ['var(--fs-body)', { lineHeight: 'var(--lh-body)' }],
        small: ['var(--fs-small)', { lineHeight: 'var(--lh-small)' }],
        'mono-data': ['var(--fs-mono-data)', { lineHeight: 'var(--lh-mono-data)' }],
        'mono-label': ['var(--fs-mono-label)', { lineHeight: 'var(--lh-mono-label)', letterSpacing: 'var(--ls-mono-label)' }],
      },
    },
  },
  plugins: [],
};
