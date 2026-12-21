"use client";

import Link from "next/link";
import {
  ArrowRight,
  Award,
  ClipboardCheck,
  FileCheck2,
  ShieldAlert,
  Users,
  Wallet,
} from "lucide-react";
import { DONATION_SERIES_BY_RANGE } from "@/data/fundacionMock";
import { useFoundationStore } from "@/components/fundacion/FoundationStore";
import {
  DonationsGrowthChart,
  InteractivePieCard,
  type PieSlice,
} from "@/components/fundacion/DashboardCharts";

const SECTIONS = [
  {
    href: "/fundacion/capacitacion",
    title: "Verificación y Sello RENOVA",
    description:
      "Revisa el avance en marketing digital, formulación de proyectos y contabilidad para habilitar organizaciones locales.",
    cta: "Ir a Verificación",
    badge: "2 por evaluar",
    icon: Award,
  },
  {
    href: "/fundacion/organizaciones",
    title: "Organizaciones aprobadas",
    description:
      "Consulta el directorio paginado de organizaciones con Sello RENOVA, sus miembros y proyectos realizados o en curso.",
    cta: "Ver Organizaciones",
    badge: "12 aprobadas",
    icon: Users,
  },
  {
    href: "/fundacion/campanas",
    title: "Campañas e hitos",
    description:
      "Valida iniciativas ambientales, define plazos, montos por hito y contratos de garantía para anticipos.",
    cta: "Ir a Campañas",
    badge: "2 por aprobar",
    icon: ClipboardCheck,
  },
  {
    href: "/fundacion/donaciones",
    title: "Donaciones y respaldo",
    description:
      "Registra aportes recibidos por la fundación, emite certificados de donación y asigna los fondos protegidos por hitos.",
    cta: "Ir a Donaciones",
    badge: "1 respaldo pendiente",
    icon: Wallet,
  },
  {
    href: "/fundacion/evidencias",
    title: "Revisión de pagos",
    description:
      "Audita cotizaciones, facturas, fotos y actas comunitarias para aprobar hitos y liberar fondos de manera segura.",
    cta: "Ir a Pagos",
    badge: "2 por auditar",
    icon: FileCheck2,
  },
];

