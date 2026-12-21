import Link from "next/link";
import {
  ExternalLink,
  Leaf,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { ReciclandoLogo } from "./ReciclandoLogo";

export function Footer() {
  return (
    <footer className="no-print relative bg-gradient-to-b from-[#1a3827] via-[#17291f] to-[#1d1e1b] text-light-on-primary">
      {/* Cinta ecológica superior */}
      <div className="h-1 w-full eco-ribbon" aria-hidden="true" />

      <div className="max-w-6xl mx-auto px-page-margin py-12 flex flex-col gap-gutter-xl">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl items-start">
          {/* Identidad institucional */}
          <div className="md:col-span-5 flex flex-col gap-gutter-md">
            <div className="flex items-center gap-3">
              <ReciclandoLogo size="md" />
              <div className="flex flex-col">
                <span
                  translate="no"
                  className="font-title text-title-lg text-[#fffefe] leading-tight"
                >
                  Fundación Reciclando Sonrisas
                </span>
                <span className="font-label text-label-sm text-[#8cb87e]">
                  Transformamos la conciencia ambiental
                </span>
              </div>
            </div>
            <p className="font-body text-label-lg text-[#d3ecd8]/85 leading-relaxed max-w-md">
              Plataforma RENOVA para el fortalecimiento comunitario, economía
              circular, programa ECOVIDA y financiamiento transparente por hitos
              verificables en el Atlántico.
            </p>
            <div className="inline-flex items-center gap-2 self-start rounded-full bg-white/8 border border-[#8cb87e]/35 px-3.5 py-1.5 font-label text-label-sm text-[#d3ecd8]">
              <ShieldCheck
                className="w-4 h-4 text-[#8cb87e] shrink-0"
                aria-hidden="true"
              />
              <span>Sin datos personales públicos · Auditoría abierta</span>
            </div>
          </div>

          {/* Navegación rápida */}
          <div className="md:col-span-3 flex flex-col gap-3">
            <h2 className="font-title text-label-lg uppercase tracking-wider text-[#ffbc7d]">
              Plataforma RENOVA
            </h2>
            <nav aria-label="Enlaces de pie de página" className="flex flex-col gap-2">
              <Link
                href="/#recorrido"
                className="font-body text-label-lg text-[#d3ecd8]/90 hover:text-[#ffbc7d] transition-colors duration-150"
              >
                Cómo funciona RENOVA
              </Link>
              <Link
                href="/#campana"
                className="font-body text-label-lg text-[#d3ecd8]/90 hover:text-[#ffbc7d] transition-colors duration-150"
              >
                Proyectos comunitarios
              </Link>
              <Link
                href="/#transparencia"
                className="font-body text-label-lg text-[#d3ecd8]/90 hover:text-[#ffbc7d] transition-colors duration-150"
              >
                Registro de transparencia
              </Link>
              <Link
                href="/postular"
                className="font-body text-label-lg text-[#d3ecd8]/90 hover:text-[#ffbc7d] transition-colors duration-150"
              >
                Portal micro-fundaciones
              </Link>
              <Link
                href="/fundacion"
                className="font-body text-label-lg text-[#d3ecd8]/90 hover:text-[#ffbc7d] transition-colors duration-150"
              >
                Portal fundación
              </Link>
            </nav>
          </div>

          {/* Contacto oficial */}
          <div className="md:col-span-4 flex flex-col gap-3">
            <h2 className="font-title text-label-lg uppercase tracking-wider text-[#ffbc7d]">
              Contacto institucional
            </h2>
            <ul className="flex flex-col gap-2.5 font-body text-label-lg text-[#d3ecd8]/90">
              <li className="flex items-start gap-2.5">
                <MapPin
                  className="w-4 h-4 text-[#8cb87e] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>Cra. 42 #79c-27, Las Mercedes · Barranquilla, Atlántico</span>
              </li>
              <li>
                <a
                  href="tel:+573157189059"
                  className="inline-flex items-center gap-2.5 font-mono text-mono-md hover:text-[#ffbc7d] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8cb87e] rounded"
                >
                  <Phone
                    className="w-4 h-4 text-[#8cb87e] shrink-0"
                    aria-hidden="true"
                  />
                  <span>+57 315 718 9059</span>
                </a>
              </li>
              <li>
                <a
                  href="mailto:info@reciclandosonrisas.com"
                  className="inline-flex items-center gap-2.5 hover:text-[#ffbc7d] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8cb87e] rounded"
                >
                  <Mail
                    className="w-4 h-4 text-[#8cb87e] shrink-0"
                    aria-hidden="true"
                  />
                  <span>info@reciclandosonrisas.com</span>
                </a>
              </li>
              <li>
                <a
                  href="https://reciclandosonrisas.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 text-[#8cb87e] hover:text-[#ffbc7d] font-label text-label-lg transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8cb87e] rounded"
                >
                  <Leaf className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>reciclandosonrisas.com</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/12 pt-5 flex flex-wrap items-center justify-between gap-gutter-sm font-label text-label-sm text-[#bbbbba]">
          <span>
            © {new Date().getFullYear()} Fundación Reciclando Sonrisas ·{" "}
            <span translate="no">@reciclandosonrisas</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#8cb87e]">
            <Leaf className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Economía circular y transparencia comunitaria</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
