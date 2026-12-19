"use client";

import { useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Minus,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import {
  INITIAL_CAMPAIGNS,
  type CampaignMilestone,
  type CampaignProposal,
  formatCop,
} from "@/data/fundacionMock";

function calcAmountFromProportion(goalCop: number, pct: number): number {
  return Math.round((goalCop * pct) / 100);
}

export default function CampanasPage() {
  const [campaigns, setCampaigns] =
    useState<CampaignProposal[]>(INITIAL_CAMPAIGNS);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(
    null,
  );
  const [draftMilestones, setDraftMilestones] = useState<CampaignMilestone[]>(
    [],
  );

  const selectedCampaign =
    campaigns.find((c) => c.id === selectedCampaignId) ?? null;

  useEffect(() => {
    if (!selectedCampaignId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedCampaignId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedCampaignId]);

  const openMilestonesModal = (camp: CampaignProposal) => {
    setSelectedCampaignId(camp.id);
    setDraftMilestones(camp.milestones.map((m) => ({ ...m })));
  };

  const closeModal = () => {
    setSelectedCampaignId(null);
  };

  const updateDraftMilestone = (
    milestoneId: string,
    patch: Partial<CampaignMilestone>,
  ) => {
    if (!selectedCampaign) return;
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
    const current = draftMilestones.find((m) => m.id === milestoneId);
    if (!current) return;
    updateDraftMilestone(milestoneId, {
      proportionPct: current.proportionPct + delta,
    });
  };

  const addMilestone = () => {
    if (!selectedCampaign) return;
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
    setDraftMilestones((prev) =>
      prev.length > 1 ? prev.filter((m) => m.id !== milestoneId) : prev,
    );
  };

  const saveDraft = (publish: boolean) => {
    if (!selectedCampaign) return;
    setCampaigns((prev) =>
      prev.map((camp) =>
        camp.id === selectedCampaign.id
          ? {
              ...camp,
              milestones: draftMilestones,
              status: publish ? "publicada" : camp.status,
            }
          : camp,
      ),
    );
    setSelectedCampaignId(null);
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

  return (
    <div className="max-w-6xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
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

      <section
        aria-label="Lista de proyectos por auditar"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg"
      >
        {campaigns.map((camp) => (
          <article
            key={camp.id}
            className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-lg"
          >
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-sm text-light-secondary">
                  {camp.territory}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-label text-label-sm ${
                    camp.status === "publicada"
                      ? "bg-light-primary-container text-light-on-primary-container"
                      : "bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant"
                  }`}
                >
                  {camp.status === "publicada" && (
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-light-primary"
                      aria-hidden="true"
                    />
                  )}
                  {camp.status === "publicada"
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
                onClick={() => openMilestonesModal(camp)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>
                  {camp.status === "publicada"
                    ? "Ver hitos configurados"
                    : "Establecer hitos"}
                </span>
              </button>
            </div>
          </article>
        ))}
      </section>

      {selectedCampaign && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-hitos-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/40 p-gutter-md overflow-y-auto"
        >
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface border border-light-outline-variant shadow-[0_8px_24px_rgba(15,31,24,0.12)] p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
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
                  Establecer hitos — {selectedCampaign.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeModal}
                aria-label="Cerrar formulario de hitos"
                className="w-10 h-10 rounded-full border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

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

                    {selectedCampaign.status !== "publicada" &&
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
                        value={milestone.title}
                        disabled={selectedCampaign.status === "publicada"}
                        onChange={(e) =>
                          updateDraftMilestone(milestone.id, {
                            title: e.target.value,
                          })
                        }
                        className="rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface disabled:bg-light-surface-container focus:border-light-primary focus:outline-none"
                      />
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        Plazo límite
                      </span>
                      <input
                        type="date"
                        value={milestone.deadline}
                        disabled={selectedCampaign.status === "publicada"}
                        onChange={(e) =>
                          updateDraftMilestone(milestone.id, {
                            deadline: e.target.value,
                          })
                        }
                        className="rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-mono-md text-light-on-surface disabled:bg-light-surface-container focus:border-light-primary focus:outline-none"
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
                        value={milestone.deliverable}
                        disabled={selectedCampaign.status === "publicada"}
                        onChange={(e) =>
                          updateDraftMilestone(milestone.id, {
                            deliverable: e.target.value,
                          })
                        }
                        className="rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface disabled:bg-light-surface-container focus:border-light-primary focus:outline-none"
                      />
                    </label>

                    <div className="md:col-span-3 flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Proporción (%)
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => adjustProportion(milestone.id, -5)}
                          disabled={
                            selectedCampaign.status === "publicada" ||
                            milestone.proportionPct <= 0
                          }
                          aria-label={`Disminuir proporción del hito ${index + 1}`}
                          className="w-10 h-10 rounded-full border border-light-outline-variant bg-light-surface flex items-center justify-center text-light-primary hover:bg-light-secondary-container disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                        >
                          <Minus className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step={1}
                          value={milestone.proportionPct}
                          disabled={selectedCampaign.status === "publicada"}
                          onChange={(e) =>
                            updateDraftMilestone(milestone.id, {
                              proportionPct: Number(e.target.value) || 0,
                            })
                          }
                          aria-label={`Porcentaje del hito ${index + 1}`}
                          className="w-full text-center rounded-sm border border-light-outline-variant bg-light-surface px-2 py-2 font-mono text-mono-md text-light-primary tabular-nums disabled:bg-light-surface-container focus:border-light-primary focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => adjustProportion(milestone.id, 5)}
                          disabled={
                            selectedCampaign.status === "publicada" ||
                            milestone.proportionPct >= 100
                          }
                          aria-label={`Aumentar proporción del hito ${index + 1}`}
                          className="w-10 h-10 rounded-full border border-light-outline-variant bg-light-surface flex items-center justify-center text-light-primary hover:bg-light-secondary-container disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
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
                </div>
              ))}

              {selectedCampaign.status !== "publicada" && (
                <div>
                  <button
                    type="button"
                    onClick={addMilestone}
                    className="inline-flex items-center gap-2 rounded-full border border-light-outline text-light-primary px-gutter-lg py-2 font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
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
                  <span className="font-label text-label-sm text-light-error">
                    La suma de proporciones debe ser exactamente 100%.
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-full border border-light-outline text-light-primary px-gutter-lg py-2.5 font-label text-label-lg hover:bg-light-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                >
                  Cerrar
                </button>

                {selectedCampaign.status !== "publicada" && (
                  <>
                    <button
                      type="button"
                      onClick={() => saveDraft(false)}
                      className="rounded-full bg-light-secondary-container border border-light-primary-container text-light-primary px-gutter-lg py-2.5 font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                    >
                      Guardar borrador
                    </button>
                    <button
                      type="button"
                      onClick={() => saveDraft(true)}
                      disabled={!isProportionValid}
                      className="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                    >
                      <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                      <span>Publicar campaña verificada</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