export default function FundacionOverviewPage() {
  const {
    organizations,
    approvedOrganizations,
    campaigns,
    donations,
    evidences,
  } = useFoundationStore();

  const pendingOrgs = organizations.filter((o) => o.status === "pendiente");
  const approvedOrgs = organizations.filter((o) => o.status === "aprobada");
  const reinforcementOrgs = organizations.filter(
    (o) => o.status === "refuerzo",
  );

  const pendingCampaigns = campaigns.filter(
    (c) => c.status === "por_verificar",
  );
  const publishedCampaigns = campaigns.filter(
    (c) => c.status === "publicada",
  );
  const completedCampaigns = campaigns.filter(
    (c) => c.status === "finalizada",
  );

  const pendingEvidences = evidences.filter((e) => e.status === "pendiente");
  const approvedEvidences = evidences.filter((e) => e.status === "aprobada");
  const correctionEvidences = evidences.filter(
    (e) => e.status === "correccion",
  );

  const pendingEscrows = donations.filter((d) => !d.escrowFunded).length;

  const orgSlices: PieSlice[] = [
    {
      id: "org-aprobada",
      label: "Sello otorgado",
      count: approvedOrgs.length,
      color: "#1D4E35",
      details: approvedOrgs.map((o) => o.name),
    },
    {
      id: "org-pendiente",
      label: "Por evaluar",
      count: pendingOrgs.length,
      color: "#5DC092",
      details: pendingOrgs.map((o) => o.name),
    },
    {
      id: "org-refuerzo",
      label: "En refuerzo",
      count: reinforcementOrgs.length,
      color: "#D97706",
      details: reinforcementOrgs.map((o) => o.name),
    },
  ];

  const campaignSlices: PieSlice[] = [
    {
      id: "camp-realizados",
      label: "Realizados",
      count: completedCampaigns.length,
      color: "#1D4E35",
      details: completedCampaigns.map((c) => c.organization),
    },
    {
      id: "camp-proceso",
      label: "En proceso",
      count: publishedCampaigns.length,
      color: "#5DC092",
      details: publishedCampaigns.map((c) => c.organization),
    },
    {
      id: "camp-aprobar",
      label: "Por aprobar",
      count: pendingCampaigns.length,
      color: "#D97706",
      details: pendingCampaigns.map((c) => c.organization),
    },
  ];

  const evidenceSlices: PieSlice[] = [
    {
      id: "ev-aprobada",
      label: "Hitos liberados",
      count: approvedEvidences.length,
      color: "#1D4E35",
      details: approvedEvidences.map((e) => e.organization),
    },
    {
      id: "ev-pendiente",
      label: "Pendientes",
      count: pendingEvidences.length,
      color: "#5DC092",
      details: pendingEvidences.map((e) => e.organization),
    },
    {
      id: "ev-correccion",
      label: "En corrección",
      count: correctionEvidences.length,
      color: "#BA1A1A",
      details: correctionEvidences.map((e) => e.organization),
    },
  ];

  const badgeByHref: Record<string, string> = {
    "/fundacion/capacitacion": `${pendingOrgs.length} por evaluar`,
    "/fundacion/organizaciones": `${approvedOrganizations.length} aprobadas`,
    "/fundacion/campanas": `${pendingCampaigns.length} por aprobar`,
    "/fundacion/donaciones": `${pendingEscrows} respaldo pendiente`,
    "/fundacion/evidencias": `${pendingEvidences.length} por auditar`,
  };

  return (
    <div className="max-w-6xl w-full min-w-0 mx-auto px-gutter-md sm:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      <section className="flex flex-col gap-gutter-sm">
        <span className="inline-flex items-center self-start rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-md py-1 font-label text-label-sm">
          Vista general operativa
        </span>
        <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-primary">
          Panel de gestión de la fundación
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant max-w-2xl">
          Coordina el recorrido completo de cada organización local: desde el
          fortalecimiento y el Sello RENOVA hasta la asignación de fondos y
          la liberación verificable por hitos. Pasa el cursor sobre los gráficos
          para ver el detalle por estado.
        </p>
      </section>

      <section
        aria-label="Distribución operativa por estado"
        className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg"
      >
        <InteractivePieCard
          title="Organizaciones RENOVA"
          subtitle="Estado de evaluación de módulos y sello"
          unitLabel="orgs"
          slices={orgSlices}
        />
        <InteractivePieCard
          title="Proyectos"
          subtitle="Estado de proyectos realizados, en proceso y por aprobar"
          unitLabel="proyectos"
          slices={campaignSlices}
        />
        <InteractivePieCard
          title="Evidencias y pagos"
          subtitle="Estado de soportes y liberación de hitos"
          unitLabel="hitos"
          slices={evidenceSlices}
        />
      </section>

      <DonationsGrowthChart seriesByRange={DONATION_SERIES_BY_RANGE} />

      <section
        aria-label="Módulos de gestión"
        className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg"
      >
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <article
              key={section.href}
              className="eco-card relative overflow-hidden rounded-2xl p-gutter-lg flex flex-col justify-between gap-gutter-lg"
            >
              <div
                aria-hidden="true"
                className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#1d4e35] via-[#8cb87e] to-[#ffbc7d]"
              />
              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#e8f6ec] to-[#f6f5e8] border border-leaf-sage/50 flex items-center justify-center">
                    <Icon
                      className="w-5 h-5 text-light-primary"
                      aria-hidden="true"
                    />
                  </div>
                  <span className="eco-badge-smile rounded-full px-gutter-md py-1 font-label text-label-sm">
                    {badgeByHref[section.href] ?? section.badge}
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
            Privacidad y custodia de los aportes
          </p>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Todas las donaciones ingresan a Fundación Reciclando Sonrisas para
            validación previa y emisión de certificados. Ningún dato personal de
            donantes, beneficiarios o menores se publica en el registro abierto.
          </p>
        </div>
      </aside>
    </div>
  );
}
