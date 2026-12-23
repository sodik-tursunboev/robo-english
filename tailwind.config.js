/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        body: ['var(--font-body)', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: '#0B0D12',
        sub: '#5B6270',
        line: '#E4E3DC',
        mist: '#ECEBE5',
        brand: { DEFAULT: '#2B59FF', dark: '#1D43D8', soft: '#E9EEFF' },
        lime: { DEFAULT: '#D4FF3A', soft: '#F3FCD2' },
        good: { DEFAULT: '#12B76A', soft: '#E3F8EE' },
        bad: { DEFAULT: '#F04438', soft: '#FEECEB' },
        amber: { DEFAULT: '#F79009', soft: '#FEF3E2' },
        violet: { DEFAULT: '#7A5AF8', soft: '#EFEBFF' },
        cyan: { DEFAULT: '#06AED4', soft: '#E0F6FB' },
        orange: { DEFAULT: '#FF6A13', soft: '#FFEDE2' },
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,0.04), 0 12px 32px -18px rgba(16,24,40,0.20)',
        lift: '0 2px 4px rgba(16,24,40,0.05), 0 22px 44px -20px rgba(16,24,40,0.32)',
      },
      keyframes: {
        rise: { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        pop: { '0%': { opacity: '0', transform: 'scale(0.96)' }, '100%': { opacity: '1', transform: 'scale(1)' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        ring: { '0%': { transform: 'scale(1)', opacity: '0.5' }, '100%': { transform: 'scale(1.6)', opacity: '0' } },
        eq: { '0%,100%': { transform: 'scaleY(0.35)' }, '50%': { transform: 'scaleY(1)' } },
      },
      animation: {
        rise: 'rise 0.4s cubic-bezier(0.2,0.7,0.2,1) both',
        pop: 'pop 0.3s cubic-bezier(0.2,0.7,0.2,1) both',
        float: 'float 4s ease-in-out infinite',
        shimmer: 'shimmer 1.6s linear infinite',
        ring: 'ring 1.4s ease-out infinite',
        eq: 'eq 0.9s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
