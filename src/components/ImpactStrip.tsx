import { Leaf, Recycle, ShieldCheck, Users } from "lucide-react";

const PILLARS = [
  {
    value: "+18 ton",
    label: "Residuos recuperados",
    detail: "Trueques ecológicos, jornadas de limpieza y economía circular.",
    icon: Recycle,
    iconBg: "bg-[#e8f6ec] text-[#1d4e35] border-[#8cb87e]/50",
    accentBar: "from-[#1d4e35] to-[#8cb87e]",
  },
  {
    value: "1.411",
    label: "Voluntarios en acción",
    detail: "Red comunitaria activa en barrios, playas y colegios del Atlántico.",
    icon: Users,
    iconBg: "bg-[#fff4e6] text-[#1d4e35] border-[#ffbc7d]/70",
    accentBar: "from-[#8cb87e] to-[#ffbc7d]",
  },
  {
    value: "ECOVIDA",
    label: "Educación ambiental",
    detail: "Formación vivencial para niños, jóvenes y colectivos locales.",
    icon: Leaf,
    iconBg: "bg-[#d3ecd8] text-[#1d4e35] border-[#5dc092]/50",
    accentBar: "from-[#2b6b53] to-[#5dc092]",
  },
  {
    value: "100%",
    label: "Trazable por hitos",
    detail: "Fondos en custodia liberados únicamente con evidencia verificada.",
    icon: ShieldCheck,
    iconBg: "bg-[#e8f6ec] text-[#2b6b53] border-[#2b6b53]/35",
    accentBar: "from-[#1d4e35] to-[#2b6b53]",
  },
];

export function ImpactStrip() {
  return (
    <section
      id="impacto"
      aria-label="Pilares e impacto de Fundación Reciclando Sonrisas"
      className="max-w-6xl mx-auto px-page-margin pt-gutter-xl pb-gutter-md"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        {PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <article
              key={pillar.label}
              className="eco-card relative rounded-2xl p-gutter-lg overflow-hidden flex flex-col gap-3"
            >
              <div
                aria-hidden="true"
                className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${pillar.accentBar}`}
              />
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border ${pillar.iconBg}`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="font-display text-[26px] leading-none text-light-primary tabular-nums">
                  {pillar.value}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <h2 className="font-title text-label-lg text-light-on-surface">
                  {pillar.label}
                </h2>
                <p className="font-body text-label-sm text-light-on-surface-variant leading-relaxed">
                  {pillar.detail}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
