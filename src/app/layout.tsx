import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "StudyPilot AI — Your Personal AI Learning Companion",
  description:
    "Plan your studies, generate smart revision notes, query PDFs with page citations, and master topics with AI quizzes.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} dark`}>
      <body className="min-h-screen bg-primary font-sans text-ink selection:bg-accent/30 selection:text-ink">
        {children}
      </body>
    </html>
  );
}
