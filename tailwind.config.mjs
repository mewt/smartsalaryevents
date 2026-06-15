/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,ts,tsx,vue,svelte,md,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#28b86a', // SmartSalaryPro brand green
          50: '#e9f8f0',
          100: '#c8eeda',
          600: '#28b86a',
          700: '#1f9656',
          800: '#176f40',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
