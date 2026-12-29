/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--c-${name}) / <alpha-value>)`

export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: token('canvas'),
        surface: token('surface'),
        'surface-2': token('surface-2'),
        border: token('border'),
        text: token('text'),
        muted: token('muted'),
        primary: token('primary'),
        'primary-contrast': token('primary-contrast'),
        success: token('success'),
        warning: token('warning'),
        danger: token('danger'),
        focus: token('focus'),
      },
      ringColor: {
        DEFAULT: token('focus'),
      },
    },
  },
  plugins: [],
}
