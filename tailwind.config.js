/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#FF7A00',
          'orange-hover': '#E66E00',
          'orange-light': '#FFF5EB',
          'orange-border': '#FFE0C2',
          black: '#171717',
          'black-card': '#1E1E1E',
          'black-subtle': '#2A2A2A',
          white: '#FFFFFF',
          gray: {
            50: '#F9FAFB',
            100: '#F3F4F6',
            200: '#E5E7EB',
            300: '#D1D5DB',
            400: '#9CA3AF',
            500: '#6B7280',
            600: '#4B5563',
            700: '#374151',
            800: '#1F2937',
            900: '#111827',
          }
        },
        status: {
          active: {
            bg: '#ECFDF5',
            text: '#059669',
            border: '#A7F3D0',
            dot: '#10B981'
          },
          expired: {
            bg: '#FEF2F2',
            text: '#DC2626',
            border: '#FECACA',
            dot: '#EF4444'
          },
          pending: {
            bg: '#FFFBEB',
            text: '#D97706',
            border: '#FDE68A',
            dot: '#F59E0B'
          },
          purple: {
            bg: '#F5F3FF',
            text: '#7C3AED',
            border: '#DDD6FE'
          }
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        subtle: '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px 0 rgba(0, 0, 0, 0.03)',
        card: '0 4px 6px -1px rgba(0, 0, 0, 0.04), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
        highlight: '0 0 15px rgba(255, 122, 0, 0.15)',
      }
    },
  },
  plugins: [],
}
