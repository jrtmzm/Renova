"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FileText,
  Lock,
  Save,
  Send,
  ShieldCheck,
  UploadCloud,
  Wallet,
  X,
} from "lucide-react";
import { formatCop, isStellarSecretKey } from "@/lib/privacy";
import {
  MICRO_ORGANIZATION_PROFILE,
  type EvidenceFileItem,
  type MicroProject,
  type MicroProjectMilestone,
} from "@/data/microFundacionMock";
import {
  shortenStellarKey,
  STELLAR_PUBLIC_KEY_REGEX,
} from "@/lib/trustlessWork";
import { useStellarWallet } from "@/components/stellar/StellarWalletProvider";
import { TrustlessWorkEscrowPanel } from "@/components/stellar/TrustlessWorkEscrowPanel";

interface MyProjectsTabProps {
  projects: MicroProject[];
  onSubmitEvidence: (
    projectId: string,
    milestoneId: string,
    files: EvidenceFileItem[],
    note: string,
  ) => void;
  onUpdateProjectWallet?: (projectId: string, walletAddress: string) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function inferCategory(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".png")) {
    return "Fotografía de campo";
  }
  if (lower.includes("asistencia") || lower.includes("acta")) {
    return "Acta comunitaria";
  }
  return "Soporte contable";
}

