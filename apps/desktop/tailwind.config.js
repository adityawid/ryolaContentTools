/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/renderer/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: '#0f0f0f',
          alt: '#1a1a1a',
          hover: '#252525',
        },
        accent: {
          DEFAULT: '#6366f1',
          secondary: '#8b5cf6',
        },
      },
    },
  },
  plugins: [],
};
