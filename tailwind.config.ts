import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-dm-sans)", "system-ui", "sans-serif"],
      },
      colors: {
        ink: {
          bg: "#0f1218",
          surface: "#171b24",
          border: "#2a3140",
          text: "#e8eaef",
          muted: "#8b95a8",
        },
        accent: {
          DEFAULT: "#5b8cff",
          dim: "#3d5fb8",
        },
      },
      boxShadow: {
        card: "0 18px 50px rgba(0, 0, 0, 0.35)",
      },
      backgroundImage: {
        "page-radial":
          "radial-gradient(1200px 600px at 10% -10%, #1a2233 0%, #0f1218 55%)",
        "btn-primary": "linear-gradient(180deg, #6b96ff, #5b8cff)",
        "brand-mark": "linear-gradient(145deg, #5b8cff, #7c3aed)",
      },
    },
  },
  plugins: [],
};

export default config;
