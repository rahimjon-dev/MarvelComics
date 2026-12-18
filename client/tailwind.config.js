/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        marvel: {
          bg: '#090909',
          secondary: '#141414',
          card: '#1C1C1C',
          red: '#E62429',
          redDark: '#B8161B',
          text: '#FFFFFF',
          muted: '#A1A1AA',
        },
      },
      fontFamily: {
        display: ['"Bebas Neue"', '"Oswald"', 'Impact', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        marvel: '0 10px 30px -10px rgba(230, 36, 41, 0.45)',
        card: '0 14px 36px -14px rgba(0, 0, 0, 0.85)',
      },
    },
  },
  plugins: [],
};

