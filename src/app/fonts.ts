import localFont from "next/font/local";

// Self-hosted Latin subsets (OFL, see src/assets/fonts/OFL.txt), so builds need no network
export const inter = localFont({
  src: "../assets/fonts/inter-latin-var.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
});

export const barlowCondensed = localFont({
  src: [
    { path: "../assets/fonts/barlow-condensed-latin-600.woff2", weight: "600" },
    { path: "../assets/fonts/barlow-condensed-latin-700.woff2", weight: "700" },
  ],
  variable: "--font-barlow-condensed",
  display: "swap",
});

export const jetbrainsMono = localFont({
  src: "../assets/fonts/jetbrains-mono-latin-var.woff2",
  weight: "100 800",
  variable: "--font-jetbrains-mono",
  display: "swap",
});
