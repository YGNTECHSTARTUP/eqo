/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        // EcoQuest RPG Color Palette
        primary: {
          DEFAULT: "hsl(142, 76%, 36%)", // Eco Green
          foreground: "hsl(355, 20%, 98%)",
          50: "hsl(138, 62%, 93%)",
          100: "hsl(140, 60%, 85%)",
          200: "hsl(141, 59%, 74%)",
          300: "hsl(142, 58%, 58%)",
          400: "hsl(142, 69%, 45%)",
          500: "hsl(142, 76%, 36%)",
          600: "hsl(142, 85%, 28%)",
          700: "hsl(142, 78%, 23%)",
          800: "hsl(143, 70%, 19%)",
          900: "hsl(144, 61%, 16%)",
        },
        secondary: {
          DEFAULT: "hsl(204, 100%, 40%)", // Energy Blue
          foreground: "hsl(0, 0%, 100%)",
          50: "hsl(204, 100%, 95%)",
          100: "hsl(204, 100%, 88%)",
          200: "hsl(204, 100%, 78%)",
          300: "hsl(204, 100%, 65%)",
          400: "hsl(204, 100%, 53%)",
          500: "hsl(204, 100%, 40%)",
          600: "hsl(204, 100%, 32%)",
          700: "hsl(204, 100%, 26%)",
          800: "hsl(204, 100%, 21%)",
          900: "hsl(204, 100%, 17%)",
        },
        accent: {
          DEFAULT: "hsl(45, 100%, 51%)", // Gold/Energy
          foreground: "hsl(26, 83%, 14%)",
          50: "hsl(48, 100%, 96%)",
          100: "hsl(48, 96%, 89%)",
          200: "hsl(48, 97%, 77%)",
          300: "hsl(45, 97%, 64%)",
          400: "hsl(43, 96%, 56%)",
          500: "hsl(45, 100%, 51%)",
          600: "hsl(35, 100%, 44%)",
          700: "hsl(29, 100%, 37%)",
          800: "hsl(26, 90%, 30%)",
          900: "hsl(22, 82%, 24%)",
        },
        destructive: {
          DEFAULT: "hsl(0, 84%, 60%)",
          foreground: "hsl(0, 0%, 98%)",
        },
        muted: {
          DEFAULT: "hsl(210, 40%, 96%)",
          foreground: "hsl(215, 13%, 65%)",
        },
        popover: {
          DEFAULT: "hsl(0, 0%, 100%)",
          foreground: "hsl(222, 84%, 5%)",
        },
        card: {
          DEFAULT: "hsl(0, 0%, 100%)",
          foreground: "hsl(222, 84%, 5%)",
        },
        border: "hsl(214, 32%, 91%)",
        input: "hsl(214, 32%, 91%)",
        ring: "hsl(142, 76%, 36%)",
        background: "hsl(0, 0%, 100%)",
        foreground: "hsl(222, 84%, 5%)",
        
        // RPG Game specific colors
        energy: {
          low: "hsl(0, 84%, 60%)", // Red for low energy
          medium: "hsl(45, 100%, 51%)", // Yellow for medium
          high: "hsl(142, 76%, 36%)", // Green for high
        },
        rarity: {
          common: "hsl(210, 40%, 96%)",
          rare: "hsl(204, 100%, 40%)",
          epic: "hsl(271, 81%, 56%)",
          legendary: "hsl(45, 100%, 51%)",
        }
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "slide-in": {
          from: { transform: "translateY(10px)", opacity: "0" },
          to: { transform: "translateY(0)", opacity: "1" },
        },
        "scale-in": {
          from: { transform: "scale(0.95)", opacity: "0" },
          to: { transform: "scale(1)", opacity: "1" },
        },
        "pulse-glow": {
          "0%, 100%": { boxShadow: "0 0 20px hsl(142, 76%, 36%)" },
          "50%": { boxShadow: "0 0 40px hsl(142, 76%, 36%)" },
        },
        "energy-flow": {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        }
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.5s ease-out",
        "slide-in": "slide-in 0.3s ease-out",
        "scale-in": "scale-in 0.2s ease-out",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
        "energy-flow": "energy-flow 2s linear infinite",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        heading: ["Orbitron", "system-ui", "sans-serif"], // Futuristic font for RPG elements
        mono: ["JetBrains Mono", "monospace"],
      },
      fontSize: {
        'xs': '0.75rem',
        'sm': '0.875rem',
        'base': '1rem',
        'lg': '1.125rem',
        'xl': '1.25rem',
        '2xl': '1.5rem',
        '3xl': '1.875rem',
        '4xl': '2.25rem',
        '5xl': '3rem',
        'display': '4rem',
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
        '128': '32rem',
      },
      zIndex: {
        '60': '60',
        '70': '70',
        '80': '80',
        '90': '90',
        '100': '100',
      }
    },
  },
  plugins: [require("tailwindcss-animate")],
}