export function MyProjectsTab({
  projects,
  onSubmitEvidence,
  onUpdateProjectWallet,
}: MyProjectsTabProps) {
  const {
    address: connectedWallet,
    connectWallet,
    connecting,
    hasUsdcTrustline,
    accountExists,
    busyAction,
    fundXlmFriendbot,
    enableUsdcTrustline,
  } = useStellarWallet();
  const [selectedProjectId, setSelectedProjectId] = useState(
    projects[0]?.id ?? "",
  );
  const project =
    projects.find((p) => p.id === selectedProjectId) ?? projects[0];
  const [walletDraft, setWalletDraft] = useState(
    project?.receivingWalletAddress ?? "",
  );
  const [walletFeedback, setWalletFeedback] = useState<{
    kind: "ok" | "err";
    text: string;
  } | null>(null);
  const [savingWallet, setSavingWallet] = useState(false);

  const defaultMilestoneId =
    project?.milestones.find((m) => m.status === "pendiente_evidencia")?.id ??
    project?.milestones[0]?.id ??
    "";

  const [selectedMilestoneId, setSelectedMilestoneId] =
    useState(defaultMilestoneId);
  const selectedMilestone: MicroProjectMilestone | undefined =
    project?.milestones.find((m) => m.id === selectedMilestoneId) ??
    project?.milestones[0];

  const [draftFilesByMilestone, setDraftFilesByMilestone] = useState<
    Record<string, EvidenceFileItem[]>
  >(() => {
    const map: Record<string, EvidenceFileItem[]> = {};
    for (const p of projects) {
      for (const m of p.milestones) {
        if (m.submittedFiles) {
          map[m.id] = m.submittedFiles;
        }
      }
    }
    return map;
  });

  const [draftNotesByMilestone, setDraftNotesByMilestone] = useState<
    Record<string, string>
  >(() => {
    const map: Record<string, string> = {};
    for (const p of projects) {
      for (const m of p.milestones) {
        if (m.submittedNote) {
          map[m.id] = m.submittedNote;
        }
      }
    }
    return map;
  });

  const [formError, setFormError] = useState<string | null>(null);
  const [justSubmittedId, setJustSubmittedId] = useState<string | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!project || !selectedMilestone) {
    return null;
  }

  const currentFiles =
    draftFilesByMilestone[selectedMilestone.id] ??
    selectedMilestone.submittedFiles ??
    [];
  const currentNote =
    draftNotesByMilestone[selectedMilestone.id] ??
    selectedMilestone.submittedNote ??
    "";

  const escrowRemainingCop = Math.max(0, project.raisedCop - project.releasedCop);
  const releasePct =
    project.goalCop > 0
      ? Math.round((project.releasedCop / project.goalCop) * 100)
      : 0;

  const handleProjectSwitch = (nextProject: MicroProject) => {
    setSelectedProjectId(nextProject.id);
    setWalletDraft(nextProject.receivingWalletAddress ?? "");
    setWalletFeedback(null);
    const nextMs =
      nextProject.milestones.find((m) => m.status === "pendiente_evidencia") ??
      nextProject.milestones[0];
    if (nextMs) {
      setSelectedMilestoneId(nextMs.id);
    }
    setFormError(null);
    setJustSubmittedId(null);
  };

  const handleSaveProjectWallet = async () => {
    const trimmed = walletDraft.trim();
    setWalletFeedback(null);
    if (isStellarSecretKey(trimmed)) {
      setWalletFeedback({
        kind: "err",
        text: "¡Seguridad crítica! Pegaste una llave secreta (S...). Usa únicamente tu dirección pública Stellar (G...).",
      });
      return;
    }
    if (!STELLAR_PUBLIC_KEY_REGEX.test(trimmed)) {
      setWalletFeedback({
        kind: "err",
        text: "Ingresa una dirección pública Stellar válida (56 caracteres iniciando por G).",
      });
      return;
    }
    setSavingWallet(true);
    try {
      const res = await fetch("/api/organizations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orgCode: MICRO_ORGANIZATION_PROFILE.sealCode,
          stellarPublicKey: trimmed,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "No se pudo guardar la cuenta receptora.");
      }
      onUpdateProjectWallet?.(project.id, trimmed);
      setWalletFeedback({
        kind: "ok",
        text: `Cuenta receptora ${shortenStellarKey(trimmed, 6, 5)} guardada y sincronizada con Fundación Reciclando Sonrisas.`,
      });
    } catch (err) {
      setWalletFeedback({
        kind: "err",
        text:
          err instanceof Error
            ? err.message
            : "Error al guardar la cuenta receptora.",
      });
    } finally {
      setSavingWallet(false);
    }
  };

  const addEvidenceFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const added: EvidenceFileItem[] = Array.from(fileList).map((file, idx) => ({
      id: `upload-${Date.now()}-${idx}`,
      name: file.name,
      sizeLabel: formatFileSize(file.size),
      category: inferCategory(file.name),
    }));

    setDraftFilesByMilestone((prev) => ({
      ...prev,
      [selectedMilestone.id]: [...(prev[selectedMilestone.id] ?? currentFiles), ...added],
    }));
    setFormError(null);
  };

  const handleSelectFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    addEvidenceFiles(e.target.files);
    e.target.value = "";
  };

  const handleRemoveFile = (fileId: string) => {
    setDraftFilesByMilestone((prev) => ({
      ...prev,
      [selectedMilestone.id]: (prev[selectedMilestone.id] ?? currentFiles).filter(
        (f) => f.id !== fileId,
      ),
    }));
  };

  const handleSendEvidences = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentFiles.length === 0) {
      setFormError(
        "Adjunta al menos un archivo (foto de campo, factura o acta) para enviar la evidencia.",
      );
      return;
    }
    if (currentNote.trim().length < 10) {
      setFormError(
        "Agrega una breve descripción de los avances logrados en este hito (mínimo 10 caracteres).",
      );
      return;
    }

    onSubmitEvidence(
      project.id,
      selectedMilestone.id,
      currentFiles,
      currentNote.trim(),
    );
    setFormError(null);
    setJustSubmittedId(selectedMilestone.id);
  };

  return (
    <div className="max-w-6xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Selector de proyectos si existen varios */}
      {projects.length > 1 && (
        <div
          role="group"
          aria-label="Seleccionar proyecto"
          className="flex flex-wrap items-center gap-gutter-sm"
        >
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Tus proyectos ({projects.length}):
          </span>
          {projects.map((p) => {
            const active = p.id === project.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleProjectSwitch(p)}
                className={`rounded-full px-gutter-md py-1.5 font-label text-label-sm transition-colors cursor-pointer ${
                  active
                    ? "bg-light-primary text-light-on-primary"
                    : "bg-light-surface-container border border-light-outline-variant text-light-on-surface hover:bg-light-secondary-container"
                }`}
              >
                {p.code} · {p.title}
              </button>
            );
          })}
        </div>
      )}

      {/* Encabezado del proyecto activo */}
      <section className="rounded-lg bg-light-surface-container border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-label text-label-sm">
              <span className="w-2 h-2 rounded-full bg-light-secondary" />
              <span>{project.statusLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-light-surface border border-light-outline-variant text-light-on-surface px-3 py-1 font-label text-label-sm">
              <ShieldCheck
                className="w-3.5 h-3.5 text-light-primary"
                aria-hidden="true"
              />
              <span>{project.escrowLabel}</span>
            </span>
          </div>

          <span className="rounded-md bg-light-surface border border-light-outline-variant px-3 py-1 font-mono text-label-sm text-light-on-surface">
            {project.code}
          </span>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-primary">
            {project.title}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            {project.subtitle}
          </p>
        </div>

        {/* 4 tarjetas de métricas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Meta financiada
            </span>
            <span className="font-mono text-title-lg text-light-on-surface tabular-nums">
              {formatCop(project.goalCop)} COP
            </span>
            <span className="font-label text-label-sm text-light-secondary">
              {project.goalCop > 0
                ? `${Math.round((project.raisedCop / project.goalCop) * 100)}% recaudado`
                : "0% recaudado"}
            </span>
          </div>

          <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Fondos liberados
            </span>
            <span className="font-mono text-title-lg text-light-primary tabular-nums">
              {formatCop(project.releasedCop)} COP
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant">
              {
                project.milestones.filter((m) => m.status === "aprobado")
                  .length
              }{" "}
              hito(s) pagados
            </span>
          </div>

          <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Fondos en custodia
            </span>
            <span className="font-mono text-title-lg text-light-on-surface tabular-nums">
              {formatCop(escrowRemainingCop)} COP
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant">
              {
                project.milestones.filter((m) => m.status !== "aprobado")
                  .length
              }{" "}
              hitos restantes
            </span>
          </div>

          <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Próximo entregable
            </span>
            <span className="font-mono text-title-lg text-light-on-surface">
              {project.nextDeliverableLabel}
            </span>
            <span className="font-label text-label-sm text-light-secondary">
              {project.nextDeliverableSubtext}
            </span>
          </div>
        </div>

        {/* Barra de progreso de liberación */}
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Progreso de liberación de fondos
            </span>
            <span className="font-mono text-label-sm text-light-primary tabular-nums">
              {releasePct}% ({formatCop(project.releasedCop)} /{" "}
              {formatCop(project.goalCop)} COP)
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-light-surface-container-high overflow-hidden">
            <div
              className="h-full rounded-full bg-mint-emerald transition-[width] duration-300 ease-out motion-reduce:transition-none"
              style={{ width: `${releasePct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Espacio de trabajo principal: 7 cols Hitos + 5 cols Subir evidencias */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Columna izquierda: Hitos del proyecto */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-light-primary">
              Hitos del proyecto
            </h2>
            <span className="font-mono text-label-sm text-light-on-surface-variant">
              {project.milestones.length} hitos definidos
            </span>
          </div>

          <div className="flex flex-col gap-gutter-md">
            {project.milestones.map((milestone) => {
              const isSelected = milestone.id === selectedMilestone.id;

              return (
                <button
                  key={milestone.id}
                  type="button"
                  onClick={() => {
                    setSelectedMilestoneId(milestone.id);
                    setFormError(null);
                  }}
                  className={`w-full text-left rounded-lg p-gutter-lg flex flex-col gap-gutter-md transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-light-surface-container-high border-2 border-light-primary"
                      : milestone.status === "bloqueado"
                        ? "bg-light-surface-container-low border border-light-outline-variant opacity-80 hover:opacity-100"
                        : "bg-light-surface border border-light-outline-variant hover:border-light-primary"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-label text-label-sm ${
                        milestone.status === "aprobado"
                          ? "bg-light-primary-container text-light-on-primary-container"
                          : milestone.status === "en_revision"
                            ? "bg-light-secondary text-light-on-secondary"
                            : milestone.status === "pendiente_evidencia"
                              ? "bg-light-surface-container border border-light-outline-variant text-light-on-surface"
                              : "bg-light-surface border border-light-outline-variant text-light-on-surface-variant"
                      }`}
                    >
                      {milestone.status === "aprobado" && (
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-light-primary"
                          aria-hidden="true"
                        />
                      )}
                      {milestone.status === "pendiente_evidencia" && (
                        <Clock
                          className="w-3.5 h-3.5 text-light-primary"
                          aria-hidden="true"
                        />
                      )}
                      {milestone.status === "en_revision" && (
                        <CheckCircle2
                          className="w-3.5 h-3.5"
                          aria-hidden="true"
                        />
                      )}
                      {milestone.status === "bloqueado" && (
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {milestone.status === "aprobado"
                          ? "Aprobado y liberado"
                          : milestone.status === "en_revision"
                            ? "Evidencia enviada · En revisión"
                            : milestone.status === "pendiente_evidencia"
                              ? "Pendiente de subir evidencia"
                              : `Bloqueado hasta aprobar Hito ${Math.max(1, milestone.order - 1)}`}
                      </span>
                    </span>

                    <div className="text-right">
                      <span className="block font-label text-label-sm text-light-on-surface-variant">
                        Monto
                      </span>
                      <span className="font-mono text-title-lg text-light-on-surface tabular-nums">
                        {formatCop(milestone.amountCop)} COP
                      </span>
                    </div>
                  </div>

                  <h3 className="font-title text-title-lg text-light-on-surface">
                    {milestone.title}
                  </h3>

                  {milestone.status === "aprobado" && (
                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
                      <div className="flex flex-wrap items-center gap-gutter-xs">
                        {milestone.approvedFiles?.map((fname) => (
                          <span
                            key={fname}
                            className="inline-flex items-center gap-1 rounded bg-light-surface border border-light-outline-variant px-2.5 py-1 font-mono text-label-sm text-light-on-surface-variant"
                          >
                            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{fname}</span>
                          </span>
                        ))}
                      </div>
                      {milestone.stellarTxHash && (
                        <span className="inline-flex items-center gap-1 rounded bg-light-primary-container/70 px-2.5 py-1 font-mono text-label-sm text-light-primary">
                          Stellar {milestone.stellarTxHash}
                        </span>
                      )}
                    </div>
                  )}

                  {(milestone.status === "pendiente_evidencia" ||
                    milestone.status === "en_revision") && (
                    <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Entregables requeridos para este hito:
                      </span>
                      <div className="flex flex-wrap items-center gap-gutter-md pt-1">
                        {milestone.deliverables.map((deliv, idx) => (
                          <span
                            key={deliv}
                            className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface"
                          >
                            {idx === 0 ? (
                              <Camera
                                className="w-4 h-4 text-light-secondary"
                                aria-hidden="true"
                              />
                            ) : idx === 1 ? (
                              <FileText
                                className="w-4 h-4 text-light-secondary"
                                aria-hidden="true"
                              />
                            ) : (
                              <FileSpreadsheet
                                className="w-4 h-4 text-light-secondary"
                                aria-hidden="true"
                              />
                            )}
                            <span>{deliv}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Columna derecha: Panel Subir evidencias del Hito seleccionado */}
        <aside className="lg:col-span-5 rounded-lg bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg lg:sticky lg:top-36">
          {selectedMilestone.status === "aprobado" ? (
            <div className="flex flex-col gap-gutter-md">
              <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-1 font-label text-label-sm">
                <CheckCircle2 className="w-4 h-4 text-light-primary" aria-hidden="true" />
                <span>Hito {selectedMilestone.order} aprobado</span>
              </span>
              <h2 className="font-headline text-headline-md text-light-primary">
                Fondos liberados correctamente
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Fundación Reciclando Sonrisas aprobó los soportes de este hito y
                liberó{" "}
                <strong className="font-mono text-light-primary">
                  {formatCop(selectedMilestone.amountCop)} COP
                </strong>{" "}
                desde la custodia.
              </p>
              {selectedMilestone.stellarTxHash && (
                <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Comprobante en Stellar
                  </span>
                  <span className="font-mono text-body-md text-light-primary">
                    {selectedMilestone.stellarTxHash}
                  </span>
                </div>
              )}
            </div>
          ) : selectedMilestone.status === "bloqueado" ? (
            <div className="flex flex-col gap-gutter-md">
              <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-light-surface-container border border-light-outline-variant px-3 py-1 font-label text-label-sm text-light-on-surface-variant">
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Hito {selectedMilestone.order} bloqueado</span>
              </span>
              <h2 className="font-headline text-headline-md text-light-primary">
                Aún no disponible para carga
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Este hito se habilitará automáticamente cuando Fundación
                Reciclando Sonrisas apruebe la evidencia del Hito{" "}
                {Math.max(1, selectedMilestone.order - 1)}.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSendEvidences}
              className="flex flex-col gap-gutter-lg"
            >
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-md text-light-primary">
                  Subir evidencias del Hito {selectedMilestone.order}
                </h2>
                <p className="font-body text-label-lg text-light-on-surface-variant">
                  Adjunta los soportes de campo y contables para que Fundación
                  Reciclando Sonrisas apruebe la liberación de{" "}
                  <strong className="font-mono text-light-primary">
                    {formatCop(selectedMilestone.amountCop)} COP
                  </strong>
                  .
                </p>
              </div>

              {/* Zona drag & drop */}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={handleSelectFiles}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragActive(true);
                }}
                onDragLeave={() => setIsDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragActive(false);
                  addEvidenceFiles(e.dataTransfer.files);
                }}
                className={`rounded-md border-2 border-dashed transition-colors p-gutter-lg flex flex-col items-center justify-center gap-gutter-sm text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                  isDragActive
                    ? "border-light-primary bg-light-surface-container-high"
                    : "border-light-outline bg-light-surface-container-low hover:bg-light-surface-container-high/50"
                }`}
              >
                <div className="w-11 h-11 rounded-full bg-light-primary-container flex items-center justify-center">
                  <UploadCloud
                    className="w-5 h-5 text-light-primary"
                    aria-hidden="true"
                  />
                </div>
                <span className="font-label text-label-lg text-light-on-surface">
                  Arrastra fotos, facturas PDF o actas de asistencia aquí
                </span>
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  o <span className="underline text-light-primary">examinar archivos</span>{" "}
                  (JPG, PNG, PDF · máx. 10 MB)
                </span>
              </button>

              {/* Lista de archivos listos */}
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Archivos listos para enviar ({currentFiles.length})
                </span>
                {currentFiles.length === 0 ? (
                  <p className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md font-body text-label-sm text-light-on-surface-variant">
                    Aún no has adjuntado archivos para este hito.
                  </p>
                ) : (
                  <div className="flex flex-col gap-gutter-xs">
                    {currentFiles.map((file) => (
                      <div
                        key={file.id}
                        className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm"
                      >
                        <div className="flex items-center gap-gutter-sm min-w-0">
                          <FileText
                            className="w-4 h-4 text-light-primary shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="font-label text-label-sm text-light-on-surface truncate">
                              {file.name}
                            </p>
                            <p className="font-mono text-label-sm text-light-on-surface-variant">
                              {file.sizeLabel} · {file.category}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveFile(file.id)}
                          aria-label={`Quitar archivo ${file.name}`}
                          className="p-1 text-light-on-surface-variant hover:text-light-error cursor-pointer"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Descripción de avances */}
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-light-on-surface">
                  Descripción de los avances del hito
                </span>
                <textarea
                  rows={3}
                  value={currentNote}
                  onChange={(e) =>
                    setDraftNotesByMilestone((prev) => ({
                      ...prev,
                      [selectedMilestone.id]: e.target.value,
                    }))
                  }
                  placeholder="Resume los logros, voluntarios participantes y uso de los recursos..."
                  className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                />
              </label>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-3 font-label text-label-lg hover:bg-light-secondary transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>
                  {selectedMilestone.status === "en_revision"
                    ? "Actualizar evidencias enviadas"
                    : "Enviar evidencias para revisión"}
                </span>
              </button>

              {formError && (
                <p
                  role="alert"
                  className="rounded-md bg-light-error-container text-light-on-error-container p-gutter-md font-label text-label-sm"
                >
                  {formError}
                </p>
              )}

              {(justSubmittedId === selectedMilestone.id ||
                selectedMilestone.status === "en_revision") && (
                <div
                  role="status"
                  className="rounded-md bg-light-surface-container-high border border-light-primary-container p-gutter-md flex items-start gap-gutter-sm"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-light-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <p className="font-label text-label-sm text-light-primary">
                    Evidencias enviadas a Fundación Reciclando Sonrisas. Recibirás
                    la liberación de {formatCop(selectedMilestone.amountCop)} COP
                    una vez aprobadas.
                  </p>
                </div>
              )}

              <p className="flex items-start gap-gutter-xs font-body text-label-sm text-light-on-surface-variant">
                <ShieldCheck
                  className="w-4 h-4 text-light-secondary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Al aprobarse, los fondos se liberan desde la custodia y la
                  evidencia se publica en el Portal de transparencia.
                </span>
              </p>
            </form>
          )}
        </aside>
      </section>

      {/* Cuenta Stellar receptora de fondos del proyecto */}
      <section className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
            <h3 className="font-title text-label-lg font-semibold text-light-primary">
              Cuenta Stellar receptora de pagos para este proyecto
            </h3>
          </div>
          <button
            type="button"
            disabled={connecting}
            onClick={async () => {
              const addr = connectedWallet ?? (await connectWallet());
              if (addr) {
                setWalletDraft(addr);
                setWalletFeedback(null);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-light-primary bg-light-surface text-light-primary px-3 py-1 font-label text-label-sm hover:bg-light-secondary-container cursor-pointer"
          >
            <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {connectedWallet
                ? `Usar Varial (${shortenStellarKey(connectedWallet, 4, 4)})`
                : "Autocompletar con Varial Wallet"}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <input
            type="text"
            spellCheck={false}
            autoComplete="off"
            value={walletDraft}
            onChange={(e) => {
              setWalletDraft(e.target.value);
              setWalletFeedback(null);
            }}
            placeholder="G... (dirección pública Stellar donde Trustless Work liberará cada hito en USDC)"
            className={`flex-1 min-w-[260px] rounded bg-light-surface border px-3 py-2 font-mono text-label-sm focus:outline-none ${
              isStellarSecretKey(walletDraft)
                ? "border-light-error"
                : "border-light-outline"
            }`}
          />
          <button
            type="button"
            disabled={savingWallet || !walletDraft.trim()}
            onClick={() => void handleSaveProjectWallet()}
            className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-sm hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{savingWallet ? "Guardando..." : "Guardar cuenta receptora"}</span>
          </button>
        </div>

        {isStellarSecretKey(walletDraft) && (
          <p
            role="alert"
            className="inline-flex items-center gap-1.5 rounded bg-light-error-container text-light-on-error-container px-3 py-2 font-label text-label-sm"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              ¡Cuidado! Pegaste una llave secreta (S...). Bórrala y escribe solo tu
              dirección pública (G...).
            </span>
          </p>
        )}

        {walletFeedback && (
          <p
            role={walletFeedback.kind === "err" ? "alert" : "status"}
            className={`rounded px-3 py-2 font-label text-label-sm ${
              walletFeedback.kind === "ok"
                ? "bg-light-surface-container-high text-light-primary"
                : "bg-light-error-container text-light-on-error-container"
            }`}
          >
            {walletFeedback.text}
          </p>
        )}

        {connectedWallet && (!accountExists || !hasUsdcTrustline) && (
          <div className="rounded-md bg-light-surface border border-light-primary px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-body text-label-sm text-light-on-surface">
              {!accountExists
                ? "Tu cuenta Stellar aún debe activarse antes de recibir desembolsos."
                : "Tu cuenta conectada aún no tiene habilitado el activo USDC para recibir pagos del escrow."}
            </span>
            {!accountExists ? (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void fundXlmFriendbot()}
                className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-3.5 py-1.5 font-label text-label-sm hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
              >
                <span>Activar cuenta Stellar</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void enableUsdcTrustline()}
                className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-3.5 py-1.5 font-label text-label-sm hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Habilitar recepción de USDC</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Integración real Trustless Work V1 · Stellar Testnet + Comprobantes */}
      <TrustlessWorkEscrowPanel
        mode="microfundacion"
        defaultTitle={project.title}
        defaultEngagementId={project.code}
        defaultGoalCop={project.goalCop}
        defaultReceiverAddress={walletDraft || project.receivingWalletAddress || ""}
        recipientOrgCode={MICRO_ORGANIZATION_PROFILE.sealCode}
        recipientOrgName={project.organizationName}
      />
    </div>
  );
}
