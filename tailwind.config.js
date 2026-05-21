/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        eti: {
          50: '#eef6ff', 100: '#d9eaff', 200: '#b8d6ff', 300: '#8bbaff',
          400: '#5694ff', 500: '#2d6dff', 600: '#1853e6', 700: '#1241b3',
          800: '#0f348a', 900: '#0c2a6e',
        },
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
