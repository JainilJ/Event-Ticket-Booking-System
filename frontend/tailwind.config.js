/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cerulean: '#227C9D',
        seagreen: '#17C3B2',
        apricot: '#FFCB77',
        floral: '#FEF9EF',
        grapefruit: '#FE6D73'
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
