/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Plus Jakarta Sans', 'sans-serif'], serif: ['DM Serif Display', 'serif'] },
      colors: {
        navy: '#0A192F', brand: '#2A5A27', 'brand-hover': '#3A7A35', 'brand-light': '#4CAF50',
        gold: '#F5A623', orange: '#F5A623', 'gold-dark': '#C89B3C', surface: '#F9FAFB', border: '#E5E7EB',
        ink: '#111827', 'ink-2': '#374151', 'ink-3': '#6B7280', 'ink-4': '#9CA3AF',
        'green-lt': '#F0FDF4', danger: '#EF4444', amber: '#F59E0B',
      },
      fontSize: {
        '2xs': ['0.65rem', { lineHeight: '1rem' }],
        'xs':  ['0.72rem', { lineHeight: '1.1rem' }],
        'sm':  ['0.82rem', { lineHeight: '1.25rem' }],
        'base':['0.9rem',  { lineHeight: '1.5rem' }],
        'md':  ['1rem',    { lineHeight: '1.5rem' }],
        'lg':  ['1.1rem',  { lineHeight: '1.6rem' }],
        'xl':  ['1.3rem',  { lineHeight: '1.75rem' }],
        '2xl': ['1.5rem',  { lineHeight: '2rem' }],
        'hero':['clamp(2.2rem, 8vw, 3.5rem)', { lineHeight: '1.1' }],
      },
      boxShadow: { card: '0 4px 6px rgba(0,0,0,0.05)', modal: '0 10px 25px rgba(0,0,0,0.1)' },
      borderRadius: { sm: '8px', md: '12px', lg: '16px', full: '9999px' },
      spacing: { content: '16px' },
    },
  },
  plugins: [],
}
