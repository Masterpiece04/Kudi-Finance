import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kudi — AI Financial Companion",
  description: "Manage your money effortlessly through natural conversation. Log expenses, track spending, and get smart insights — no forms required.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Imbue:opsz,wght@10..100,100..900&family=SUSE+Mono:ital,wght@0,100..800;1,100..800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
