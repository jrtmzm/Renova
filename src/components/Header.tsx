"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, ShieldCheck, Sprout, X } from "lucide-react";
import { ReciclandoLogo } from "./ReciclandoLogo";

const NAV_LINKS = [
  { href: "#impacto", label: "Impacto" },
  { href: "#recorrido", label: "El recorrido" },
  { href: "#campana", label: "Proyectos" },
  { href: "#transparencia", label: "Transparencia" },
];

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <header
      className={`no-print sticky top-0 z-30 border-b backdrop-blur-md transition-[background-color,box-shadow,border-color] duration-200 ease-out motion-reduce:transition-none ${
        scrolled
          ? "bg-light-surface/94 border-light-outline-variant shadow-[0_6px_24px_-12px_rgba(29,78,53,0.18)]"
          : "bg-light-surface/82 border-light-outline-variant/70"
      }`}
    >
      {/* Cinta ecológica superior inspirada en la identidad Reciclando Sonrisas */}
      <div className="h-1 w-full eco-ribbon" aria-hidden="true" />

      <div className="max-w-6xl mx-auto px-gutter-md sm:px-page-margin h-[74px] flex items-center justify-between gap-gutter-md">
        <Link
          href="/"
          className="group flex items-center gap-3 shrink-0 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
        >
          <ReciclandoLogo />
          <div className="flex flex-col">
            <span
              translate="no"
              className="font-title text-title-lg text-light-primary leading-none tracking-tight group-hover:text-botanical-emerald transition-colors duration-150"
            >
              Reciclando sonrisas
            </span>
            <span className="font-label text-label-sm text-botanical-emerald leading-tight mt-0.5 inline-flex items-center gap-1.5">
              <span
                className="w-1.5 h-1.5 rounded-full bg-leaf-sage shrink-0"
                aria-hidden="true"
              />
              <span>
                Programa <span translate="no">RENOVA</span> · Barranquilla
              </span>
            </span>
          </div>
        </Link>

        <nav
          aria-label="Navegación principal"
          className="hidden lg:flex items-center gap-1 rounded-full bg-light-surface-container-low/95 border border-light-outline-variant/85 p-1 shadow-[inset_0_1px_2px_rgba(29,78,53,0.05)]"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="px-gutter-md py-1.5 rounded-full font-label text-label-lg text-light-on-surface-variant hover:text-light-primary hover:bg-light-secondary-container/80 transition-colors duration-150 ease-out whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-gutter-sm shrink-0">
          <Link
            href="/fundacion"
            className="eco-btn-secondary inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-gutter-md font-label text-label-md sm:text-label-lg whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <ShieldCheck className="w-4 h-4 text-botanical-emerald shrink-0" aria-hidden="true" />
            <span>Portal fundación</span>
          </Link>
          <Link
            href="/postular"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-gutter-lg font-label text-label-md sm:text-label-lg whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <Sprout className="w-4 h-4 text-warm-smile shrink-0" aria-hidden="true" />
            <span>Postular proyecto</span>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-menu"
          aria-label={menuOpen ? "Cerrar menú" : "Abrir menú de navegación"}
          className="md:hidden inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface text-light-primary transition-colors duration-150 hover:bg-light-secondary-container cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
        >
          {menuOpen ? (
            <X className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Menu className="w-5 h-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {menuOpen && (
        <div
          id="mobile-nav-menu"
          className="md:hidden border-t border-light-outline-variant bg-light-surface/98 backdrop-blur-md"
        >
          <div className="max-w-6xl mx-auto px-gutter-md py-gutter-md flex flex-col gap-gutter-sm">
            <nav aria-label="Navegación móvil" className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="min-h-11 px-gutter-md rounded-xl flex items-center font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-high hover:text-light-primary transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="h-px bg-light-outline-variant my-1" />

            <div className="flex flex-col gap-gutter-xs">
              <Link
                href="/fundacion"
                onClick={() => setMenuOpen(false)}
                className="eco-btn-secondary inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-gutter-md font-label text-label-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <ShieldCheck className="w-4 h-4 text-botanical-emerald" aria-hidden="true" />
                <span>Portal fundación</span>
              </Link>
              <Link
                href="/postular"
                onClick={() => setMenuOpen(false)}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-md font-label text-label-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <Sprout className="w-4 h-4 text-warm-smile" aria-hidden="true" />
                <span>Postular proyecto</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
