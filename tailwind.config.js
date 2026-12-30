/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)'],
        sans: ['var(--font-body)'],
        mono: ['var(--font-mono)'],
      },
      colors: {
        ground: 'var(--color-ground)',
        stage: 'var(--color-stage)',
        surface: 'var(--color-surface)',
        raised: 'var(--color-raised)',
        line: 'var(--color-line)',
        'line-strong': 'var(--color-line-strong)',
        ink: 'var(--color-ink)',
        muted: 'var(--color-muted)',
        faint: 'var(--color-faint)',
        signal: {
          DEFAULT: 'var(--color-signal)',
          ink: 'var(--color-signal-ink)',
          soft: 'var(--color-signal-soft)',
          strong: 'var(--color-signal-strong)',
        },
        rec: {
          DEFAULT: 'var(--color-rec)',
          soft: 'var(--color-rec-soft)',
        },
        velocity: 'var(--color-velocity)',
        scrim: 'var(--color-scrim)',
        code: {
          bg: 'var(--code-bg)',
          comment: 'var(--code-comment)',
          punct: 'var(--code-punct)',
          selector: 'var(--code-selector)',
          prop: 'var(--code-prop)',
          keyword: 'var(--code-keyword)',
          fn: 'var(--code-fn)',
          value: 'var(--code-value)',
          string: 'var(--code-string)',
        },
      },
    },
  },
  plugins: [],
};
