/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#0A66C2',
        'primary-hover': '#004182',
        secondary: '#057642',
        success: '#057642',
        warning: '#F59E0B',
        error: '#D32F2F',
        background: '#F7F8FA',
        surface: '#FFFFFF',
        elevated: '#F1F3F6',
        'text-primary': '#14171F',
        'text-secondary': '#5B6472',
        border: '#E4E7EC',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        'card': '16px',
      },
      boxShadow: {
        'card': '0 1px 2px rgba(16,24,40,0.06)',
        'card-hover': '0 8px 24px rgba(16,24,40,0.10)',
      },
    },
  },
  plugins: [],
}
