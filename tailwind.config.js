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
          50: '#eef7ef',
          100: '#d7ecd9',
          500: '#4CAF50',
          600: '#2E7D32',
          700: '#1B5E20',
        },
        bosphorus: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          600: '#0F766E',
          700: '#115E59',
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
