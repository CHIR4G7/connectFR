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
        background: '#F3F2EF',
        surface: '#FFFFFF',
        elevated: '#EDEFF1',
        'text-primary': '#191919',
        'text-secondary': '#666666',
        border: '#E0E0E0',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        'card': '8px',
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0,0,0,0.08)',
        'card-hover': '0 2px 8px rgba(0,0,0,0.12)',
      },
    },
  },
  plugins: [],
}
