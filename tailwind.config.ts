
import type { Config } from "tailwindcss"

const config = {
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
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // View N Vibe Café Color Palette
        'senoa-cream': '#F9F2E9',       // Light background - Cream / Off-White
        'senoa-green': '#3A2E2A',       // Main brand color - Deep Coffee
        'senoa-green-dark': '#2A1F1A',  // Darker version of Deep Coffee
        'senoa-accent': '#C17E5C',      // Accent / CTA - Warm Terracotta
        'senoa-highlight': '#D6B399',   // Secondary highlight - Soft Tan
        'senoa-text': '#4A4A4A',        // Text & contrast - Charcoal Gray
        'senoa-neutral': '#A0A0A0',     // Neutral gray
        'dashboard-bg': '#F9F2E9',      // Dashboard background - Cream
        'coffee-light': '#F9F2E9',
        'coffee-dark': '#3A2E2A',
        'coffee-accent': '#C17E5C',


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
        "icon-pulse": {
          "0%, 100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.2)" },
        },
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        "slow-spin": {
          from: { transform: 'rotate(0deg)' },
          to: { transform: 'rotate(360deg)' },
        },
        marquee: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        locatePing: {
          '0%': { transform: 'scale(0.3)', opacity: '1' },
          '100%': { transform: 'scale(1.5)', opacity: '0' },
        },
        dotBounce: {
          '0%, 80%, 100%': { transform: 'translateY(0)' },
          '40%': { transform: 'translateY(-4px)' },
        },
        addressBlink: {
          '0%, 100%': { backgroundColor: 'rgb(239 246 255 / 0.5)' },
          '50%': { backgroundColor: 'rgb(219 234 254 / 0.8)' },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "icon-pulse": "icon-pulse 1.5s ease-in-out infinite",
        shimmer: 'shimmer 1.5s infinite',
        "slow-spin": "slow-spin 25s linear infinite",
        marquee: 'marquee 25s linear infinite',
      },

    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config

export default config
