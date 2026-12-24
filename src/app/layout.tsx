import type { Metadata } from "next";
import { Inter, Fraunces } from "next/font/google";
import { BRAND_NAME } from "@/components/brand-mark";
import "./globals.css";

const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

const fraunces = Fraunces({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
  axes: [],
  fallback: ["Georgia", "serif"],
});

export const metadata: Metadata = {
  title: { default: BRAND_NAME, template: `%s | ${BRAND_NAME}` },
  description: "Point of sale, stock and accounts for shops",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body
        className="min-h-full flex flex-col"
        style={{ fontFamily: "var(--font-body, system-ui, sans-serif)" }}
      >
        {children}
      </body>
    </html>
  );
}
