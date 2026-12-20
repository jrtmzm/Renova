import { Award, BadgeCheck, HandHeart } from "lucide-react";

function HeroIllustration() {
  return (
    <div
      role="img"
      aria-label="Ilustración de manglares, percusión comunitaria y sostenibilidad en el Atlántico"
      className="relative w-full h-80 bg-gradient-to-br from-[#1D4E35] via-[#2A6A4B] to-[#0F2F21] flex items-center justify-center overflow-hidden"
    >
      <svg
        viewBox="0 0 600 320"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Warm sun / moon glow */}
        <circle cx="470" cy="78" r="56" fill="#F6F4DF" fillOpacity="0.16" />
        <circle cx="470" cy="78" r="36" fill="#F6F4DF" fillOpacity="0.9" />

        {/* Organic waves / water */}
        <path
          d="M0 245C90 225 180 265 270 242C360 219 450 258 600 232V320H0V245Z"
          fill="#5DC092"
          fillOpacity="0.32"
        />
        <path
          d="M0 268C110 250 210 288 330 265C435 245 520 278 600 258V320H0V268Z"
          fill="#BFE3D2"
          fillOpacity="0.22"
        />

        {/* Stylized mangrove leaves left */}
        <path
          d="M62 250C60 190 95 140 148 118C125 162 118 202 126 250H62Z"
          fill="#5DC092"
          fillOpacity="0.7"
        />
        <path
          d="M110 250C120 195 150 158 196 142C176 184 166 218 170 250H110Z"
          fill="#BFE3D2"
          fillOpacity="0.5"
        />

        {/* Stylized drum (tambor alegre) center */}
        <g transform="translate(245, 96)">
          <ellipse cx="55" cy="18" rx="46" ry="14" fill="#F6F4DF" />
          <path
            d="M9 18L22 142C24 152 86 152 88 142L101 18C90 28 20 28 9 18Z"
            fill="#0F2F21"
            stroke="#5DC092"
            strokeWidth="2.5"
          />
          <path
            d="M24 26L30 132M55 31V140M86 26L80 132"
            stroke="#F6F4DF"
            strokeWidth="2"
            strokeOpacity="0.7"
            strokeLinecap="round"
          />
          <path
            d="M14 54L30 68L55 56L80 68L96 54"
            stroke="#5DC092"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx="55" cy="18" rx="46" ry="14" stroke="#5DC092" strokeWidth="2.5" />
        </g>

        {/* Subtle rhythm arcs */}
        <path
          d="M214 102C200 116 200 138 214 152"
          stroke="#BFE3D2"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeOpacity="0.75"
        />
        <path
          d="M196 90C174 112 174 146 196 168"
          stroke="#BFE3D2"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.4"
        />
        <path
          d="M386 102C400 116 400 138 386 152"
          stroke="#BFE3D2"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeOpacity="0.75"
        />
        <path
          d="M404 90C426 112 426 146 404 168"
          stroke="#BFE3D2"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.4"
        />

        {/* Stylized leaf badge right */}
        <path
          d="M452 246C465 186 502 152 548 136C532 186 518 220 508 246H452Z"
          fill="#5DC092"
          fillOpacity="0.55"
        />
      </svg>
    </div>
  );
}

export function HeroSection() {
  return (
    <section className="bg-light-surface-container-low border-b border-light-outline-variant">
      <div className="max-w-6xl mx-auto px-page-margin py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          <div className="inline-flex items-center gap-gutter-sm self-start rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-md py-gutter-xs">
            <BadgeCheck
              className="w-5 h-5 text-light-primary shrink-0"
              aria-hidden="true"
            />
            <span className="font-label text-label-sm">
              Donaciones protegidas por hitos verificables
            </span>
          </div>

          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-primary text-balance">
            De la capacitación al financiamiento verificable
          </h1>

          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
            Acompañamos a organizaciones comunitarias del Atlántico desde su
            fortalecimiento en RENOVA hasta recibir aportes protegidos por
            hitos, con cada peso visible para quien dona.
          </p>

          <div className="flex flex-wrap items-center gap-gutter-md">
            <a
              href="#campana"
              className="inline-flex min-h-11 items-center justify-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <HandHeart className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Ver proyectos activos</span>
            </a>

            <a
              href="#recorrido"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-light-outline text-light-primary px-gutter-lg py-gutter-sm font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <span>Ver cómo funciona</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col gap-gutter-md">
          <div className="relative rounded-xl overflow-hidden border border-light-outline-variant bg-light-surface">
            <HeroIllustration />
            <div className="p-gutter-lg bg-light-surface-container flex flex-wrap items-center justify-between gap-gutter-md border-t border-light-outline-variant">
              <div className="flex items-center gap-gutter-sm">
                <Award
                  className="w-6 h-6 text-light-primary shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-label text-label-lg text-light-on-surface">
                    Sello Renova Verificado
                  </p>
                  <p className="font-label text-label-sm text-light-on-surface-variant">
                    Habilitación previa para pedir fondos
                  </p>
                </div>
              </div>
              <span className="font-mono text-mono-md text-light-primary bg-light-surface-container-high px-gutter-md py-gutter-xs rounded-full tabular-nums">
                10 años · 1.411 voluntarios
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
