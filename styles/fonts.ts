import localFont from "next/font/local"

/*
 * The site's webfonts, self-hosted through next/font: the files are hashed
 * into /_next/static/media and preloaded. Each font only sets a CSS variable
 * on <html> (app/root-document.tsx); styles/tailwind.css maps it to the
 * `font-maison-mono` / `font-amarillo` utilities and the body font.
 */

export const maisonMono = localFont({
  src: [
    { path: "./fonts/MaisonMono-Light.woff2", weight: "300", style: "normal" },
    { path: "./fonts/MaisonMono.woff2", weight: "400", style: "normal" },
    { path: "./fonts/MaisonMono-Italic.woff2", weight: "400", style: "italic" },
    { path: "./fonts/MaisonMono-Bold.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  variable: "--font-maison-mono-face",
})

export const amarillo = localFont({
  src: "./fonts/AmarilloUSAF.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  variable: "--font-amarillo-face",
})

/** Classes that declare the font variables, for <html>. */
export const fontVariables = `${maisonMono.variable} ${amarillo.variable}`
