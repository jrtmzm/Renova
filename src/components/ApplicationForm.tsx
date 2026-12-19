"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Send } from "lucide-react";
import type { PublicOrganization } from "@/lib/types";

const ACTION_LINES = [
  "Conservación y educación ambiental",
  "Economía circular y reciclaje inclusivo",
  "Turismo sostenible y patrimonio",
  "Desarrollo territorial y artesanías",
];

export function ApplicationForm({
  organizations,
}: {
  organizations: PublicOrganization[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [actionLine, setActionLine] = useState(ACTION_LINES[0]);
  const [estimatedGoalCop, setEstimatedGoalCop] = useState("");
  const [initiativeSummary, setInitiativeSummary] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdCode, setCreatedCode] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setCreatedCode(null);

    try {
      const res = await fetch("/api/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          contactEmail,
          actionLine,
          estimatedGoalCop,
          initiativeSummary,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        organization?: PublicOrganization;
      };
      if (!res.ok || !json.organization) {
        throw new Error(json.error || "No se pudo guardar la postulación.");
      }

      setCreatedCode(json.organization.renovaSeal.code);
      setName("");
      setContactEmail("");
      setEstimatedGoalCop("");
      setInitiativeSummary("");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al enviar la postulación.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="postular"
      className="bg-light-surface-container border-t border-light-outline-variant py-section"
    >
      <div className="max-w-4xl mx-auto px-page-margin">
        <div className="flex flex-col gap-gutter-sm mb-gutter-xl text-center items-center">
          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary">
            Postula tu organización comunitaria
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
            Si lideras un colectivo ambiental, de ecoturismo o economía circular
            en el Atlántico, regístrate para completar los módulos RENOVA y
            habilitar tu campaña con escrow protegido.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-lg bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">
                Nombre de la organización o colectivo
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Colectivo Eco-Tambor"
                aria-describedby="org-hint"
                className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface placeholder:text-light-on-surface-variant/60 px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
              />
              <span
                id="org-hint"
                className="font-label text-label-sm text-light-on-surface-variant"
              >
                No requiere Cámara de Comercio ni RUT previo
              </span>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">
                Correo electrónico de contacto
              </span>
              <div className="relative flex items-center">
                <Mail
                  aria-hidden="true"
                  className="w-5 h-5 text-light-on-surface-variant absolute left-3 pointer-events-none"
                />
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="liderazgo@colectivo.org"
                  inputMode="email"
                  aria-describedby="email-hint"
                  className="w-full rounded bg-light-surface-container-low border border-light-outline text-light-on-surface placeholder:text-light-on-surface-variant/60 pl-10 pr-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                />
              </div>
              <span
                id="email-hint"
                className="font-label text-label-sm text-light-on-surface-variant"
              >
                Usado solo para coordinación interna, nunca en blockchain
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">
                Línea de acción ambiental
              </span>
              <select
                value={actionLine}
                onChange={(e) => setActionLine(e.target.value)}
                className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
              >
                {ACTION_LINES.map((line) => (
                  <option key={line} value={line}>
                    {line}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">
                Meta estimada del proyecto (COP)
              </span>
              <input
                type="text"
                required
                value={estimatedGoalCop}
                onChange={(e) => setEstimatedGoalCop(e.target.value)}
                placeholder="Ej. $1.000.000"
                className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface placeholder:text-light-on-surface-variant/60 px-gutter-md py-gutter-sm text-body-md tabular-nums focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
              />
            </label>
          </div>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Resumen de la iniciativa e hitos propuestos
            </span>
            <textarea
              rows={3}
              required
              value={initiativeSummary}
              onChange={(e) => setInitiativeSummary(e.target.value)}
              placeholder="Describe qué necesita tu comunidad y cómo dividirías la entrega en 2 o 3 hitos verificables..."
              className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface placeholder:text-light-on-surface-variant/60 px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Paso siguiente: diagnóstico y asignación de módulos RENOVA.
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-xl py-gutter-sm font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary disabled:opacity-60 cursor-pointer"
            >
              <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {submitting ? "Enviando..." : "Enviar postulación"}
              </span>
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-md bg-light-error-container text-light-on-error-container p-gutter-md font-label text-label-lg text-center"
            >
              {error}
            </p>
          )}

          {createdCode && (
            <p
              role="status"
              className="rounded-md bg-light-surface-container-high text-light-primary p-gutter-md font-label text-label-lg text-center"
            >
              Postulación recibida ({createdCode}). Tus datos de contacto
              quedan resguardados off-chain; siguiente paso: completar los
              módulos RENOVA.
            </p>
          )}
        </form>

        {/* Compact public directory count (no emails / no PII) */}
        <div className="mt-gutter-lg rounded-lg bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-lg text-light-primary">
              Organizaciones en ruta RENOVA ({organizations.length})
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Solo códigos públicos y avance de módulos (cero PII)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            {organizations.map((org) => {
              const completed = org.modules.filter((m) => m.completed).length;
              return (
                <div
                  key={org.id}
                  className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm"
                >
                  <div className="min-w-0">
                    <p className="font-label text-label-lg text-light-on-surface truncate">
                      {org.name}
                    </p>
                    <p className="font-mono text-label-sm text-light-on-surface-variant">
                      {org.renovaSeal.code} · {org.actionLine}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-light-surface-container-high text-light-primary px-gutter-sm py-gutter-xs font-mono text-label-sm tabular-nums">
                    {completed}/3
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
