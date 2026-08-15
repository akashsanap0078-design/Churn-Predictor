/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        bg:      '#0d1117',
        surface: '#161b22',
        border:  '#30363d',
        accent:  '#4f86f7',
        danger:  '#f85149',
        success: '#3fb950',
        warning: '#d29922',
        muted:   '#8b949e',
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.45s ease both',
      },
      keyframes: {
        fadeInUp: {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
