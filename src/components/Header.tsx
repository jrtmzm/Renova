import Link from "next/link";
import { ReciclandoLogo } from "./ReciclandoLogo";

export function Header() {
  return (
    <header className="no-print sticky top-0 z-30 bg-light-surface border-b border-light-outline-variant">
      <div className="max-w-6xl mx-auto px-gutter-md sm:px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm sm:gap-gutter-md">
        <Link
          href="/"
          className="flex items-center gap-gutter-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary rounded"
        >
          <ReciclandoLogo />
          <div className="flex flex-col">
            <span className="font-title text-title-lg text-light-primary leading-none">
              Reciclando sonrisas
            </span>
            <span className="font-label text-label-sm text-light-secondary">
              Programa RENOVA · Atlántico
            </span>
          </div>
        </Link>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-gutter-lg"
        >
          <a
            href="#recorrido"
            className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-150 ease-out"
          >
            El recorrido
          </a>
          <a
            href="#campana"
            className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-150 ease-out"
          >
            Campaña activa
          </a>
          <a
            href="#transparencia"
            className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-150 ease-out"
          >
            Transparencia
          </a>
        </nav>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Link
            href="/fundacion"
            className="inline-flex items-center justify-center rounded-full border border-light-outline text-light-primary px-gutter-md py-2 font-label text-label-md sm:text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <span>Portal fundación</span>
          </Link>
          <Link
            href="/postular"
            className="inline-flex items-center justify-center rounded-full bg-light-primary text-light-on-primary px-gutter-md sm:px-gutter-lg py-2 font-label text-label-md sm:text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <span>Postular proyecto</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
