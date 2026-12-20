"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Award,
  CheckCircle2,
  RotateCcw,
  X,
} from "lucide-react";
import { type OrganizationModuleStatus } from "@/data/fundacionMock";
import { useFoundationStore } from "@/components/fundacion/FoundationStore";

const STATUS_LABELS: Record<OrganizationModuleStatus, string> = {
  pendiente: "Por evaluar",
  aprobada: "Sello RENOVA otorgado",
  refuerzo: "En refuerzo",
};

const COL_DIVIDER_TH =
  "relative before:content-[''] before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-5 before:w-px before:bg-light-outline-variant";

const COL_DIVIDER_TD =
  "relative before:content-[''] before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-8 before:w-px before:bg-light-outline-variant";

const SPANISH_MONTHS: Record<string, number> = {
  ene: 0,
  feb: 1,
  mar: 2,
  abr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  ago: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dic: 11,
};

function parseSpanishShortDate(raw: string): number {
  const [dayStr, monthStr, yearStr] = raw.trim().toLowerCase().split(/\s+/);
  const day = Number(dayStr) || 1;
  const month = SPANISH_MONTHS[monthStr] ?? 0;
  const year = Number(yearStr) || 2026;
  return new Date(year, month, day).getTime();
}

function getProgressBadgeClasses(value: number): string {
  if (value >= 100) {
    return "bg-light-primary-container text-light-on-primary-container border border-light-secondary/30";
  }
  if (value >= 80) {
    return "bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/40";
  }
  return "bg-light-error-container text-light-on-error-container border border-light-error/30";
}

