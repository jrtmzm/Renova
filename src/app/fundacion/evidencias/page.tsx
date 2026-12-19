"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  RotateCcw,
  Send,
} from "lucide-react";
import {
  INITIAL_EVIDENCES,
  type EvidenceSubmission,
  formatCop,
} from "@/data/fundacionMock";

export default function EvidenciasPage() {
  const [evidences, setEvidences] =
    useState<EvidenceSubmission[]>(INITIAL_EVIDENCES);

  const handleDecision = (
    id: string,
    nextStatus: "aprobada" | "correccion",
  ) => {
    setEvidences((prev) =>
      prev.map((ev) => {
        if (ev.id !== id) return ev;
        return {
          ...ev,
          status: nextStatus,
          remainingMilestones:
            nextStatus === "aprobada" && ev.status !== "aprobada"
              ? Math.max(0, ev.remainingMilestones - 1)
              : ev.remainingMilestones,
        };
      }),
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      <section className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs max-w-2xl">
          <span className="inline-flex items-center self-start rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-md py-1 font-label text-label-sm">
            Etapas 4 y 5 · Evidencias, liberación y transparencia
          </span>
          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-primary">
            Revisión de evidencias y liberación de hitos
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Verifica los soportes cargados por cada organización local. Al
            aprobar la evidencia, Trustless Work libera el monto del hito en
            Stellar Testnet y actualiza el Portal de transparencia.
          </p>
        </div>

        <Link
          href="/#transparencia"
          className="inline-flex items-center gap-2 rounded-full border border-light-outline text-light-primary px-gutter-lg py-2.5 font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
        >
          <span>Ir al portal de transparencia</span>
          <ExternalLink className="w-4 h-4" aria-hidden="true" />
        </Link>
      </section>

      <section className="flex flex-col gap-gutter-lg">
        {evidences.map((ev) => (
          <article
            key={ev.id}
            className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex flex-wrap items-start justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <span className="font-label text-label-sm text-light-secondary">
                    {ev.organization} · {ev.submittedAt}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-label text-label-sm ${
                      ev.status === "aprobada"
                        ? "bg-light-primary-container text-light-on-primary-container"
                        : ev.status === "correccion"
                          ? "bg-light-error-container text-light-on-error-container"
                          : "bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant"
                    }`}
                  >
                    {ev.status === "aprobada" && (
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-light-primary"
                        aria-hidden="true"
                      />
                    )}
                    {ev.status === "aprobada"
                      ? "Hito liberado en Stellar"
                      : ev.status === "correccion"
                        ? "Corrección solicitada"
                        : "Pendiente de revisión"}
                  </span>
                </div>

                <h2 className="font-headline text-headline-md text-light-primary">
                  {ev.milestoneLabel}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Iniciativa: {ev.campaignTitle}
                </p>
              </div>

              <div className="rounded-lg bg-light-surface-container border border-light-outline-variant px-gutter-lg py-gutter-md flex flex-col items-end">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Desembolso del hito
                </span>
                <span className="font-mono text-headline-md text-light-primary tabular-nums">
                  {formatCop(ev.amountToReleaseCop)}
                </span>
                <span className="font-label text-label-sm text-light-secondary">
                  {ev.remainingMilestones} de {ev.totalMilestones} hitos
                  restantes
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              {ev.attachments.map((file) => (
                <span
                  key={file}
                  className="inline-flex items-center gap-1.5 rounded-full bg-light-surface border border-light-outline-variant px-gutter-md py-1.5 font-mono text-label-sm text-light-on-surface"
                >
                  <FileText
                    className="w-3.5 h-3.5 text-light-secondary"
                    aria-hidden="true"
                  />
                  <span>{file}</span>
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => handleDecision(ev.id, "correccion")}
                disabled={ev.status === "aprobada"}
                className="inline-flex items-center gap-1.5 rounded-full border border-light-outline text-light-primary px-gutter-md py-2 font-label text-label-sm transition-colors duration-150 ease-out hover:bg-light-surface-container disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Solicitar corrección</span>
              </button>

              <button
                type="button"
                onClick={() => handleDecision(ev.id, "aprobada")}
                disabled={ev.status === "aprobada"}
                className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2 font-label text-label-sm transition-colors duration-150 ease-out hover:bg-light-secondary disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>
                  {ev.status === "aprobada"
                    ? "Fondos liberados"
                    : "Aprobar evidencia y liberar hito"}
                </span>
              </button>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
