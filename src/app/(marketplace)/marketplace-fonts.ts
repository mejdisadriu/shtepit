import { Inter, Nunito } from "next/font/google";

export const marketplaceFont = Inter({
  subsets: ["latin"],
  variable: "--font-marketplace",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/** Hero wordmark — rounded, warm brand type */
export const marketplaceWordmarkFont = Nunito({
  subsets: ["latin"],
  variable: "--font-shtepit-display",
  weight: ["800", "900"],
  display: "swap",
});
