"use client";

import { useState } from "react";
import { Award, CheckCircle2, RotateCcw } from "lucide-react";
import {
  INITIAL_ORGANIZATIONS,
  type OrganizationEvaluation,
  type OrganizationModuleStatus,
} from "@/data/fundacionMock";

const STATUS_LABELS: Record<OrganizationModuleStatus, string> = {
  pendiente: "Por evaluar",
  aprobada: "Sello RENOVA otorgado",
  refuerzo: "En refuerzo",
};

export default function CapacitacionPage() {
  const [organizations, setOrganizations] = useState<OrganizationEvaluation[]>(
    INITIAL_ORGANIZATIONS,
  );
  const [filter, setFilter] = useState<"todas" | OrganizationModuleStatus>(
    "todas",
  );

  const handleDecision = (
    id: string,
    nextStatus: "aprobada" | "refuerzo",
  ) => {
    setOrganizations((prev) =>
      prev.map((org) =>
        org.id === id
          ? {
              ...org,
              status: nextStatus,
              selloHash:
                nextStatus === "aprobada"
                  ? org.selloHash ?? "G9RN...7X3A"
                  : undefined,
            }
          : org,
      ),
    );
  };

  const visibleOrgs =
    filter === "todas"
      ? organizations
      : organizations.filter((o) => o.status === filter);

  return (
    <div className="max-w-6xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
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
          {(["todas", "pendiente", "aprobada", "refuerzo"] as const).map(
            (key) => {
              const active = filter === key;
              const label =
                key === "todas" ? "Todas" : STATUS_LABELS[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`rounded-full px-gutter-md py-2 font-label text-label-sm transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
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
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-light-surface-container border-b border-light-outline-variant">
                <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface">
                  Organización local
                </th>
                <th className="px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface">
                  Marketing digital
                </th>
                <th className="px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface">
                  Formulación
                </th>
                <th className="px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface">
                  Contabilidad
                </th>
                <th className="px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface">
                  Estado
                </th>
                <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface text-right">
                  Decisión de la fundación
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {visibleOrgs.map((org, idx) => (
                <tr
                  key={org.id}
                  className={
                    idx % 2 === 0
                      ? "bg-light-surface"
                      : "bg-light-surface-container-low"
                  }
                >
                  <td className="px-gutter-lg py-gutter-md">
                    <div className="flex flex-col">
                      <span className="font-title text-body-md font-semibold text-light-on-surface">
                        {org.name}
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        {org.territory} · {org.axis}
                      </span>
                    </div>
                  </td>
                  <td className="px-gutter-md py-gutter-md font-mono text-mono-md text-light-primary tabular-nums">
                    {org.marketingProgress}%
                  </td>
                  <td className="px-gutter-md py-gutter-md font-mono text-mono-md text-light-primary tabular-nums">
                    {org.projectsProgress}%
                  </td>
                  <td className="px-gutter-md py-gutter-md font-mono text-mono-md text-light-primary tabular-nums">
                    {org.accountingProgress}%
                  </td>
                  <td className="px-gutter-md py-gutter-md">
                    <div className="flex flex-col items-start gap-1">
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
                      {org.selloHash && (
                        <span className="font-mono text-label-sm text-light-secondary">
                          Credencial: {org.selloHash}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-gutter-lg py-gutter-md">
                    <div className="flex flex-wrap items-center justify-end gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => handleDecision(org.id, "aprobada")}
                        disabled={org.status === "aprobada"}
                        className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-gutter-md py-2 font-label text-label-sm transition-colors duration-150 ease-out hover:bg-light-secondary disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                      >
                        <Award className="w-4 h-4" aria-hidden="true" />
                        <span>Otorgar Sello RENOVA</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecision(org.id, "refuerzo")}
                        disabled={org.status === "refuerzo"}
                        className="inline-flex items-center gap-1.5 rounded-full border border-light-outline text-light-primary px-gutter-md py-2 font-label text-label-sm transition-colors duration-150 ease-out hover:bg-light-surface-container disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                      >
                        <RotateCcw className="w-4 h-4" aria-hidden="true" />
                        <span>Solicitar refuerzo</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
