"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  Award,
  ClipboardCheck,
  FileCheck2,
  LayoutDashboard,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { ReciclandoLogo } from "@/components/ReciclandoLogo";
import { Footer } from "@/components/Footer";
import { FoundationStoreProvider } from "./FoundationStore";

const NAV_ITEMS = [
  {
    href: "/fundacion",
    label: "Resumen",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/fundacion/capacitacion",
    label: "Verificación",
    icon: Award,
    exact: false,
  },
  {
    href: "/fundacion/organizaciones",
    label: "Organizaciones",
    icon: Users,
    exact: false,
  },
  {
    href: "/fundacion/campanas",
    label: "Campañas",
    icon: ClipboardCheck,
    exact: false,
  },
  {
    href: "/fundacion/donaciones",
    label: "Donaciones",
    icon: Wallet,
    exact: false,
  },
  {
    href: "/fundacion/evidencias",
    label: "Pagos",
    icon: FileCheck2,
    exact: false,
  },
];

export function FoundationShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <>
      <header className="no-print sticky top-0 z-30 w-full bg-light-surface/94 backdrop-blur-md border-b border-light-outline-variant shadow-[0_6px_24px_-14px_rgba(29,78,53,0.16)]">
        <div className="h-1 w-full eco-ribbon" aria-hidden="true" />
        <div className="max-w-6xl mx-auto px-gutter-md sm:px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <Link
            href="/"
            className="group flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary rounded-xl"
          >
            <ReciclandoLogo />
            <div className="flex flex-col">
              <span className="font-title text-title-lg text-light-primary leading-none group-hover:text-botanical-emerald transition-colors duration-150">
                Reciclando sonrisas
              </span>
              <span className="font-label text-label-sm text-botanical-emerald mt-0.5 inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-leaf-sage shrink-0" aria-hidden="true" />
                <span>Programa RENOVA · Gestión de fundación</span>
              </span>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="eco-badge-smile inline-flex items-center gap-1.5 rounded-full px-gutter-md py-1.5 font-label text-label-sm">
              <ShieldCheck className="w-4 h-4 text-botanical-emerald" aria-hidden="true" />
              <span>Fundación · Entidad vigilada</span>
            </span>
            <Link
              href="/"
              className="eco-btn-secondary inline-flex min-h-10 items-center gap-1.5 rounded-full px-gutter-md py-1.5 font-label text-label-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Vista pública</span>
            </Link>
          </div>
        </div>

        <nav
          aria-label="Secciones de la fundación"
          className="w-full border-t border-light-outline-variant bg-light-surface-container-low"
        >
          <div className="max-w-6xl mx-auto px-gutter-md sm:px-page-margin flex items-center justify-start md:justify-center gap-gutter-sm overflow-x-auto py-gutter-sm">
            {NAV_ITEMS.map((item) => {
              const isActive = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex items-center gap-2 shrink-0 rounded-full px-gutter-md py-2 font-label text-label-lg transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                    isActive
                      ? "bg-light-primary text-light-on-primary"
                      : "text-light-on-surface-variant hover:bg-light-secondary-container hover:text-light-primary"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="flex-1 w-full min-w-0 bg-transparent">
        <FoundationStoreProvider>{children}</FoundationStoreProvider>
      </main>

      <Footer />
    </>
  );
}
