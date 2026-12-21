"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileSignature,
  Lock,
  Minus,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import {
  type CampaignMilestone,
  type CampaignProposal,
  formatCop,
} from "@/data/fundacionMock";
import { useFoundationStore } from "@/components/fundacion/FoundationStore";
import {
  FoundationMessageComposer,
  type ApprovedMessageRecipient,
} from "@/components/messages/FoundationMessageComposer";

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function calcAmountFromProportion(goalCop: number, pct: number): number {
  return Math.round((goalCop * pct) / 100);
}

export default function CampanasPage() {
  const { campaigns, saveCampaignMilestones } = useFoundationStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(
    null,
  );
  const [draftMilestones, setDraftMilestones] = useState<CampaignMilestone[]>(
    [],
  );
  const [confirmingPublish, setConfirmingPublish] = useState(false);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);

  const selectedCampaign =
    campaigns.find((c) => c.id === selectedCampaignId) ?? null;
  const pendingCampaigns = useMemo(() => {
    const base = campaigns.filter((c) => c.status === "por_verificar");
    const q = normalizeText(searchQuery.trim());
    if (!q) return base;
    return base.filter(
      (c) =>
        normalizeText(c.title).includes(q) ||
        normalizeText(c.organization).includes(q) ||
        normalizeText(c.territory).includes(q),
    );
  }, [campaigns, searchQuery]);
  const approvedRecipients = useMemo<ApprovedMessageRecipient[]>(() => {
    return campaigns
      .filter((c) => c.status === "publicada" || c.status === "finalizada")
      .map((c, idx) => ({
        orgCode: c.orgCode || `RNV-2026-${String(20 + idx).padStart(3, "0")}`,
        orgName: c.organization,
        projectCode: c.id.toUpperCase(),
        projectTitle: c.title,
        approved: true,
      }));
  }, [campaigns]);

  const isLocked =
    selectedCampaign?.status === "publicada" ||
    selectedCampaign?.status === "finalizada";

  const closeModal = () => {
    setSelectedCampaignId(null);
    setConfirmingPublish(false);
    window.requestAnimationFrame(() => {
      openerRef.current?.focus();
    });
  };

  useEffect(() => {
    if (!selectedCampaignId) return;

    const dialogEl = dialogRef.current;
    const prevFocused = document.activeElement as HTMLElement | null;
    if (!openerRef.current && prevFocused instanceof HTMLButtonElement) {
      openerRef.current = prevFocused;
    }

    const focusables = dialogEl?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    focusables?.[0]?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedCampaignId(null);
        window.requestAnimationFrame(() => {
          openerRef.current?.focus();
        });
        return;
      }

      if (e.key === "Tab" && dialogEl) {
        const items = Array.from(
          dialogEl.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedCampaignId]);

  const openMilestonesModal = (
    camp: CampaignProposal,
    triggerEl?: HTMLButtonElement | null,
  ) => {
    if (triggerEl) {
      openerRef.current = triggerEl;
    }
    setSelectedCampaignId(camp.id);
    setDraftMilestones(camp.milestones.map((m) => ({ ...m })));
    setConfirmingPublish(false);
  };

  const updateDraftMilestone = (
    milestoneId: string,
    patch: Partial<CampaignMilestone>,
  ) => {
    if (!selectedCampaign || isLocked) return;
    setDraftMilestones((prev) =>
      prev.map((m) => {
        if (m.id !== milestoneId) return m;
        const next = { ...m, ...patch };
        if (patch.proportionPct !== undefined) {
          const clamped = Math.max(0, Math.min(100, patch.proportionPct));
          next.proportionPct = clamped;
          next.amountCop = calcAmountFromProportion(
            selectedCampaign.totalGoalCop,
            clamped,
          );
        }
        return next;
      }),
    );
  };

  const adjustProportion = (milestoneId: string, delta: number) => {
    if (isLocked) return;
    const current = draftMilestones.find((m) => m.id === milestoneId);
    if (!current) return;
    updateDraftMilestone(milestoneId, {
      proportionPct: current.proportionPct + delta,
    });
  };

  const addMilestone = () => {
    if (!selectedCampaign || isLocked) return;
    const usedPct = draftMilestones.reduce(
      (sum, m) => sum + m.proportionPct,
      0,
    );
    const defaultPct = Math.max(0, 100 - usedPct);
    const nextIndex = draftMilestones.length + 1;
    setDraftMilestones((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        title: `Hito ${nextIndex} · Nuevo entregable`,
        proportionPct: defaultPct,
        amountCop: calcAmountFromProportion(
          selectedCampaign.totalGoalCop,
          defaultPct,
        ),
        deadline: "2027-02-28",
        deliverable: "Factura, registro fotográfico y acta comunitaria",
      },
    ]);
  };

  const removeMilestone = (milestoneId: string) => {
    if (isLocked) return;
    setDraftMilestones((prev) =>
      prev.length > 1 ? prev.filter((m) => m.id !== milestoneId) : prev,
    );
  };

  const handleSendGuaranteeContract = (milestoneId: string) => {
    if (isLocked) return;
    updateDraftMilestone(milestoneId, {
      guaranteeContractSent: true,
      guaranteeContractSentAt: new Date().toLocaleDateString("es-CO"),
    });
  };

  const saveDraft = (publish: boolean) => {
    if (!selectedCampaign || isLocked) return;
    saveCampaignMilestones(selectedCampaign.id, draftMilestones, publish);
    setConfirmingPublish(false);
    closeModal();
  };

  const totalProportion = draftMilestones.reduce(
    (sum, m) => sum + m.proportionPct,
    0,
  );
  const calculatedTotalCop = draftMilestones.reduce(
    (sum, m) => sum + m.amountCop,
    0,
  );
  const isProportionValid = totalProportion === 100;
  const hasPendingGuaranteeContracts = draftMilestones.some(
    (m) => m.advancePayment && !m.guaranteeContractSent,
  );
  const canPublish = isProportionValid && !hasPendingGuaranteeContracts;

  return (
    <div className="max-w-6xl w-full min-w-0 mx-auto px-gutter-md sm:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      <section className="flex flex-col gap-gutter-xs max-w-2xl">
        <span className="inline-flex items-center self-start rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-md py-1 font-label text-label-sm">
          Etapa 3 · Auditoría de proyectos y cronograma
        </span>
        <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-primary">
          Proyectos por auditar e hitos
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Selecciona cada iniciativa ambiental para establecer sus hitos,
          ajustar la proporción de desembolso y publicar la campaña verificada.
        </p>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="w-4 h-4 text-light-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            name="search-campaigns"
            autoComplete="off"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar proyecto, organización o municipio..."
            aria-label="Buscar proyecto, organización o municipio"
            className="w-full rounded-full border border-light-outline-variant bg-light-surface pl-10 pr-9 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary-container"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <span className="font-label text-label-sm text-light-on-surface-variant">
          {pendingCampaigns.length}{" "}
          {pendingCampaigns.length === 1
            ? "proyecto por auditar"
            : "proyectos por auditar"}
        </span>
      </section>

      <section
        aria-label="Lista de proyectos por auditar"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg"
      >
        {pendingCampaigns.length === 0 && (
          <div className="col-span-full rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-xl text-center font-body text-body-md text-light-on-surface-variant">
            No hay proyectos pendientes por auditar en este momento.
          </div>
        )}
        {pendingCampaigns.map((camp) => (
          <article
            key={camp.id}
            className="min-w-0 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md sm:p-gutter-lg flex flex-col justify-between gap-gutter-lg"
          >
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-sm text-light-secondary">
                  {camp.territory}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-label text-label-sm ${
                    camp.status === "publicada" || camp.status === "finalizada"
                      ? "bg-light-primary-container text-light-on-primary-container"
                      : "bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant"
                  }`}
                >
                  {(camp.status === "publicada" ||
                    camp.status === "finalizada") && (
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-light-primary"
                      aria-hidden="true"
                    />
                  )}
                  {camp.status === "finalizada"
                    ? "Realizado"
                    : camp.status === "publicada"
                      ? "Publicada"
                      : "Por auditar"}
                </span>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  {camp.organization}
                </span>
                <h2 className="font-headline text-title-lg text-light-primary">
                  {camp.title}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {camp.summary}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex flex-col">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Meta del proyecto
                  </span>
                  <span className="font-mono text-title-lg text-light-primary tabular-nums">
                    {formatCop(camp.totalGoalCop)}
                  </span>
                </div>
                <span className="rounded-full bg-light-surface-container border border-light-outline-variant px-3 py-1 font-mono text-label-sm text-light-on-surface-variant">
                  {camp.milestones.length}{" "}
                  {camp.milestones.length === 1 ? "hito" : "hitos"}
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => openMilestonesModal(camp, e.currentTarget)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>
                  {camp.status === "publicada" || camp.status === "finalizada"
                    ? "Ver hitos configurados"
                    : "Establecer hitos"}
                </span>
              </button>
            </div>
          </article>
        ))}
      </section>

      <FoundationMessageComposer recipients={approvedRecipients} embedded />

      {selectedCampaign && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-hitos-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/40 p-gutter-md overflow-hidden"
        >
          <div
            ref={dialogRef}
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto overscroll-contain scrollbar-minimal rounded-xl bg-light-surface border border-light-outline-variant shadow-[0_8px_24px_rgba(15,31,24,0.12)] p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg"
          >
            <div className="flex items-start justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-secondary">
                  {selectedCampaign.organization} · Meta base:{" "}
                  <span className="font-mono tabular-nums">
                    {formatCop(selectedCampaign.totalGoalCop)}
                  </span>
                </span>
                <h2
                  id="modal-hitos-title"
                  className="font-headline text-headline-md text-light-primary"
                >
                  {isLocked ? "Hitos aprobados (solo lectura)" : "Establecer hitos"} —{" "}
                  {selectedCampaign.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeModal}
                aria-label="Cerrar formulario de hitos"
                className="w-10 h-10 rounded-full border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {isLocked && (
              <div
                role="status"
                className="rounded-lg bg-light-primary-container text-light-on-primary-container px-gutter-md py-gutter-sm flex items-center gap-gutter-sm font-label text-label-md"
              >
                <Lock className="w-4 h-4 shrink-0 text-light-primary" aria-hidden="true" />
                <span>
                  Esta campaña ya fue publicada y sus hitos están aprobados; no se pueden modificar.
                </span>
              </div>
            )}

            <div className="flex flex-col gap-gutter-md">
              {draftMilestones.map((milestone, index) => (
                <div
                  key={milestone.id}
                  className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-md"
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-0.5 font-label text-label-sm">
                      Hito {index + 1}
                    </span>

                    {selectedCampaign.status === "por_verificar" &&
                      draftMilestones.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeMilestone(milestone.id)}
                          aria-label={`Eliminar hito ${index + 1}`}
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-label text-label-sm text-light-error hover:bg-light-error-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-error"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Quitar</span>
                        </button>
                      )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Nombre del hito
                      </span>
                      <input
                        type="text"
                        name={`milestone-title-${milestone.id}`}
                        autoComplete="off"
                        value={milestone.title}
                        disabled={isLocked}
                        onChange={(e) =>
                          updateDraftMilestone(milestone.id, {
                            title: e.target.value,
                          })
                        }
                        className="rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface disabled:bg-light-surface-container focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary-container"
                      />
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        Plazo límite
                      </span>
                      <input
                        type="date"
                        name={`milestone-deadline-${milestone.id}`}
                        autoComplete="off"
                        value={milestone.deadline}
                        disabled={isLocked}
                        onChange={(e) =>
                          updateDraftMilestone(milestone.id, {
                            deadline: e.target.value,
                          })
                        }
                        className="rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-mono-md text-light-on-surface disabled:bg-light-surface-container focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary-container"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-end">
                    <label className="md:col-span-6 flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Entregable esperado
                      </span>
                      <input
                        type="text"
                        name={`milestone-deliverable-${milestone.id}`}
                        autoComplete="off"
                        value={milestone.deliverable}
                        disabled={isLocked}
                        onChange={(e) =>
                          updateDraftMilestone(milestone.id, {
                            deliverable: e.target.value,
                          })
                        }
                        className="rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface disabled:bg-light-surface-container focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary-container"
                      />
                    </label>

                    <div className="md:col-span-3 flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Proporción (%)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => adjustProportion(milestone.id, -5)}
                          disabled={
                            isLocked ||
                            milestone.proportionPct <= 0
                          }
                          aria-label={`Disminuir proporción del hito ${index + 1}`}
                          className="w-10 h-10 shrink-0 rounded-full border border-light-outline-variant bg-light-surface flex items-center justify-center text-light-primary hover:bg-light-secondary-container disabled:opacity-40 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                        >
                          <Minus className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <input
                          type="number"
                          name={`milestone-proportion-${milestone.id}`}
                          autoComplete="off"
                          inputMode="numeric"
                          min={0}
                          max={100}
                          step={1}
                          value={milestone.proportionPct}
                          disabled={isLocked}
                          onChange={(e) =>
                            updateDraftMilestone(milestone.id, {
                              proportionPct: Number(e.target.value) || 0,
                            })
                          }
                          aria-label={`Porcentaje del hito ${index + 1}`}
                          className="w-full min-w-0 text-center rounded-sm border border-light-outline-variant bg-light-surface px-2 py-2 font-mono text-mono-md text-light-primary tabular-nums disabled:bg-light-surface-container focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary-container"
                        />
                        <button
                          type="button"
                          onClick={() => adjustProportion(milestone.id, 5)}
                          disabled={
                            isLocked ||
                            milestone.proportionPct >= 100
                          }
                          aria-label={`Aumentar proporción del hito ${index + 1}`}
                          className="w-10 h-10 shrink-0 rounded-full border border-light-outline-variant bg-light-surface flex items-center justify-center text-light-primary hover:bg-light-secondary-container disabled:opacity-40 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="md:col-span-3 rounded-sm bg-light-surface-container border border-light-outline-variant px-3 py-2 flex flex-col items-end">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Monto calculado
                      </span>
                      <span className="font-mono text-mono-md text-light-primary tabular-nums">
                        {formatCop(milestone.amountCop)}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-sm flex flex-col gap-gutter-sm">
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={Boolean(milestone.advancePayment)}
                        disabled={isLocked}
                        onChange={(e) =>
                          updateDraftMilestone(milestone.id, {
                            advancePayment: e.target.checked,
                            ...(e.target.checked
                              ? {}
                              : {
                                  guaranteeContractSent: false,
                                  guaranteeContractSentAt: undefined,
                                }),
                          })
                        }
                        className="h-4 w-4 rounded border-light-outline text-light-primary focus:ring-light-primary disabled:opacity-50"
                      />
                      <span className="font-label text-label-md text-light-on-surface">
                        Pago por adelantado (antes de ejecutar el proyecto)
                      </span>
                    </label>

                    {milestone.advancePayment && (
                      <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant">
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          {milestone.guaranteeContractSent
                            ? `Contrato de garantías enviado${
                                milestone.guaranteeContractSentAt
                                  ? ` (${milestone.guaranteeContractSentAt})`
                                  : ""
                              }.`
                            : "Requiere respaldo formal antes de liberar el desembolso anticipado."}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            handleSendGuaranteeContract(milestone.id)
                          }
                          disabled={
                            isLocked || Boolean(milestone.guaranteeContractSent)
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full px-gutter-md py-1.5 font-label text-label-sm transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                            milestone.guaranteeContractSent
                              ? "bg-light-primary-container text-light-on-primary-container cursor-default"
                              : "bg-light-primary text-light-on-primary hover:bg-light-secondary disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                          }`}
                        >
                          {milestone.guaranteeContractSent ? (
                            <>
                              <CheckCircle2
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Contrato de garantías enviado</span>
                            </>
                          ) : (
                            <>
                              <FileSignature
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Enviar contrato de garantías</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {!isLocked && (
                <div>
                  <button
                    type="button"
                    onClick={addMilestone}
                    className="inline-flex items-center gap-2 rounded-full border border-light-outline text-light-primary px-gutter-lg py-2 font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary-container cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Agregar un hito más</span>
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-lg bg-light-surface-container border border-light-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-lg">
                <div className="flex flex-col">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Proporción acumulada
                  </span>
                  <span
                    className={`font-mono text-title-lg tabular-nums ${
                      isProportionValid
                        ? "text-light-secondary"
                        : "text-light-error"
                    }`}
                  >
                    {totalProportion}%
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Total calculado por proporción
                  </span>
                  <span className="font-mono text-title-lg text-light-primary tabular-nums">
                    {formatCop(calculatedTotalCop)}
                  </span>
                </div>

                {!isProportionValid && (
                  <span
                    role="alert"
                    aria-live="polite"
                    className="font-label text-label-sm text-light-error"
                  >
                    La suma de proporciones debe ser exactamente 100%.
                  </span>
                )}

                {hasPendingGuaranteeContracts && (
                  <span
                    role="alert"
                    aria-live="polite"
                    className="font-label text-label-sm text-light-error"
                  >
                    Envía el contrato de garantías de los hitos con pago por adelantado antes de publicar.
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-full border border-light-outline text-light-primary px-gutter-lg py-2.5 font-label text-label-lg hover:bg-light-surface cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                >
                  Cerrar
                </button>

                {!isLocked && !confirmingPublish && (
                  <>
                    <button
                      type="button"
                      onClick={() => saveDraft(false)}
                      className="rounded-full bg-light-secondary-container border border-light-primary-container text-light-primary px-gutter-lg py-2.5 font-label text-label-lg hover:bg-light-primary-container cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                    >
                      Guardar borrador
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingPublish(true)}
                      disabled={!canPublish}
                      className="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                    >
                      <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                      <span>Publicar campaña verificada</span>
                    </button>
                  </>
                )}

                {!isLocked && confirmingPublish && (
                  <div className="flex flex-wrap items-center gap-gutter-sm rounded-full bg-light-primary-container px-gutter-md py-1.5">
                    <span className="font-label text-label-sm text-light-on-primary-container">
                      ¿Confirmar publicación? Los hitos quedarán bloqueados.
                    </span>
                    <button
                      type="button"
                      onClick={() => saveDraft(true)}
                      className="rounded-full bg-light-primary text-light-on-primary px-3.5 py-1.5 font-label text-label-sm hover:bg-light-secondary cursor-pointer"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingPublish(false)}
                      className="rounded-full border border-light-outline bg-light-surface text-light-primary px-3 py-1.5 font-label text-label-sm hover:bg-light-surface-container cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
