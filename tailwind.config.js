/** @type {import('tailwindcss').Config} */
const colors = require('tailwindcss/colors');
const withMT = require("@material-tailwind/react/utils/withMT");

module.exports = withMT({
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // Tailwind v4 replaced the old gray palette with slate/neutral.
      // add gray alias pointing to slate so legacy classes (text-gray-900 etc.) still work.
      colors: {
        gray: colors.slate,
        brand: {
          primary: '#c9975c',
          'primary-light': '#754630',
          secondary: '#756276',
          accent: '#9a623d',
          dark: '#f2e8d8',
          light: '#fffaf3',
        },
      },
    },
  },
  plugins: [],
});
