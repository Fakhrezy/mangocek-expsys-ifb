const warna = (v) => `hsl(var(--${v}) / <alpha-value>)`;
const pasangan = (v) => ({ DEFAULT: warna(v), foreground: warna(`${v}-foreground`) });

module.exports = {
  content: ['./public/index.html', './src/**/*.js'],
  theme: {
    container: { center: true, padding: '1.25rem', screens: { lg: '1080px' } },
    extend: {
      fontFamily: { sans: ['Plus Jakarta Sans Variable', 'Segoe UI', 'sans-serif'] },
      colors: {
        border: warna('border'), input: warna('input'), ring: warna('ring'),
        background: warna('background'), foreground: warna('foreground'),
        primary: pasangan('primary'), secondary: pasangan('secondary'), muted: pasangan('muted'),
        accent: pasangan('accent'), destructive: pasangan('destructive'), card: pasangan('card'),
      },
      borderRadius: { lg: 'var(--radius)', md: 'calc(var(--radius) - 2px)', sm: 'calc(var(--radius) - 4px)' },
      keyframes: {
        'accordion-down': { from: { height: 0 }, to: { height: 'var(--radix-accordion-content-height)' } },
        'accordion-up': { from: { height: 'var(--radix-accordion-content-height)' }, to: { height: 0 } },
      },
      animation: { 'accordion-down': 'accordion-down 0.2s ease-out', 'accordion-up': 'accordion-up 0.2s ease-out' },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
