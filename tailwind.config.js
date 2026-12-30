/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        koha: {
          50: '#fef2f2',
          100: '#fee2e2',
          500: '#ef4444',
          600: '#e00000',
          700: '#b90000',
        },
        bosphorus: {
          50: '#fff1f2',
          100: '#ffe4e6',
          600: '#be123c',
          700: '#9f1239',
        },
        rami: {
          bg: '#F8F7F4',
          card: '#FFFFFF',
          ink: '#1E293B',
          stone: '#E7E5DF',
        },
      },
    },
  },
  plugins: [],
};
