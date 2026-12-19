import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#18334A",
          dark: "#102334",
          light: "#244765",
        },
        teal: {
          DEFAULT: "#367C78",
          dark: "#29615E",
          light: "#EAF3F2",
        },
        paper: "#F5F4EF",
        ochre: {
          DEFAULT: "#D6A34D",
          soft: "#FBF5E8",
          border: "#E6CFA0",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-manrope)", "var(--font-inter)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
