import {
  ArrowRight,
  Award,
  HandHeart,
  Leaf,
  Recycle,
  ShieldCheck,
  Sprout,
} from "lucide-react";

function HeroIllustration() {
  return (
    <div className="relative w-full h-[340px] sm:h-[370px] bg-gradient-to-br from-[#163f2a] via-[#2b6b53] to-[#1d4e35] flex items-center justify-center overflow-hidden p-6">
      {/* Auras botánicas y luz cálida de fondo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -right-12 h-56 w-56 rounded-full bg-[#ffbc7d]/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-16 h-60 w-60 rounded-full bg-[#8cb87e]/25 blur-3xl"
      />
      {/* Curvas orgánicas sutiles en la base */}
      <svg
        viewBox="0 0 600 120"
        className="pointer-events-none absolute bottom-0 left-0 right-0 w-full h-24"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 64C120 26 240 94 360 52C460 18 540 62 600 40V120H0V64Z"
          fill="#8CB87E"
          fillOpacity="0.22"
        />
        <path
          d="M0 84C140 58 260 108 400 78C490 58 550 86 600 72V120H0V84Z"
          fill="#D3ECD8"
          fillOpacity="0.16"
        />
      </svg>

      {/* Sello RENOVA oficial como pieza central visual */}
      <div className="relative z-10 flex items-center justify-center">
        <div className="rounded-full p-2 bg-gradient-to-br from-[#fff4e6]/95 via-[#f6f5e8]/90 to-[#d3ecd8]/90 shadow-[0_18px_42px_-10px_rgba(10,28,19,0.58)] ring-4 ring-[#8cb87e]/45">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/sello-renova.jpg"
            alt="Sello RENOVA oficial de Fundación Reciclando Sonrisas"
            width={236}
            height={236}
            fetchPriority="high"
            className="w-[210px] h-[210px] sm:w-[236px] sm:h-[236px] rounded-full object-cover"
          />
        </div>
      </div>

      {/* Insignias flotantes creativas y amigables */}
      <div className="animate-eco-float motion-reduce:animate-none absolute top-4 left-4 z-20 inline-flex items-center gap-2 rounded-full bg-light-surface/95 backdrop-blur-sm border border-[#cde8d5] px-3.5 py-1.5 shadow-md">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#e8f6ec] text-[#1d4e35]">
          <Recycle className="w-3.5 h-3.5" aria-hidden="true" />
        </span>
        <span className="font-label text-label-sm text-light-primary">
          Economía circular · Atlántico
        </span>
      </div>

      <div className="absolute bottom-4 right-4 z-20 inline-flex items-center gap-2 rounded-full bg-[#1d1e1b]/88 backdrop-blur-sm border border-[#8cb87e]/45 px-3.5 py-1.5 text-light-on-primary shadow-md">
        <Leaf className="w-3.5 h-3.5 text-[#8cb87e]" aria-hidden="true" />
        <span className="font-mono text-label-sm tabular-nums text-[#f6f5e8]">
          Programa ECOVIDA · RENOVA
        </span>
      </div>
    </div>
  );
}

export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-light-outline-variant/80 bg-gradient-to-b from-[#fafaf3]/90 via-[#f4f7ec]/85 to-[#edf6ef]/95">
      {/* Formas orgánicas suaves de fondo (estilo biophilic) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#8cb87e]/18 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 -right-24 h-96 w-96 rounded-full bg-[#ffbc7d]/18 blur-3xl"
      />

      <div className="relative max-w-6xl mx-auto px-page-margin pt-12 pb-16 md:py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center gap-2">
            <span className="eco-badge-smile inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-label text-label-sm shadow-xs">
              <Sprout
                className="w-4 h-4 text-botanical-emerald shrink-0"
                aria-hidden="true"
              />
              <span>Transformamos la conciencia ambiental</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-light-primary-container/90 text-light-on-primary-container px-3 py-1.5 font-label text-label-sm">
              <ShieldCheck
                className="w-3.5 h-3.5 text-light-primary shrink-0"
                aria-hidden="true"
              />
              <span>Fondos por hitos</span>
            </span>
          </div>

          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-primary text-balance">
            De la capacitación al{" "}
            <span className="relative inline-block text-botanical-emerald">
              financiamiento verificable
              <svg
                viewBox="0 0 260 12"
                fill="none"
                aria-hidden="true"
                className="w-full h-3 -mt-1 text-leaf-sage"
                preserveAspectRatio="none"
              >
                <path
                  d="M2 9C62 2 186 2 258 8"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
            Acompañamos a organizaciones comunitarias de Barranquilla y el
            Atlántico desde su fortalecimiento en{" "}
            <strong className="font-semibold text-light-primary">RENOVA</strong>{" "}
            hasta recibir aportes protegidos por hitos, con cada peso visible
            para quien dona.
          </p>

          <div className="flex flex-wrap items-center gap-gutter-md pt-1">
            <a
              href="#campana"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-light-primary text-light-on-primary px-7 py-3 font-label text-label-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <HandHeart className="w-5 h-5 text-warm-smile shrink-0" aria-hidden="true" />
              <span>Apoyar proyectos activos</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>

            <a
              href="#recorrido"
              className="eco-btn-secondary inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-3 font-label text-label-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <span>Ver cómo funciona</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col gap-gutter-md">
          <div className="eco-card relative rounded-[28px] overflow-hidden bg-light-surface">
            <HeroIllustration />
            <div className="p-gutter-lg bg-gradient-to-r from-[#fafaf3] via-[#f4f4e6] to-[#e8f6ec] flex flex-wrap items-center justify-between gap-gutter-md border-t border-light-outline-variant">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-light-primary-container text-light-primary border border-leaf-sage/50 shrink-0">
                  <Award className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-label text-label-lg text-light-on-surface">
                    Sello Renova Verificado
                  </p>
                  <p className="font-body text-label-sm text-light-on-surface-variant">
                    Habilitación previa para pedir fondos comunitarios
                  </p>
                </div>
              </div>
              <span className="font-mono text-label-sm text-light-primary bg-light-surface border border-leaf-sage/60 px-3.5 py-1.5 rounded-full tabular-nums shadow-xs">
                10 años · +1.411 voluntarios
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Divisor orgánico en onda suave hacia el contenido */}
      <svg
        viewBox="0 0 1440 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="block w-full h-6 md:h-9 text-[#fcfcf7]"
        preserveAspectRatio="none"
      >
        <path
          d="M0 18C240 46 480 0 720 20C960 40 1200 6 1440 24V44H0V18Z"
          fill="currentColor"
        />
      </svg>
    </section>
  );
}
