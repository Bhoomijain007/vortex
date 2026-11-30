/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        fintech: {
          dark: '#0B0F17',
          card: '#141C2A',
          cardBorder: '#1F2E45',
          cardHover: '#1B2538',
          mint: '#10B981',
          mintLight: '#34D399',
          mintDark: '#059669',
          amber: '#F59E0B',
          amberLight: '#FBBF24',
          coral: '#EF4444',
          coralLight: '#F87171',
          slateText: '#94A3B8',
          lightText: '#F8FAFC'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
