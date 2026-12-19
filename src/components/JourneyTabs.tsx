"use client";

import { useState } from "react";
import { BadgeCheck, Eye, Flag, ShieldCheck } from "lucide-react";

const STEPS = [
  {
    id: 1,
    label: "Paso 1",
    shortTitle: "Fortalecimiento",
    subtitle: "Módulos RENOVA",
    heading: "1. Fortalecimiento organizacional",
    body: "Las organizaciones de base (grupos barriales, colectivos ambientales, ecoturismo o artesanías) completan los tres módulos prácticos de RENOVA: marketing digital, formulación técnica de proyectos y contabilidad básica.",
    chips: ["Marketing digital", "Formulación", "Contabilidad"],
  },
  {
    id: 2,
    label: "Paso 2",
    shortTitle: "Habilitación",
    subtitle: "Sello Renova",
    heading: "2. Habilitación con Sello Renova",
    body: "Al aprobar los módulos, Reciclando Sonrisas otorga el Sello Renova como credencial verificable en cadena, habilitando a la organización para publicar campañas y recibir fondos sin requerir trámites complejos previos.",
    badge: {
      icon: "verified" as const,
      text: "Credencial verificable en Stellar",
    },
  },
  {
    id: 3,
    label: "Paso 3",
    shortTitle: "Campaña",
    subtitle: "Meta e hitos",
    heading: "3. Estructuración de campaña por hitos",
    body: "La organización carga su iniciativa con meta total, presupuesto detallado, entregables concretos y tramos de desembolso (por ejemplo: $500.000 + $250.000 + $250.000).",
    badge: {
      icon: "flag" as const,
      text: "$500k + $250k + $250k",
      mono: true,
    },
  },
  {
    id: 4,
    label: "Paso 4",
    shortTitle: "Donación protegida",
    subtitle: "Escrow en Stellar",
    heading: "4. Donación protegida en escrow",
    body: "Los aportes de la fundación o de donantes externos quedan resguardados en un escrow sobre Stellar (Trustless Work / Soroban) y se liberan solo cuando la organización sube evidencia y la fundación la aprueba. Reciclando Sonrisas emite los certificados de donación.",
    badge: {
      icon: "shield" as const,
      text: "Liberación condicionada a evidencia",
    },
  },
  {
    id: 5,
    label: "Paso 5",
    shortTitle: "Transparencia",
    subtitle: "Evidencia pública",
    heading: "5. Transparencia en tiempo real",
    body: "Donantes y fundación consultan en cualquier momento cuánto dinero ingresó al escrow, cuánto se liberó por hito y qué evidencia respalda cada entrega, sin exponer datos personales en blockchain.",
    badge: {
      icon: "eye" as const,
      text: "Auditoría abierta y sin datos personales",
    },
  },
];

function StepIcon({ name }: { name: "verified" | "flag" | "shield" | "eye" }) {
  const cls = "w-6 h-6 text-light-secondary shrink-0";
  if (name === "verified") return <BadgeCheck className={cls} aria-hidden="true" />;
  if (name === "flag") return <Flag className={cls} aria-hidden="true" />;
  if (name === "shield") return <ShieldCheck className={cls} aria-hidden="true" />;
  return <Eye className={cls} aria-hidden="true" />;
}

export function JourneyTabs() {
  const [activeStep, setActiveStep] = useState(1);
  const current = STEPS.find((s) => s.id === activeStep) ?? STEPS[0];

  return (
    <section id="recorrido" className="max-w-6xl mx-auto px-page-margin py-section">
      <div className="flex flex-col gap-gutter-sm mb-gutter-xl max-w-2xl">
        <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary">
          El recorrido de la organización al impacto
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
          Cada iniciativa comunitaria recorre cinco etapas claras antes y
          durante la recepción de donaciones, asegurando capacidad
          administrativa y trazabilidad total.
        </p>
      </div>

      <div
        className="grid grid-cols-1 md:grid-cols-5 gap-gutter-md mb-gutter-lg"
        role="tablist"
        aria-label="Etapas del recorrido RENOVA"
      >
        {STEPS.map((step) => {
          const isCurrent = step.id === activeStep;
          return (
            <button
              key={step.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              onClick={() => setActiveStep(step.id)}
              className={`text-left rounded-md p-gutter-md border flex flex-col gap-gutter-xs transition-colors duration-150 ease-out cursor-pointer ${
                isCurrent
                  ? "border-light-primary bg-light-surface-container-high"
                  : "border-light-outline-variant bg-light-surface-container-low hover:border-light-primary"
              }`}
            >
              <span
                className={`font-mono text-mono-md ${
                  isCurrent ? "text-light-primary" : "text-light-secondary"
                }`}
              >
                {step.label}
              </span>
              <span className="font-title text-title-lg text-light-on-surface">
                {step.shortTitle}
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {step.subtitle}
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-lg bg-light-surface-container border border-light-outline-variant p-gutter-xl">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-center">
          <div className="md:col-span-8 flex flex-col gap-gutter-sm">
            <h3 className="font-headline text-headline-md text-light-primary">
              {current.heading}
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {current.body}
            </p>
          </div>

          {current.chips ? (
            <div className="md:col-span-4 flex flex-wrap gap-gutter-sm">
              {current.chips.map((chip) => (
                <span
                  key={chip}
                  className="rounded-full bg-light-surface px-gutter-md py-gutter-xs border border-light-outline-variant font-label text-label-sm text-light-on-surface"
                >
                  {chip}
                </span>
              ))}
            </div>
          ) : current.badge ? (
            <div className="md:col-span-4 flex items-center gap-gutter-sm bg-light-surface rounded-md p-gutter-md border border-light-outline-variant">
              <StepIcon name={current.badge.icon} />
              <span
                className={
                  current.badge.mono
                    ? "font-mono text-mono-md text-light-on-surface tabular-nums"
                    : "font-label text-label-lg text-light-on-surface"
                }
              >
                {current.badge.text}
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
