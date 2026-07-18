/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        yosilat: {
          gold: '#EBC73D',
          goldDark: '#B8952E',
          goldLight: '#FFE68A',
          black: '#0A0A0F',
          charcoal: '#161620',
          surface: '#1E1E2A',
          surface2: '#26263A',
          garis: 'rgba(235,199,61,0.12)',
          merah: '#E5484D',
          hijau: '#2FB170',
          amber: '#EBC73D',
        },
      },
      backgroundImage: {
        'yosilat-hero': 'linear-gradient(135deg, #0A0A0F 0%, #1a1a2e 50%, #0A0A0F 100%)',
        'yosilat-gold': 'linear-gradient(135deg, #EBC73D 0%, #B8952E 100%)',
        'yosilat-glow': 'radial-gradient(circle at 20% 20%, rgba(235,199,61,0.15) 0%, transparent 45%), radial-gradient(circle at 80% 70%, rgba(235,199,61,0.08) 0%, transparent 40%)',
      },
      fontFamily: {
        display: ['Anton', 'sans-serif'],
        body: ['Plus Jakarta Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        soft: '0 10px 30px rgba(0,0,0,0.35)',
        kuat: '0 20px 45px rgba(0,0,0,0.5)',
        gold: '0 6px 0 #7A5F1B',
      },
      keyframes: {
        apung: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        sabetan: {
          '0%': { opacity: 0, transform: 'translateX(0) scaleX(0.4)' },
          '15%': { opacity: 0.9 },
          '55%': { opacity: 0.4 },
          '100%': { opacity: 0, transform: 'translateX(140%) scaleX(1)' },
        },
        kedip: { '50%': { opacity: 0.2 } },
      },
      animation: {
        apung: 'apung 6s ease-in-out infinite',
        sabetan: 'sabetan 3.6s ease-in-out infinite',
        kedip: 'kedip 1.6s infinite',
      },
    },
  },
  plugins: [],
};