const path = require('path');

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    path.resolve(__dirname, 'index.html'),
    path.resolve(__dirname, 'src/**/*.{js,ts,jsx,tsx}'),
  ],
  theme: {
    extend: {
      colors: {
        teal: {
          50: '#effcf9',
          100: '#d3f6ee',
          200: '#a7ecde',
          300: '#6ddbc8',
          400: '#34c3ac',
          500: '#16a68f',
          600: '#0f8573',
          700: '#0e6a5d',
          800: '#0f554c',
          900: '#0f4640',
          950: '#062a27',
        },
        amber: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
          950: '#451a03',
        },
      },
    },
  },
  plugins: [],
};
