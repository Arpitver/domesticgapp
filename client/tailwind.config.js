/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Poppins', 'Inter', 'system-ui', 'sans-serif'] },
      colors: {
        navy: { 50: '#F1F5FB', 100: '#DCE6F5', 200: '#B9CCEA', 300: '#8AA8D6', 400: '#587FBC', 500: '#365F9F', 600: '#264A82', 700: '#1B3866', 800: '#12294C', 900: '#0B1F3A', 950: '#06142A' },
        teal: { 50: '#EEFCFA', 100: '#D3F7F2', 200: '#A9EDE5', 300: '#6FDDD1', 400: '#34C7B9', 500: '#14B8A6', 600: '#0E9488', 700: '#0F766E' },
      },
      boxShadow: {
        card: '0 1px 2px rgba(11,31,58,.04), 0 8px 24px -8px rgba(11,31,58,.10)',
        lift: '0 2px 4px rgba(11,31,58,.04), 0 20px 40px -12px rgba(11,31,58,.18)',
        glow: '0 10px 30px -8px rgba(20,184,166,.55)',
      },
      keyframes: {
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        pulseRing: { '0%': { transform: 'scale(.8)', opacity: '.8' }, '100%': { transform: 'scale(2.2)', opacity: '0' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: { float: 'float 6s ease-in-out infinite', pulseRing: 'pulseRing 1.8s ease-out infinite' },
    },
  },
  plugins: [],
};
