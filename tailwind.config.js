/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: {
          950: '#08090c',
          900: '#0c0e13',
          850: '#11141b',
          800: '#161a23',
          700: '#1e2430',
          600: '#2a3140',
        },
        acid: '#c6f24e',
        amber: '#f5a524',
        cyan: '#5ad1e6',
      },
    },
  },
  plugins: [],
};
