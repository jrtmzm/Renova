import Link from "next/link";
import {
  ArrowRight,
  Award,
  ClipboardCheck,
  FileCheck2,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import {
  INITIAL_CAMPAIGNS,
  INITIAL_DONATIONS,
  INITIAL_EVIDENCES,
  INITIAL_ORGANIZATIONS,
  formatCop,
} from "@/data/fundacionMock";

const SECTIONS = [
  {
    href: "/fundacion/capacitacion",
    title: "Evaluación de módulos y Sello RENOVA",
    description:
      "Revisa el avance en marketing digital, formulación de proyectos y contabilidad para habilitar organizaciones locales.",
    cta: "Evaluar organizaciones",
    badge: "2 por evaluar",
    icon: Award,
  },
  {
    href: "/fundacion/campanas",
    title: "Verificación de postulaciones e hitos",
    description:
      "Valida iniciativas ambientales, define plazos y distribuye los montos por hito antes de publicarlas.",
    cta: "Verificar campañas",
    badge: "1 por verificar",
    icon: ClipboardCheck,
  },
  {
    href: "/fundacion/donaciones",
    title: "Donaciones directas, AML y escrow",
    description:
      "Registra aportes recibidos por la fundación, emite certificados de donación y fondea el escrow en Trustless Work.",
    cta: "Gestionar donaciones",
    badge: "1 escrow pendiente",
    icon: Wallet,
  },
  {
    href: "/fundacion/evidencias",
    title: "Revisión de evidencias y liberación",
    description:
      "Audita facturas, fotos y actas comunitarias para aprobar hitos y liberar fondos desde Stellar Testnet.",
    cta: "Revisar evidencias",
    badge: "1 evidencia pendiente",
    icon: FileCheck2,
  },
];

export default function FundacionOverviewPage() {
  const pendingOrgs = INITIAL_ORGANIZATIONS.filter(
    (o) => o.status === "pendiente",
  ).length;
  const pendingCampaigns = INITIAL_CAMPAIGNS.filter(
    (c) => c.status === "por_verificar",
  ).length;
  const totalDonated = INITIAL_DONATIONS.reduce(
    (acc, d) => acc + d.amountCop,
    0,
  );
  const pendingEvidences = INITIAL_EVIDENCES.filter(
    (e) => e.status === "pendiente",
  ).length;

  return (
    <div className="max-w-6xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      <section className="flex flex-col gap-gutter-sm">
        <span className="inline-flex items-center self-start rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-md py-1 font-label text-label-sm">
          Vista general operativa
        </span>
        <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-primary">
          Panel de gestión de la fundación
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant max-w-2xl">
          Coordina el recorrido completo de cada organización local: desde el
          fortalecimiento y el Sello RENOVA hasta el fondeo en Trustless Work y
          la liberación verificable por hitos.
        </p>
      </section>

      <section
        aria-label="Indicadores principales"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md"
      >
        <div className="rounded-lg bg-light-surface-container border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Organizaciones por evaluar
          </span>
          <span className="font-mono text-headline-md text-light-primary tabular-nums">
            {pendingOrgs}
          </span>
          <span className="font-body text-label-sm text-light-on-surface-variant">
            Listas para Sello RENOVA
          </span>
        </div>

        <div className="rounded-lg bg-light-surface-container border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Postulaciones por verificar
          </span>
          <span className="font-mono text-headline-md text-light-primary tabular-nums">
            {pendingCampaigns}
          </span>
          <span className="font-body text-label-sm text-light-on-surface-variant">
            Pendientes de plazos y montos
          </span>
        </div>

        <div className="rounded-lg bg-light-surface-container border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Donaciones recibidas (AML)
          </span>
          <span className="font-mono text-headline-md text-light-primary tabular-nums">
            {formatCop(totalDonated)}
          </span>
          <span className="font-body text-label-sm text-light-on-surface-variant">
            {INITIAL_DONATIONS.length} aportes canalizados
          </span>
        </div>

        <div className="rounded-lg bg-light-surface-container-high border border-light-primary-container p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Evidencias por auditar
          </span>
          <span className="font-mono text-headline-md text-light-primary tabular-nums">
            {pendingEvidences}
          </span>
          <span className="font-body text-label-sm text-light-on-surface-variant">
            Listas para liberar hito
          </span>
        </div>
      </section>

      <section
        aria-label="Módulos de gestión"
        className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg"
      >
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <article
              key={section.href}
              className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-lg"
            >
              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="w-11 h-11 rounded-full bg-light-secondary-container flex items-center justify-center">
                    <Icon
                      className="w-5 h-5 text-light-primary"
                      aria-hidden="true"
                    />
                  </div>
                  <span className="rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-md py-1 font-label text-label-sm">
                    {section.badge}
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-headline text-headline-md text-light-primary">
                    {section.title}
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {section.description}
                  </p>
                </div>
              </div>

              <div>
                <Link
                  href={section.href}
                  className="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                >
                  <span>{section.cta}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          );
        })}
      </section>

      <aside className="rounded-lg bg-light-secondary-container border border-light-primary-container p-gutter-lg flex items-start gap-gutter-md">
        <ShieldAlert
          className="w-5 h-5 text-light-primary shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="flex flex-col gap-gutter-xs">
          <p className="font-label text-label-lg text-light-on-surface">
            Privacidad y custodia en Stellar Testnet
          </p>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Todas las donaciones ingresan a Fundación Reciclando Sonrisas para
            validación AML previa y emisión de certificados. Ningún dato
            personal de donantes, beneficiarios o menores se registra en
            blockchain.
          </p>
        </div>
      </aside>
    </div>
  );
}
