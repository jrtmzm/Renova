"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  GitBranch,
  HeartHandshake,
  Leaf,
  Loader2,
  Plus,
  RefreshCw,
  Scale,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  FOUNDATION_VALUES,
  normalizeProposedMilestones,
  type AgentAnalysisResult,
  type ProposalFormDraft,
} from "@/lib/renovaAgent";
import { formatCop, validateCampaignMilestones } from "@/lib/privacy";
import type { ProposedMilestone } from "@/lib/types";

interface HistoryEntry {
  role: "user" | "assistant";
  content: string;
}

interface ProposalAgentPanelProps {
  currentDraft: {
    name: string;
    contactEmail: string;
    actionLine: string;
    estimatedGoalCop: number;
    initiativeSummary: string;
    proposedMilestones: ProposedMilestone[];
  };
  onApplyAnalysis: (payload: {
    formDraft: ProposalFormDraft;
    milestones: ProposedMilestone[];
  }) => void;
  onMilestonesChange: (milestones: ProposedMilestone[]) => void;
  onSyncMilestonesToSummary: (milestones: ProposedMilestone[]) => void;
}

const EXAMPLE_PROMPTS = [
  {
    label: "Huerta y educación ambiental",
    text: "Somos el Colectivo Raíces del Caribe en Puerto Colombia. Queremos crear una huerta escolar y talleres prácticos de reciclaje con 60 niños de un colegio público. Primero necesitamos comprar herramientas, compostera y semillas; luego dictar 4 talleres vivenciales con estudiantes y familias; y al final hacer una feria ambiental comunitaria. Estimamos $1.500.000 COP.",
  },
  {
    label: "Reciclaje inclusivo",
    text: "Somos la asociación Mujeres Recicladoras de Soledad. Buscamos instalar 3 puntos ecológicos en el barrio, capacitar a vecinos en separación en la fuente y adquirir una báscula digital y un triciclo de carga para fortalecer nuestra ruta de reciclaje. Calculamos $2.400.000 COP.",
  },
  {
    label: "Ejemplo fuera de enfoque",
    text: "Queremos $3.000.000 COP para organizar un campeonato de fútbol barrial el próximo mes, comprar uniformes para 8 equipos y dar premios en efectivo a los ganadores.",
  },
];

function parseCopInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

