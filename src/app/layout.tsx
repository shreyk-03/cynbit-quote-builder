import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "Website Quote Builder | Concept for Cynbit",
  description: "Describe the website you need and see which package fits, with an itemised price.",
  robots: { index: false }, // a prototype should not compete with cynbit.in in search
};
export const viewport: Viewport = { themeColor: "#f5fafb" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
