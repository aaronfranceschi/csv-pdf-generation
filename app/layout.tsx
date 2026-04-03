import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Interview PDFs",
  description:
    "Turn your interview CSV export into print-ready PDFs—cover, article, and bio in one file.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${dmSans.variable} min-h-screen bg-ink-bg bg-page-radial font-sans antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
