/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/hooks/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        paper: 'rgb(var(--color-paper) / <alpha-value>)',
        surface: 'rgb(var(--color-surface) / <alpha-value>)',
        pure: 'rgb(var(--color-pure) / <alpha-value>)',
        ink: 'rgb(var(--color-ink) / <alpha-value>)',
        'ink-secondary': 'rgb(var(--color-ink-secondary) / <alpha-value>)',
        'ink-muted': 'rgb(var(--color-ink-muted) / <alpha-value>)',
        hairline: 'rgb(var(--color-hairline) / <alpha-value>)',
        attention: 'rgb(var(--color-attention) / <alpha-value>)',
        'studio-success': 'rgb(var(--color-studio-success) / <alpha-value>)',
        'studio-warning': 'rgb(var(--color-studio-warning) / <alpha-value>)',
        'studio-danger': 'rgb(var(--color-studio-danger) / <alpha-value>)',
      },
      fontFamily: {
        display: ['var(--font-display)', 'sans-serif'],
        sans: ['var(--font-sans)', 'sans-serif'],
      },
      fontSize: {
        'display-xl': [
          'var(--text-display-xl)',
          { lineHeight: '0.96', letterSpacing: '-0.04em' },
        ],
        'display-lg': [
          'var(--text-display-lg)',
          { lineHeight: '1.05', letterSpacing: '-0.03em' },
        ],
        'display-md': [
          'var(--text-display-md)',
          { lineHeight: '1.12', letterSpacing: '-0.025em' },
        ],
        'label-tech': [
          'var(--text-label-tech)',
          { lineHeight: '1.3', letterSpacing: '0.06em' },
        ],
        badge: [
          'var(--text-badge)',
          { lineHeight: '1.1', letterSpacing: '0.02em' },
        ],
      },
      spacing: {
        gutter: 'var(--space-gutter)',
        section: 'var(--space-section)',
        'section-sm': 'var(--space-section-sm)',
        card: 'var(--space-card)',
        'card-sm': 'var(--space-card-sm)',
        header: 'var(--size-header)',
        stage: 'var(--size-stage)',
        'stage-lg': 'var(--size-stage-lg)',
        thumb: 'var(--size-thumb)',
        swatch: 'var(--size-swatch)',
        sidebar: 'var(--size-sidebar)',
        'sidebar-collapsed': 'var(--size-sidebar-collapsed)',
      },
      maxWidth: {
        studio: 'var(--max-width-studio)',
        'prose-studio': 'var(--max-width-prose)',
      },
      borderRadius: {
        sharp: 'var(--radius-sharp)',
        subtle: 'var(--radius-subtle)',
        pill: 'var(--radius-pill)',
      },
      boxShadow: {
        gallery: '0 24px 60px -24px rgb(var(--color-ink) / 0.12)',
        soft: '0 10px 30px -12px rgb(var(--color-ink) / 0.08)',
      },
    },
  },
  plugins: [],
};
