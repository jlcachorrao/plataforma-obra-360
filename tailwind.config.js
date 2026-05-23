export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        obra: {
          ink: '#17202a',
          line: '#d7dee8',
          soft: '#f4f7fb',
          brand: '#1677ff',
          green: '#0f9f6e',
          amber: '#f59e0b',
          rose: '#e11d48',
        },
      },
    },
  },
  plugins: [],
};
