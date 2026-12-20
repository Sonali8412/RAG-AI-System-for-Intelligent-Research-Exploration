import type { Metadata } from "next";
import { Inter, Spline_Sans_Mono } from "next/font/google";

import { AuthProvider } from "@/context/auth-context";
import "@/styles/globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const splineSansMono = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-spline-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "RAISE — AI Retrieval-Augmented Intelligent Research Exploration",
  description:
    "Discover authentic academic literature, generate evidence-grounded summaries, and explore research papers with verifiable citations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${splineSansMono.variable}`}>
      <body className="min-h-screen bg-background-canvas text-text-slate">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