export function ProposalAgentPanel({
  currentDraft,
  onApplyAnalysis,
  onMilestonesChange,
  onSyncMilestonesToSummary,
}: ProposalAgentPanelProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [description, setDescription] = useState("");
  const [refinementText, setRefinementText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AgentAnalysisResult | null>(null);
  const [usedModel, setUsedModel] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [syncedFlash, setSyncedFlash] = useState(false);

  const runAnalysis = async (promptText: string, isRefinement: boolean) => {
    const trimmed = promptText.trim();
    if (trimmed.length < 12) {
      setError(
        "Cuéntanos un poco más sobre tu proyecto (mínimo 12 caracteres).",
      );
      return;
    }

    setLoading(true);
    setError(null);
    setErrorCode(null);

    try {
      const res = await fetch("/api/agent/analyze-proposal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: trimmed,
          ...(isRefinement && history.length > 0 ? { history } : {}),
          ...(isRefinement
            ? {
                currentDraft: {
                  name: currentDraft.name,
                  contactEmail: currentDraft.contactEmail,
                  actionLine: currentDraft.actionLine,
                  estimatedGoalCop: currentDraft.estimatedGoalCop,
                  initiativeSummary: currentDraft.initiativeSummary,
                  proposedMilestones: currentDraft.proposedMilestones,
                },
              }
            : {}),
        }),
      });

      const json = (await res.json()) as {
        error?: string;
        code?: string;
        model?: string;
        analysis?: AgentAnalysisResult;
      };

      if (!res.ok || !json.analysis) {
        setErrorCode(json.code || (res.status >= 500 ? "AGENT_UNAVAILABLE" : null));
        throw new Error(
          json.error ||
            "El agente no está funcionando en estos momentos. Por favor intenta de nuevo en unos minutos o diligencia el formulario manualmente.",
        );
      }

      const nextAnalysis = json.analysis;
      setAnalysis(nextAnalysis);
      setUsedModel(json.model || null);

      const nextHistory: HistoryEntry[] = isRefinement
        ? [
            ...history.slice(-6),
            { role: "user", content: trimmed },
            { role: "assistant", content: nextAnalysis.feedback },
          ]
        : [
            { role: "user", content: trimmed },
            { role: "assistant", content: nextAnalysis.feedback },
          ];
      setHistory(nextHistory);

      if (nextAnalysis.isValid && nextAnalysis.formDraft) {
        onApplyAnalysis({
          formDraft: nextAnalysis.formDraft,
          milestones: nextAnalysis.proposedMilestones,
        });
      }

      if (isRefinement) {
        setRefinementText("");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al consultar el asistente.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAnalysis(description, false);
  };

  const handleRefinementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAnalysis(refinementText, true);
  };

  const handleMilestoneFieldChange = (
    index: number,
    field: keyof ProposedMilestone,
    value: string | number,
  ) => {
    const updated = currentDraft.proposedMilestones.map((m, idx) => {
      if (idx !== index) return m;
      return {
        ...m,
        [field]: value,
      };
    });
    onMilestonesChange(updated);
  };

  const handleAddMilestone = () => {
    const nextOrder = currentDraft.proposedMilestones.length + 1;
    const prevTitle =
      currentDraft.proposedMilestones[nextOrder - 2]?.title ||
      `Hito ${nextOrder - 1}`;
    const updated: ProposedMilestone[] = [
      ...currentDraft.proposedMilestones,
      {
        order: nextOrder,
        title: `Hito ${nextOrder} · Nueva fase`,
        description:
          "Describe la actividad principal que ejecutará tu colectivo en esta fase.",
        deliverable:
          "Soporte verificable (factura, acta o registro fotográfico sin menores).",
        dependsOn:
          nextOrder === 1
            ? "Inicio del proyecto (sin dependencia previa)"
            : `Depende del Hito ${nextOrder - 1} (${prevTitle})`,
        estimatedAmountCop: 100000,
      },
    ];
    onMilestonesChange(updated);
  };

  const handleRemoveMilestone = (index: number) => {
    if (currentDraft.proposedMilestones.length <= 1) return;
    const updated = currentDraft.proposedMilestones
      .filter((_, idx) => idx !== index)
      .map((m, idx) => ({ ...m, order: idx + 1 }));
    onMilestonesChange(updated);
  };

  const handleRebalanceToGoal = () => {
    if (currentDraft.estimatedGoalCop <= 0) return;
    const normalized = normalizeProposedMilestones(
      currentDraft.proposedMilestones,
      currentDraft.estimatedGoalCop,
    );
    onMilestonesChange(normalized);
    onSyncMilestonesToSummary(normalized);
    setSyncedFlash(true);
    setTimeout(() => setSyncedFlash(false), 2200);
  };

  const handleSyncToSummary = () => {
    onSyncMilestonesToSummary(currentDraft.proposedMilestones);
    setSyncedFlash(true);
    setTimeout(() => setSyncedFlash(false), 2200);
  };

  const milestonesValidation = validateCampaignMilestones(
    currentDraft.estimatedGoalCop,
    currentDraft.proposedMilestones.map((m) => ({
      amountCop: m.estimatedAmountCop,
    })),
  );

  return (
    <div className="mb-gutter-xl flex flex-col gap-gutter-lg">
      {/* Main Agent Card */}
      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-start justify-between gap-gutter-md">
          <div className="flex items-start gap-gutter-md">
            <div className="w-11 h-11 rounded-full bg-light-secondary-container border border-light-primary-container flex items-center justify-center shrink-0">
              <Sparkles
                className="w-5 h-5 text-light-primary"
                aria-hidden="true"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <h3 className="font-headline text-title-lg text-light-primary">
                  Asistente de postulación RENOVA
                </h3>
                <span className="rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-md py-0.5 font-label text-label-sm">
                  {usedModel ? `Gemini · ${usedModel}` : "Impulsado por Gemini"}
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Cuéntanos con tus palabras qué proyecto quiere realizar tu
                micro-fundación. Verificaremos si encaja con el enfoque
                ambiental y educativo de Reciclando Sonrisas, prellenaremos el
                formulario y te propondremos un boceto editable de hitos.
              </p>
            </div>
          </div>
        </div>

        {/* Quick Example Chips */}
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Prueba con un ejemplo:
          </span>
          {EXAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => {
                setDescription(sample.text);
                setError(null);
              }}
              className="rounded-full bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary hover:bg-light-secondary-container px-gutter-md py-gutter-xs font-label text-label-sm text-light-on-surface transition-colors duration-150 cursor-pointer"
            >
              {sample.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleAnalyzeSubmit}
          className="flex flex-col gap-gutter-md"
        >
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Describe tu iniciativa, comunidad, materiales o pasos que imaginas
            </span>
            <textarea
              ref={textareaRef}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej. Somos un colectivo juvenil en Puerto Colombia y queremos recuperar un parque con talleres de reciclaje para niños, comprar canecas de separación y hacer una jornada de limpieza..."
              className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface placeholder:text-light-on-surface-variant/60 px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Puedes escribir en lenguaje cotidiano; luego podrás ajustar cada
              campo e hito manualmente.
            </span>
            <button
              type="submit"
              disabled={loading || description.trim().length === 0}
              className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-xl py-gutter-sm font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2
                    className="w-4 h-4 animate-spin shrink-0"
                    aria-hidden="true"
                  />
                  <span>Analizando propuesta...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Analizar proyecto con asistente</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Error / Service Unavailable banner */}
        {error && (
          <div
            role="alert"
            className={`rounded-md p-gutter-md flex items-start gap-gutter-sm ${
              errorCode === "AGENT_UNAVAILABLE" ||
              errorCode === "INVALID_RESPONSE"
                ? "bg-light-surface-container border border-light-outline text-light-on-surface"
                : "bg-light-error-container text-light-on-error-container"
            }`}
          >
            <AlertCircle
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                errorCode === "AGENT_UNAVAILABLE" ||
                errorCode === "INVALID_RESPONSE"
                  ? "text-light-primary"
                  : ""
              }`}
              aria-hidden="true"
            />
            <div className="flex flex-col gap-gutter-xs">
              {(errorCode === "AGENT_UNAVAILABLE" ||
                errorCode === "INVALID_RESPONSE") && (
                <p className="font-headline text-label-lg text-light-primary">
                  El agente no está funcionando en estos momentos
                </p>
              )}
              <p
                className={
                  errorCode === "AGENT_UNAVAILABLE" ||
                  errorCode === "INVALID_RESPONSE"
                    ? "font-body text-body-md text-light-on-surface-variant"
                    : "font-label text-label-lg"
                }
              >
                {error}
              </p>
              {errorCode === "MISSING_API_KEY" && (
                <p className="font-mono text-label-sm opacity-90">
                  Agrega GEMINI_API_KEY=&quot;tu-clave&quot; en .env.local y
                  reinicia el servidor de desarrollo.
                </p>
              )}
              {(errorCode === "AGENT_UNAVAILABLE" ||
                errorCode === "INVALID_RESPONSE") && (
                <p className="font-label text-label-sm text-light-secondary">
                  Mientras se restablece el servicio, puedes llenar y enviar el
                  formulario de postulación justo debajo sin ningún problema.
                </p>
              )}
            </div>
          </div>
        )}

        {/* CASE A: Friendly Rejection + Reciclando Sonrisas Values */}
        {analysis && !analysis.isValid && (
          <div
            role="status"
            className="rounded-lg bg-light-surface-container border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-lg"
          >
            <div className="flex items-start gap-gutter-md">
              <div className="w-10 h-10 rounded-full bg-light-surface border border-light-outline-variant flex items-center justify-center shrink-0">
                <HeartHandshake
                  className="w-5 h-5 text-light-primary"
                  aria-hidden="true"
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-secondary uppercase tracking-wide">
                  Retroalimentación de alineación
                </span>
                <h4 className="font-headline text-title-lg text-light-primary">
                  Esta propuesta aún no encaja con los lineamientos de
                  Reciclando Sonrisas
                </h4>
                <p className="font-body text-body-md text-light-on-surface leading-relaxed">
                  {analysis.feedback}
                </p>
              </div>
            </div>

            {analysis.foundationValuesExplanation && (
              <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm">
                  <Leaf
                    className="w-4 h-4 text-light-secondary shrink-0"
                    aria-hidden="true"
                  />
                  <h5 className="font-label text-label-lg text-light-primary">
                    Valores y propósito de Fundación Reciclando Sonrisas
                  </h5>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {analysis.foundationValuesExplanation}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-sm pt-gutter-xs">
                  {FOUNDATION_VALUES.map((val) => (
                    <div
                      key={val.title}
                      className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-sm flex flex-col gap-gutter-xs"
                    >
                      <span className="font-label text-label-sm text-light-primary">
                        {val.title}
                      </span>
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        {val.description}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {analysis.suggestionsToAlign.length > 0 && (
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-light-primary">
                  Ideas para enfocar una futura iniciativa afín:
                </span>
                <ul className="list-disc pl-5 flex flex-col gap-gutter-xs font-body text-body-md text-light-on-surface-variant">
                  {analysis.suggestionsToAlign.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                ¿Tienes otra idea con enfoque ambiental o de educación
                ambiental?
              </span>
              <button
                type="button"
                onClick={() => {
                  textareaRef.current?.focus();
                }}
                className="inline-flex items-center gap-gutter-xs rounded-full border border-light-primary text-light-primary px-gutter-lg py-gutter-xs font-label text-label-lg hover:bg-light-secondary-container transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Reescribir propuesta</span>
              </button>
            </div>
          </div>
        )}

        {/* CASE B: Valid Proposal -> Alignment Banner + Editable Preliminary Milestones */}
        {analysis && analysis.isValid && (
          <div className="flex flex-col gap-gutter-lg">
            <div
              role="status"
              className="rounded-lg bg-light-surface-container-high border border-light-primary-container p-gutter-lg flex items-start gap-gutter-md"
            >
              <CheckCircle2
                className="w-6 h-6 text-light-primary shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="flex flex-col gap-gutter-xs">
                <h4 className="font-headline text-title-lg text-light-primary">
                  ¡Tu proyecto se alinea con Fundación Reciclando Sonrisas!
                </h4>
                <p className="font-body text-body-md text-light-on-surface">
                  {analysis.alignmentSummary}
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {analysis.feedback}
                </p>
                {analysis.missingFieldsNote && (
                  <p className="mt-gutter-xs rounded bg-light-surface/80 border border-light-primary-container px-gutter-md py-gutter-xs font-label text-label-sm text-light-primary">
                    Por revisar antes de enviar: {analysis.missingFieldsNote}
                  </p>
                )}
              </div>
            </div>

            {/* Editable Preliminary Milestones Sketch */}
            <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-start justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center gap-gutter-sm">
                    <GitBranch
                      className="w-5 h-5 text-light-primary shrink-0"
                      aria-hidden="true"
                    />
                    <h4 className="font-headline text-title-lg text-light-primary">
                      Boceto preliminar de hitos (editable)
                    </h4>
                  </div>
                  <p className="font-body text-label-lg text-light-on-surface-variant">
                    Agrupamos los procesos y dependencias de tu proyecto en
                    hitos verificables. Modifica títulos, entregables,
                    dependencias o montos si algo no es correcto.
                  </p>
                </div>

                {/* Sum vs Goal Pill */}
                <div className="flex flex-col items-end gap-gutter-xs">
                  <span
                    className={`rounded-full px-gutter-md py-gutter-xs font-mono text-label-sm tabular-nums ${
                      milestonesValidation.valid
                        ? "bg-light-primary-container text-light-on-primary-container"
                        : "bg-light-surface-container border border-light-outline text-light-on-surface"
                    }`}
                  >
                    Hitos: {formatCop(milestonesValidation.sum)} / Meta:{" "}
                    {formatCop(currentDraft.estimatedGoalCop)}
                  </span>
                  {!milestonesValidation.valid &&
                    currentDraft.estimatedGoalCop > 0 && (
                      <button
                        type="button"
                        onClick={handleRebalanceToGoal}
                        className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-secondary hover:underline cursor-pointer"
                      >
                        <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ajustar montos a la meta</span>
                      </button>
                    )}
                </div>
              </div>

              <div className="flex flex-col gap-gutter-md">
                {currentDraft.proposedMilestones.map((milestone, idx) => (
                  <div
                    key={`${milestone.order}-${idx}`}
                    className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-md"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                      <span className="inline-flex items-center gap-gutter-xs rounded-full bg-light-secondary-container text-light-primary px-gutter-md py-gutter-xs font-mono text-label-sm">
                        Hito {idx + 1}
                      </span>
                      {currentDraft.proposedMilestones.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMilestone(idx)}
                          aria-label={`Eliminar Hito ${idx + 1}`}
                          className="inline-flex items-center gap-1 rounded-full px-gutter-sm py-gutter-xs font-label text-label-sm text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Quitar</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                      <label className="md:col-span-2 flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Nombre del hito
                        </span>
                        <input
                          type="text"
                          value={milestone.title}
                          onChange={(e) =>
                            handleMilestoneFieldChange(
                              idx,
                              "title",
                              e.target.value,
                            )
                          }
                          className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface px-gutter-sm py-gutter-xs text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                        />
                      </label>

                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Monto estimado (COP)
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formatCop(milestone.estimatedAmountCop)}
                          onChange={(e) =>
                            handleMilestoneFieldChange(
                              idx,
                              "estimatedAmountCop",
                              parseCopInput(e.target.value),
                            )
                          }
                          className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface px-gutter-sm py-gutter-xs text-body-md font-mono tabular-nums focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Qué se ejecuta en esta fase
                        </span>
                        <textarea
                          rows={2}
                          value={milestone.description}
                          onChange={(e) =>
                            handleMilestoneFieldChange(
                              idx,
                              "description",
                              e.target.value,
                            )
                          }
                          className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface px-gutter-sm py-gutter-xs text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                        />
                      </label>

                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Entregable verificable (evidencia)
                        </span>
                        <textarea
                          rows={2}
                          value={milestone.deliverable}
                          onChange={(e) =>
                            handleMilestoneFieldChange(
                              idx,
                              "deliverable",
                              e.target.value,
                            )
                          }
                          className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface px-gutter-sm py-gutter-xs text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                        />
                      </label>
                    </div>

                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Dependencia con procesos previos
                      </span>
                      <input
                        type="text"
                        value={milestone.dependsOn}
                        onChange={(e) =>
                          handleMilestoneFieldChange(
                            idx,
                            "dependsOn",
                            e.target.value,
                          )
                        }
                        className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface px-gutter-sm py-gutter-xs text-label-lg focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                      />
                    </label>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs">
                <button
                  type="button"
                  onClick={handleAddMilestone}
                  disabled={currentDraft.proposedMilestones.length >= 6}
                  className="inline-flex items-center gap-gutter-xs rounded-full border border-light-outline text-light-primary px-gutter-md py-gutter-xs font-label text-label-lg hover:bg-light-secondary-container transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Agregar hito</span>
                </button>

                <button
                  type="button"
                  onClick={handleSyncToSummary}
                  className="inline-flex items-center gap-gutter-xs rounded-full bg-light-secondary text-light-on-secondary px-gutter-lg py-gutter-xs font-label text-label-lg hover:bg-light-primary transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {syncedFlash
                      ? "Hitos aplicados al formulario"
                      : "Aplicar cambios al resumen del formulario"}
                  </span>
                </button>
              </div>

              {/* Conversational adjustment with the agent */}
              <form
                onSubmit={handleRefinementSubmit}
                className="mt-gutter-xs pt-gutter-md border-t border-light-outline-variant flex flex-col sm:flex-row gap-gutter-sm"
              >
                <input
                  type="text"
                  value={refinementText}
                  onChange={(e) => setRefinementText(e.target.value)}
                  placeholder="¿Quieres que el asistente ajuste algo? Ej. Sube la meta a $2.000.000 o divide el Hito 2..."
                  className="flex-1 rounded-full bg-light-surface border border-light-outline text-light-on-surface placeholder:text-light-on-surface-variant/60 px-gutter-md py-gutter-xs text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                />
                <button
                  type="submit"
                  disabled={loading || refinementText.trim().length === 0}
                  className="inline-flex items-center justify-center gap-gutter-xs rounded-full border border-light-primary text-light-primary px-gutter-lg py-gutter-xs font-label text-label-lg hover:bg-light-secondary-container transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                >
                  {loading ? (
                    <Loader2
                      className="w-4 h-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>Pedir ajuste al asistente</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
