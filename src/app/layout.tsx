import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Plataforma RENOVA — Reciclando Sonrisas",
  description:
    "De la capacitación al financiamiento verificable por hitos.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="scroll-smooth overflow-x-hidden">
      <head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Red+Hat+Mono:wght@500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="text-light-on-surface font-body antialiased overflow-x-hidden">
        <div className="min-h-screen w-full max-w-full min-w-0 flex flex-col overflow-x-hidden app-concrete-surface">
          {children}
        </div>
      </body>
    </html>
  );
}
