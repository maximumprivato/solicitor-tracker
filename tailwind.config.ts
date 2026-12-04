import type { Config } from 'tailwindcss';

const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: '1rem' },
    extend: {
      colors: {
        bg: token('bg'),
        ink: token('ink'),
        muted: token('muted'),
        line: token('line'),
        soft: token('soft'),
        accent: { DEFAULT: token('accent'), text: token('accent-text'), tint: token('accent-tint') },
        success: { DEFAULT: token('success'), tint: token('success-tint') },
        danger: { DEFAULT: token('danger'), tint: token('danger-tint') },
        warning: { DEFAULT: token('warning'), text: token('warning-text'), tint: token('warning-tint') },
        info: { DEFAULT: token('info'), tint: token('info-tint') },
      },
      fontFamily: {
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-body)', 'sans-serif'],
      },
      maxWidth: { content: '1240px' },
      borderWidth: { 3: '3px' },
      keyframes: {
        'sheet-in': { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        'sheet-out': { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(100%)' } },
        'sheet-up': { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
      },
      animation: {
        'sheet-in': 'sheet-in 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        'sheet-out': 'sheet-out 160ms ease-in',
        'sheet-up': 'sheet-up 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        'fade-in': 'fade-in 150ms ease-out',
      },
    },
  },
  plugins: [],
};
export default config;
