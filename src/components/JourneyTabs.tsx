"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Check,
  ChevronDown,
  Eye,
  Flag,
  HandHeart,
  ShieldCheck,
  Sprout,
} from "lucide-react";

interface JourneyStep {
  id: number;
  label: string;
  shortTitle: string;
  subtitle: string;
  heading: string;
  body: string;
  outcome: string;
  ctaLabel: string;
  ctaHref: string;
  isInternalRoute: boolean;
}

const STEPS: JourneyStep[] = [
  {
    id: 1,
    label: "Paso 1",
    shortTitle: "Fortalecimiento",
    subtitle: "Módulos RENOVA",
    heading: "Fortalecimiento organizacional",
    body: "Las organizaciones de base (grupos barriales, colectivos ambientales, ecoturismo o artesanías) completan los tres módulos prácticos de RENOVA: marketing digital, formulación técnica de proyectos y contabilidad básica.",
    outcome: "Base administrativa lista para formular y rendir cuentas.",
    ctaLabel: "Postular mi organización",
    ctaHref: "/postular",
    isInternalRoute: true,
  },
  {
    id: 2,
    label: "Paso 2",
    shortTitle: "Habilitación",
    subtitle: "Sello Renova",
    heading: "Habilitación con Sello Renova",
    body: "Al aprobar los módulos, Reciclando Sonrisas otorga el Sello Renova como credencial verificada, habilitando a la organización para publicar campañas y recibir fondos sin requerir trámites complejos previos.",
    outcome: "Credencial verificable que genera confianza en donantes.",
    ctaLabel: "Postular mi organización",
    ctaHref: "/postular",
    isInternalRoute: true,
  },
  {
    id: 3,
    label: "Paso 3",
    shortTitle: "Campaña",
    subtitle: "Meta e hitos",
    heading: "Estructuración de campaña por hitos",
    body: "La organización carga su iniciativa con meta total, presupuesto detallado, entregables concretos y tramos de desembolso escalonados para ejecutar con orden.",
    outcome: "Plan claro de pagos vinculado a entregables reales.",
    ctaLabel: "Explorar proyectos",
    ctaHref: "#campana",
    isInternalRoute: false,
  },
  {
    id: 4,
    label: "Paso 4",
    shortTitle: "Donación protegida",
    subtitle: "Fondos en custodia",
    heading: "Donación protegida por hitos",
    body: "Los aportes de la fundación o de donantes externos quedan resguardados bajo custodia segura y se liberan solo cuando la organización sube evidencia y la fundación la aprueba. Reciclando Sonrisas emite los certificados de donación.",
    outcome: "Cada peso protegido hasta verificar el cumplimiento.",
    ctaLabel: "Explorar proyectos",
    ctaHref: "#campana",
    isInternalRoute: false,
  },
  {
    id: 5,
    label: "Paso 5",
    shortTitle: "Transparencia",
    subtitle: "Evidencia pública",
    heading: "Transparencia en tiempo real",
    body: "Donantes y fundación consultan en cualquier momento cuánto dinero ingresó al proyecto, cuánto se liberó por hito y qué evidencia respalda cada entrega, sin exponer datos personales.",
    outcome: "Auditoría abierta y trazable para toda la comunidad.",
    ctaLabel: "Ver registro público",
    ctaHref: "#transparencia",
    isInternalRoute: false,
  },
];

