/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#000000',
        card: '#0a0a0a',
        ring: 'rgba(255, 255, 255, 0.145)',
        accent: '#52a8ff',
        success: '#62c073',
        muted: '#999999',
        chip: '#1f1f1f',
        cta: '#ffffff',
        'cta-text': '#121212',
      },
      fontFamily: {
        display: ['"Inter Display"', '"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', '"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        pill: '100px',
        square: '0px',
      },
      letterSpacing: {
        headline: '-0.06em',
        metric: '-0.06em',
      },
    },
  },
  plugins: [],
};
