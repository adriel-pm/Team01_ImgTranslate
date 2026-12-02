import type { Config } from "tailwindcss";

/**
 * Design tokens for ImgTranslate.
 *
 * WHY custom tokens instead of raw Tailwind palette classes (bg-blue-600 etc.):
 * every teammate reaching for a slightly different grey is how a UI starts
 * looking accidental. Naming the colors forces one shared vocabulary -- and
 * it is why the whole app could switch to a dark theme by changing only the
 * values below. Every component uses these names, never a raw colour.
 *
 * The names are roles, not colours: paper is "the background", ink is "the
 * main text". So bg-accent text-paper (the primary button) stays correct in
 * dark mode: dark text on a light blue button.
 *
 * Dark theme contrast (WCAG AA needs 4.5:1 for body text, 3:1 for large
 * text/UI):
 *   ink       on paper  -> 15.0:1
 *   muted     on paper  ->  7.7:1   (on wash: 7.1:1)
 *   accent    on paper  ->  8.4:1   (links, focus ring)
 *   paper     on accent ->  8.4:1   (text on the primary button)
 *   danger    on paper  ->  8.0:1   (error messages)
 */
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: "#11161F", // page background: a deep blue-slate, not flat black
        wash: "#181E2A", // raised surfaces: inputs, result panels, cards
        line: "#2A3242", // hairline borders
        ink: "#E7EAF0", // primary text
        muted: "#A1A9B8", // secondary text, helper copy
        accent: {
          DEFAULT: "#8DB0FF", // primary actions, links, focus ring
          hover: "#A7C2FF",
          press: "#C0D3FF",
          wash: "#1B2640", // tinted background behind accent icons
        },
        danger: "#FF8B85", // validation + auth errors
      },
      fontFamily: {
        // Bound to the CSS variable set by next/font in app/layout.tsx.
        sans: ["var(--font-plex-sans)", "system-ui", "sans-serif"],
      },
      maxWidth: {
        // ~62 characters. Keeps body copy in the comfortable reading range.
        prose: "34rem",
      },
      spacing: {
        // Minimum accessible touch target. Used as min-h-touch / min-w-touch.
        touch: "2.75rem", // 44px
      },
      borderRadius: {
        control: "0.5rem", // buttons + inputs share one radius
      },
      keyframes: {
        // the landing page viewfinder: one pass top to bottom, then gone
        scan: {
          "0%": { top: "6%", opacity: "0" },
          "15%": { opacity: "1" },
          "85%": { opacity: "1" },
          "100%": { top: "92%", opacity: "0" },
        },
      },
      animation: {
        scan: "scan 2.2s ease-in-out 0.4s 1 both",
      },
    },
  },
  plugins: [],
};

export default config;
