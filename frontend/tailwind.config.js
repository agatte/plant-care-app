/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        serif: ['Lora', 'Georgia', 'serif'],
        sans: ['Raleway', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#15803d',
          700: '#166534',
          800: '#14532d',
          900: '#0f1a14',
        },
        accent: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#FBBF24',
          500: '#D97706',
          600: '#B45309',
        },
        water: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38BDF8',
          500: '#0EA5E9',
          600: '#0369A1',
        },
        surface: {
          light: '#F5F2ED',
          card: '#FFFFFF',
          darkBg: '#0f1a14',
          darkCard: '#1a2e23',
        },
        border: {
          light: '#DED9D0',
          dark: '#2d4a3a',
        },
        earth: {
          50: '#fdf8f3',
          100: '#f5ede4',
          200: '#e8ddd0',
          300: '#d4c4b0',
          400: '#C4B09A',
          500: '#A89279',
        },
      },
      borderRadius: {
        'organic': '24px',
        'organic-sm': '16px',
      },
      boxShadow: {
        'natural': '0 8px 32px rgba(0,0,0,0.06)',
        'natural-lg': '0 16px 48px rgba(0,0,0,0.08)',
        'natural-hover': '0 12px 40px rgba(0,0,0,0.1)',
      },
      animation: {
        'fade-slide-up': 'fadeSlideUp 0.4s ease-out',
        'fade-slide-left': 'fadeSlideLeft 0.35s ease-out',
        'fade-slide-right': 'fadeSlideRight 0.35s ease-out',
        'shimmer': 'shimmer 1.5s ease-in-out infinite',
        'pulse-ring': 'pulseRing 2s ease-in-out infinite',
      },
      keyframes: {
        fadeSlideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeSlideLeft: {
          '0%': { opacity: '0', transform: 'translateX(24px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        fadeSlideRight: {
          '0%': { opacity: '0', transform: 'translateX(-24px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        pulseRing: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
    },
  },
  plugins: [],
}
