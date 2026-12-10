import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Orbitron, Press_Start_2P } from "next/font/google";
import "./globals.css";

const bric = Bricolage_Grotesque({ subsets: ["latin"], weight: ["500", "700", "800"], variable: "--f-bric" });
const orb = Orbitron({ subsets: ["latin"], weight: ["500", "700", "900"], variable: "--f-orb" });
const pix = Press_Start_2P({ subsets: ["latin"], weight: "400", variable: "--f-pix" });

export const metadata: Metadata = {
  title: "X and O",
  description: "Neon tic-tac-toe with power-ups, story mode, daily rewards and customizable themes.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bric.variable} ${orb.variable} ${pix.variable}`}>
      <body>{children}</body>
    </html>
  );
}