function StepPreviewCard({ stepId }: { stepId: number }) {
  if (stepId === 1) {
    const modules = [
      "Marketing digital",
      "Formulación técnica de proyectos",
      "Contabilidad básica",
    ];
    return (
      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
        <div className="flex items-center gap-gutter-xs text-light-secondary">
          <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="font-label text-label-sm">
            3 módulos prácticos
          </span>
        </div>
        <ul className="flex flex-col gap-gutter-xs">
          {modules.map((mod) => (
            <li
              key={mod}
              className="flex items-center gap-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-sm py-2"
            >
              <span className="inline-flex w-5 h-5 items-center justify-center rounded-full bg-light-primary-container text-light-primary shrink-0">
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span className="font-label text-label-sm text-light-on-surface">
                {mod}
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (stepId === 2) {
    return (
      <div className="rounded-2xl bg-light-surface border border-leaf-sage/60 p-gutter-md flex items-center gap-gutter-md shadow-xs">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/sello-renova.jpg"
          alt="Emblema oficial Sello RENOVA"
          width={88}
          height={88}
          loading="lazy"
          className="w-20 h-20 sm:w-22 sm:h-22 rounded-full object-cover border-2 border-leaf-sage/60 shrink-0 shadow-xs"
        />
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-light-primary-container text-light-on-primary-container px-2.5 py-0.5 font-label text-label-sm">
              <BadgeCheck
                className="w-3.5 h-3.5 text-light-primary shrink-0"
                aria-hidden="true"
              />
              Sello Renova
            </span>
            <span className="font-mono text-label-sm text-light-secondary tabular-nums">
              #RNV-2026-014
            </span>
          </div>
          <p className="font-label text-label-lg text-light-primary">
            Credencial verificada
          </p>
          <p className="font-body text-label-sm text-light-on-surface-variant">
            Habilita la publicación de campañas y recepción de aportes protegidos.
          </p>
        </div>
      </div>
    );
  }

  if (stepId === 3) {
    const tranches = [
      { label: "Hito 1", amount: "$500k", pct: "50%", tone: "bg-light-primary" },
      { label: "Hito 2", amount: "$250k", pct: "25%", tone: "bg-light-secondary" },
      { label: "Hito 3", amount: "$250k", pct: "25%", tone: "bg-mint-emerald" },
    ];
    return (
      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
        <div className="flex items-center gap-gutter-xs text-light-secondary">
          <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="font-label text-label-sm">
            Ejemplo de meta · $1.000.000 COP
          </span>
        </div>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-light-surface-container-high gap-0.5">
          {tranches.map((t) => (
            <div
              key={t.label}
              className={`${t.tone} h-full`}
              style={{ width: t.pct }}
            />
          ))}
        </div>
        <div className="grid grid-cols-3 gap-gutter-xs text-center">
          {tranches.map((t) => (
            <div
              key={t.label}
              className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-2 py-1.5"
            >
              <p className="font-mono text-label-sm text-light-primary tabular-nums">
                {t.amount}
              </p>
              <p className="font-label text-label-sm text-light-on-surface-variant">
                {t.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (stepId === 4) {
    return (
      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
        <div className="flex items-center gap-gutter-xs text-light-secondary">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="font-label text-label-sm">
            Flujo de fondos protegido
          </span>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          {[
            "1. Aporte ingresa en custodia",
            "2. Organización sube evidencia",
            "3. Fundación aprueba y libera",
          ].map((line) => (
            <div
              key={line}
              className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-sm py-2 font-label text-label-sm text-light-on-surface"
            >
              {line}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
      <div className="flex items-center gap-gutter-xs text-light-secondary">
        <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className="font-label text-label-sm">
          Auditoría abierta · sin datos personales
        </span>
      </div>
      <div className="flex flex-col gap-gutter-xs font-mono text-label-sm tabular-nums">
        <div className="flex items-center justify-between rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-sm py-2">
          <span className="text-light-on-surface-variant">Hito 1 · 0x3d19…7b04</span>
          <span className="text-light-primary">Liberado</span>
        </div>
        <div className="flex items-center justify-between rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-sm py-2">
          <span className="text-light-on-surface-variant">Hito 2 · 0x8a4f…92c1</span>
          <span className="text-light-secondary">En revisión</span>
        </div>
      </div>
    </div>
  );
}

function StepIcon({ stepId, className = "w-4 h-4" }: { stepId: number; className?: string }) {
  if (stepId === 1) return <Sprout className={className} aria-hidden="true" />;
  if (stepId === 2) return <BadgeCheck className={className} aria-hidden="true" />;
  if (stepId === 3) return <Flag className={className} aria-hidden="true" />;
  if (stepId === 4) return <HandHeart className={className} aria-hidden="true" />;
  return <Eye className={className} aria-hidden="true" />;
}

function StepCta({ step }: { step: JourneyStep }) {
  const cls =
    "inline-flex min-h-11 items-center justify-center gap-gutter-xs rounded-full bg-light-primary text-light-on-primary px-gutter-lg font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary";

  if (step.isInternalRoute) {
    return (
      <Link href={step.ctaHref} className={cls}>
        <span>{step.ctaLabel}</span>
        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
      </Link>
    );
  }

  return (
    <a href={step.ctaHref} className={cls}>
      <span>{step.ctaLabel}</span>
      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
    </a>
  );
}

export function JourneyTabs() {
  const [activeStep, setActiveStep] = useState(1);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = Math.max(
    0,
    STEPS.findIndex((s) => s.id === activeStep),
  );
  const current = STEPS[activeIndex] ?? STEPS[0];
  const progressPct = (activeIndex / (STEPS.length - 1)) * 100;

  function selectByIndex(index: number) {
    const clamped = (index + STEPS.length) % STEPS.length;
    setActiveStep(STEPS[clamped].id);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % STEPS.length;
    else if (e.key === "ArrowLeft")
      nextIndex = (index - 1 + STEPS.length) % STEPS.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = STEPS.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      setActiveStep(STEPS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  return (
    <section
      id="recorrido"
      className="scroll-mt-24 max-w-6xl mx-auto px-page-margin py-section"
    >
      <div className="flex flex-col gap-gutter-sm mb-gutter-xl max-w-2xl">
        <span className="eco-badge-smile inline-flex items-center gap-1.5 self-start rounded-full px-3.5 py-1 font-label text-label-sm">
          <Sprout className="w-3.5 h-3.5 text-botanical-emerald" aria-hidden="true" />
          <span>Paso a paso · De la idea a la evidencia</span>
        </span>
        <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary text-balance">
          El recorrido de la organización al impacto
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
          Cada iniciativa comunitaria recorre cinco etapas claras antes y
          durante la recepción de donaciones, asegurando capacidad
          administrativa y trazabilidad total.
        </p>
      </div>

      {/* Desktop: stepper conectado con línea de progreso + panel animado */}
      <div className="hidden md:block">
        <div
          className="relative mb-gutter-xl"
          role="tablist"
          aria-label="Etapas del recorrido RENOVA"
        >
          {/* Línea de fondo y progreso */}
          <div
            aria-hidden="true"
            className="absolute top-6 left-[10%] right-[10%] h-1 rounded-full bg-light-outline-variant/80 overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#1d4e35] via-[#2b6b53] to-[#8cb87e] transition-[width] duration-300 ease-out motion-reduce:transition-none"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="relative grid grid-cols-5 gap-gutter-md">
            {STEPS.map((step, index) => {
              const isCurrent = step.id === activeStep;
              const isCompleted = index < activeIndex;
              return (
                <button
                  key={step.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`renova-tab-${step.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-controls={`renova-panel-${step.id}`}
                  tabIndex={isCurrent ? 0 : -1}
                  onClick={() => setActiveStep(step.id)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  className="group flex flex-col items-center text-center gap-gutter-xs cursor-pointer rounded-xl py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-light-primary"
                >
                  <span
                    className={`relative inline-flex h-12 w-12 items-center justify-center rounded-2xl border-2 font-mono text-mono-md transition-[transform,background-color,border-color,box-shadow] duration-200 ease-out ${
                      isCurrent
                        ? "bg-gradient-to-br from-[#1d4e35] to-[#2b6b53] border-[#1d4e35] text-light-on-primary ring-4 ring-[#8cb87e]/35 shadow-md -translate-y-0.5"
                        : isCompleted
                          ? "bg-light-primary-container border-botanical-emerald text-light-primary"
                          : "bg-light-surface border-light-outline-variant text-light-on-surface-variant group-hover:border-leaf-sage group-hover:text-light-primary group-hover:bg-light-secondary-container/60"
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <StepIcon stepId={step.id} className="w-5 h-5" />
                    )}
                    <span
                      className={`absolute -bottom-1.5 -right-1.5 inline-flex h-5 min-w-5 px-1 items-center justify-center rounded-full font-mono text-[10px] font-semibold tabular-nums border ${
                        isCurrent
                          ? "bg-warm-smile text-light-primary border-light-surface"
                          : "bg-light-surface text-light-primary border-light-outline-variant"
                      }`}
                    >
                      {step.id}
                    </span>
                  </span>
                  <span
                    className={`font-title text-label-lg mt-2 transition-colors duration-150 ${
                      isCurrent
                        ? "text-light-primary"
                        : "text-light-on-surface group-hover:text-light-primary"
                    }`}
                  >
                    {step.shortTitle}
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    {step.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div
          id={`renova-panel-${current.id}`}
          role="tabpanel"
          aria-labelledby={`renova-tab-${current.id}`}
          tabIndex={0}
          className="eco-card relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#ffffff] via-[#fafaf3] to-[#edf7ef] p-gutter-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
        >
          <div
            key={current.id}
            className="animate-journey-panel grid grid-cols-12 gap-gutter-xl items-center"
          >
            <div className="col-span-7 flex flex-col gap-gutter-md">
              <div className="inline-flex items-center gap-gutter-sm">
                <span className="font-mono text-mono-md text-light-secondary tabular-nums">
                  {current.label} de {STEPS.length}
                </span>
                <span
                  aria-hidden="true"
                  className="h-1 w-1 rounded-full bg-light-outline"
                />
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  {current.subtitle}
                </span>
              </div>

              <h3 className="font-headline text-headline-md text-light-primary text-balance">
                {current.heading}
              </h3>

              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                {current.body}
              </p>

              <p className="font-label text-label-sm text-light-primary">
                Resultado: {current.outcome}
              </p>

              <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                <StepCta step={current} />

                <div className="flex items-center gap-gutter-xs ml-auto">
                  <button
                    type="button"
                    onClick={() => selectByIndex(activeIndex - 1)}
                    disabled={activeIndex === 0}
                    aria-label="Paso anterior"
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-light-outline bg-light-surface text-light-primary transition-colors duration-150 ease-out hover:bg-light-secondary-container disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => selectByIndex(activeIndex + 1)}
                    disabled={activeIndex === STEPS.length - 1}
                    aria-label="Siguiente paso"
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-light-outline bg-light-surface text-light-primary transition-colors duration-150 ease-out hover:bg-light-secondary-container disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                  >
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            <div className="col-span-5">
              <StepPreviewCard stepId={current.id} />
            </div>
          </div>
        </div>
      </div>

      {/* Móvil: acordeón para ver el detalle justo debajo del paso */}
      <div className="md:hidden flex flex-col gap-gutter-sm">
        {STEPS.map((step, index) => {
          const isOpen = step.id === activeStep;
          const isCompleted = index < activeIndex;
          return (
            <div
              key={step.id}
              className={`rounded-lg border transition-colors duration-150 overflow-hidden ${
                isOpen
                  ? "border-light-primary bg-light-surface-container"
                  : "border-light-outline-variant bg-light-surface-container-low"
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`renova-mobile-panel-${step.id}`}
                onClick={() => setActiveStep(step.id)}
                className="w-full min-h-11 px-gutter-md py-gutter-md flex items-center gap-gutter-md text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-light-primary"
              >
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 font-mono text-label-sm ${
                    isOpen
                      ? "bg-light-primary border-light-primary text-light-on-primary"
                      : isCompleted
                        ? "bg-light-primary-container border-light-primary text-light-primary"
                        : "bg-light-surface border-light-outline-variant text-light-on-surface-variant"
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    step.id
                  )}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-title text-label-lg text-light-on-surface">
                    {step.shortTitle}
                  </p>
                  <p className="font-label text-label-sm text-light-on-surface-variant">
                    {step.subtitle}
                  </p>
                </div>
                <ChevronDown
                  className={`w-5 h-5 text-light-primary shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
                    isOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isOpen && (
                <div
                  id={`renova-mobile-panel-${step.id}`}
                  className="animate-journey-panel px-gutter-md pb-gutter-md pt-gutter-xs flex flex-col gap-gutter-md border-t border-light-outline-variant/60"
                >
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {step.body}
                  </p>
                  <StepPreviewCard stepId={step.id} />
                  <p className="font-label text-label-sm text-light-primary">
                    Resultado: {step.outcome}
                  </p>
                  <StepCta step={step} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
