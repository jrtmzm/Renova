import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StellarWalletProvider } from "@/components/stellar/StellarWalletProvider";

export const metadata: Metadata = {
  title: "Plataforma RENOVA — Reciclando Sonrisas",
  description:
    "De la capacitación al financiamiento verificable por hitos.",
};

export const viewport: Viewport = {
  themeColor: "#1d4e35",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className="scroll-smooth motion-reduce:scroll-auto overflow-x-hidden"
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..600&family=Instrument+Sans:wght@500;600;700&family=Red+Hat+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="text-light-on-surface font-body antialiased overflow-x-hidden">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-light-primary focus:text-light-on-primary focus:px-gutter-lg focus:py-gutter-sm focus:font-label focus:text-label-lg focus:outline-2 focus:outline-offset-2 focus:outline-light-secondary"
        >
          Saltar al contenido principal
        </a>
        <StellarWalletProvider>
          <div className="min-h-screen w-full max-w-full min-w-0 flex flex-col overflow-x-hidden app-concrete-surface">
            {children}
          </div>
        </StellarWalletProvider>
      </body>
    </html>
  );
}