export default function CapacitacionPage() {
  const { organizations, decideOrganization } = useFoundationStore();
  const [filter, setFilter] = useState<"todas" | "pendiente" | "refuerzo">(
    "todas",
  );
  const [dateSortDir, setDateSortDir] = useState<"asc" | "desc" | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    kind: "aprobada" | "refuerzo";
  } | null>(null);
  const [toastVisible, setToastVisible] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const raf = window.requestAnimationFrame(() => {
      setToastVisible(true);
    });
    const hideTimer = window.setTimeout(() => {
      setToastVisible(false);
    }, 4200);
    const clearTimer = window.setTimeout(() => {
      setToast(null);
    }, 4520);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(hideTimer);
      window.clearTimeout(clearTimer);
    };
  }, [toast]);

  const dismissToast = () => {
    setToastVisible(false);
    window.setTimeout(() => {
      setToast(null);
    }, 300);
  };

  const handleDecision = (
    id: string,
    nextStatus: "aprobada" | "refuerzo",
  ) => {
    const targetOrg = decideOrganization(id, nextStatus);
    if (!targetOrg) return;

    setToastVisible(false);
    setToast({
      kind: nextStatus,
      message:
        nextStatus === "aprobada"
          ? `Se otorgó el Sello RENOVA a ${targetOrg.name} y pasó a la sección Organizaciones.`
          : `Se solicitó refuerzo para ${targetOrg.name}.`,
    });
  };

  const visibleOrgs = useMemo(() => {
    const pendingOrRefuerzoOrgs = organizations.filter(
      (o) => o.status !== "aprobada",
    );
    const filtered =
      filter === "todas"
        ? pendingOrRefuerzoOrgs
        : pendingOrRefuerzoOrgs.filter((o) => o.status === filter);

    if (!dateSortDir) return filtered;

    return [...filtered].sort((a, b) => {
      const diff =
        parseSpanishShortDate(a.testDate) - parseSpanishShortDate(b.testDate);
      return dateSortDir === "asc" ? diff : -diff;
    });
  }, [organizations, filter, dateSortDir]);

  return (
    <div className="max-w-6xl w-full min-w-0 mx-auto px-gutter-md sm:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      <section className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs max-w-2xl">
          <span className="inline-flex items-center self-start rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-md py-1 font-label text-label-sm">
            Etapas 1 y 2 · Fortalecimiento y habilitación
          </span>
          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-primary">
            Evaluación de módulos RENOVA
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Verifica que cada organización local complete marketing digital,
            formulación de proyectos y contabilidad antes de otorgar el Sello
            RENOVA.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filtrar organizaciones por estado"
          className="flex flex-wrap items-center gap-gutter-xs"
        >
          {(["todas", "pendiente", "refuerzo"] as const).map(
            (key) => {
              const active = filter === key;
              const label =
                key === "todas" ? "Todas" : STATUS_LABELS[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`min-h-[40px] rounded-full px-gutter-md py-2 font-label text-label-sm transition-colors duration-150 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                    active
                      ? "bg-light-primary text-light-on-primary"
                      : "bg-light-surface-container border border-light-outline-variant text-light-on-surface-variant hover:bg-light-secondary-container"
                  }`}
                >
                  {label}
                </button>
              );
            },
          )}
        </div>
      </section>

      <section className="rounded-lg bg-light-surface border border-light-outline-variant overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1020px] table-fixed text-left border-collapse">
            <colgroup>
              <col className="w-[23%]" />
              <col className="w-[13%]" />
              <col className="w-[11%]" />
              <col className="w-[10%]" />
              <col className="w-[10%]" />
              <col className="w-[12%]" />
              <col className="w-[21%]" />
            </colgroup>
            <thead>
              <tr className="bg-light-surface-container border-b border-light-outline-variant">
                <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface">
                  Organización local
                </th>
                <th
                  aria-sort={
                    dateSortDir === "asc"
                      ? "ascending"
                      : dateSortDir === "desc"
                        ? "descending"
                        : "none"
                  }
                  className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setDateSortDir((prev) =>
                        prev === "asc" ? "desc" : "asc",
                      )
                    }
                    className="inline-flex items-center justify-center gap-1 hover:text-light-primary cursor-pointer"
                  >
                    <span>Fecha del test</span>
                    {dateSortDir === "asc" ? (
                      <ArrowUp
                        className="w-3.5 h-3.5 text-light-primary"
                        aria-hidden="true"
                      />
                    ) : dateSortDir === "desc" ? (
                      <ArrowDown
                        className="w-3.5 h-3.5 text-light-primary"
                        aria-hidden="true"
                      />
                    ) : (
                      <ArrowUpDown
                        className="w-3.5 h-3.5 opacity-60"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </th>
                <th className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}>
                  Marketing digital
                </th>
                <th className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}>
                  Formulación
                </th>
                <th className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}>
                  Contabilidad
                </th>
                <th className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}>
                  Estado
                </th>
                <th className={`px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}>
                  Decisión de la fundación
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {visibleOrgs.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-gutter-lg py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                  >
                    No hay organizaciones en este estado.
                  </td>
                </tr>
              )}
              {visibleOrgs.map((org, idx) => {
                const isReadyForSeal =
                  org.marketingProgress >= 100 &&
                  org.projectsProgress >= 100 &&
                  org.accountingProgress >= 100;
                return (
                <tr
                  key={org.id}
                  className={
                    idx % 2 === 0
                      ? "bg-light-surface"
                      : "bg-light-surface-container-low"
                  }
                >
                  <td className={`px-gutter-lg py-gutter-md ${COL_DIVIDER_TD}`}>
                    <div className="flex flex-col">
                      <span className="font-title text-body-md font-semibold text-light-on-surface">
                        {org.name}
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        {org.territory} · {org.axis}
                      </span>
                    </div>
                  </td>
                  <td
                    className={`px-gutter-md py-gutter-md text-center font-label text-label-sm text-light-on-surface-variant ${COL_DIVIDER_TD}`}
                  >
                    {org.testDate}
                  </td>
                  <td className={`px-gutter-md py-gutter-md text-center ${COL_DIVIDER_TD}`}>
                    <span
                      className={`inline-flex items-center justify-center rounded-full px-3 py-1 font-mono text-label-sm font-semibold tabular-nums ${getProgressBadgeClasses(org.marketingProgress)}`}
                    >
                      {org.marketingProgress}%
                    </span>
                  </td>
                  <td className={`px-gutter-md py-gutter-md text-center ${COL_DIVIDER_TD}`}>
                    <span
                      className={`inline-flex items-center justify-center rounded-full px-3 py-1 font-mono text-label-sm font-semibold tabular-nums ${getProgressBadgeClasses(org.projectsProgress)}`}
                    >
                      {org.projectsProgress}%
                    </span>
                  </td>
                  <td className={`px-gutter-md py-gutter-md text-center ${COL_DIVIDER_TD}`}>
                    <span
                      className={`inline-flex items-center justify-center rounded-full px-3 py-1 font-mono text-label-sm font-semibold tabular-nums ${getProgressBadgeClasses(org.accountingProgress)}`}
                    >
                      {org.accountingProgress}%
                    </span>
                  </td>
                  <td className={`px-gutter-md py-gutter-md ${COL_DIVIDER_TD}`}>
                    <div className="flex flex-col items-center justify-center gap-1 text-center">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-label text-label-sm ${
                          org.status === "aprobada"
                            ? "bg-light-primary-container text-light-on-primary-container"
                            : org.status === "refuerzo"
                              ? "bg-light-error-container text-light-on-error-container"
                              : "bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant"
                        }`}
                      >
                        {org.status === "aprobada" && (
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-light-primary"
                            aria-hidden="true"
                          />
                        )}
                        {STATUS_LABELS[org.status]}
                      </span>
                    </div>
                  </td>
                  <td className={`px-gutter-lg py-gutter-md ${COL_DIVIDER_TD}`}>
                    <div className="flex flex-col items-center justify-center gap-gutter-xs">
                      <button
                        type="button"
                        onClick={() => handleDecision(org.id, "aprobada")}
                        disabled={!isReadyForSeal}
                        title={
                          isReadyForSeal
                            ? "Otorgar Sello RENOVA"
                            : "Requiere 100% en los 3 módulos"
                        }
                        className="w-full max-w-[205px] whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-gutter-md py-2 font-label text-label-sm transition-colors duration-150 ease-out hover:bg-light-secondary disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                      >
                        <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Otorgar Sello RENOVA</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecision(org.id, "refuerzo")}
                        className="w-full max-w-[205px] whitespace-nowrap inline-flex items-center justify-center gap-1.5 rounded-full border border-light-outline text-light-primary px-gutter-md py-2 font-label text-label-sm transition-colors duration-150 ease-out hover:bg-light-surface-container cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                      >
                        <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Solicitar refuerzo</span>
                      </button>
                      {!isReadyForSeal && (
                        <span className="font-label text-label-sm text-light-on-surface-variant text-center">
                          Requiere 100% en los 3 módulos
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 rounded-xl bg-light-primary-container text-light-on-primary-container shadow-[0_8px_24px_rgba(15,31,24,0.16)] border border-light-secondary/30 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md transition-all duration-300 ease-out motion-reduce:transition-none ${
            toastVisible
              ? "translate-y-0 opacity-100"
              : "translate-y-10 opacity-0 pointer-events-none"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {toast.kind === "aprobada" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-light-primary" aria-hidden="true" />
            ) : (
              <RotateCcw className="w-4 h-4 shrink-0 text-light-primary" aria-hidden="true" />
            )}
            <span className="font-label text-label-md leading-snug">
              {toast.message}
            </span>
          </div>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Cerrar notificación"
            className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-light-primary/80 hover:text-light-primary hover:bg-light-primary/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
