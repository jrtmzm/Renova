"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Circle,
  FileText,
  Lock,
  Mail,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wallet,
} from "lucide-react";
import { ProposalAgentPanel } from "@/components/ProposalAgentPanel";
import {
  ACTION_LINES,
  buildMilestonesSummaryText,
  type ProposalFormDraft,
} from "@/lib/renovaAgent";
import {
  formatCop,
  isStellarSecretKey,
  validateCampaignMilestones,
} from "@/lib/privacy";
import {
  shortenStellarKey,
  STELLAR_PUBLIC_KEY_REGEX,
} from "@/lib/trustlessWork";
import { useStellarWallet } from "@/components/stellar/StellarWalletProvider";
import type { ProposedMilestone, PublicOrganization } from "@/lib/types";
import {
  MICRO_ORGANIZATION_PROFILE,
  type MicroProject,
} from "@/data/microFundacionMock";

const PROPOSAL_DRAFT_KEY = "renova_proposal_draft_v1";

interface CreateProposalTabProps {
  sealUnlocked: boolean;
  completedCoursesCount: number;
  organizationName: string;
  onGoToLearning: () => void;
  onUnlockSealDemo: () => void;
  onProposalCreated: (project: MicroProject) => void;
  onGoToProjects: () => void;
}

function parseCopNumber(raw: string): number {
  const digits = raw.replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

const DEFAULT_MILESTONES: ProposedMilestone[] = [
  {
    order: 1,
    title: "Compra de insumos y adecuación del vivero",
    description:
      "Adquisición de sustrato, bolsas biodegradables y herramientas para preparar el espacio comunitario.",
    deliverable: "Facturas de compra y registro fotográfico del vivero",
    dependsOn: "Inicio del proyecto (sin dependencia previa)",
    estimatedAmountCop: 500000,
  },
  {
    order: 2,
    title: "Jornada de siembra de 500 plántulas y taller comunitario",
    description:
      "Jornada participativa de siembra con familias locales y taller de cuidado del ecosistema.",
    deliverable: "Listado de asistencia y fotos de siembra",
    dependsOn: "Depende del Hito 1 (Compra de insumos y adecuación)",
    estimatedAmountCop: 250000,
  },
  {
    order: 3,
    title: "Seguimiento de supervivencia e informe final",
    description:
      "Verificación al tercer mes de las plántulas sembradas y cierre de cuentas comunitario.",
    deliverable: "Acta de cierre y reporte de impacto",
    dependsOn: "Depende del Hito 2 (Jornada de siembra)",
    estimatedAmountCop: 250000,
  },
];

export function CreateProposalTab({
  sealUnlocked,
  completedCoursesCount,
  organizationName,
  onGoToLearning,
  onUnlockSealDemo,
  onProposalCreated,
  onGoToProjects,
}: CreateProposalTabProps) {
  const router = useRouter();
  const { address: connectedWallet, connectWallet, connecting } =
    useStellarWallet();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(
    "Vivero comunitario de mangle rojo en Puerto Colombia",
  );
  const [contactEmail, setContactEmail] = useState(
    "contacto@colectivoecomanglar.org",
  );
  const [receivingWalletAddress, setReceivingWalletAddress] = useState("");
  const [actionLine, setActionLine] = useState<string>(ACTION_LINES[0]);
  const [municipality, setMunicipality] = useState(
    MICRO_ORGANIZATION_PROFILE.municipality,
  );
  const [estimatedGoalCop, setEstimatedGoalCop] = useState("$1.000.000");
  const [initiativeSummary, setInitiativeSummary] = useState(
    "Establecer un vivero comunitario de mangle rojo (Rhizophora mangle) gestionado por 18 familias pescadoras de Puerto Colombia, logrando la producción y siembra de 500 plántulas en zonas degradadas de la ciénaga con una tasa de supervivencia mínima del 80% al tercer mes.",
  );
  const [proposedMilestones, setProposedMilestones] =
    useState<ProposedMilestone[]>(DEFAULT_MILESTONES);
  const [attachedFiles, setAttachedFiles] = useState<
    Array<{ name: string; sizeLabel: string }>
  >([{ name: "Presupuesto_Vivero_Mangle_2026.pdf", sizeLabel: "1.4 MB" }]);

  const [assistantFilled, setAssistantFilled] = useState(false);
  const [draftSavedFlash, setDraftSavedFlash] = useState(false);
  const [isDragActive, setIsDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdInfo, setCreatedInfo] = useState<{
    code: string;
    milestoneCount: number;
  } | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PROPOSAL_DRAFT_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as {
        name?: string;
        contactEmail?: string;
        receivingWalletAddress?: string;
        actionLine?: string;
        municipality?: string;
        estimatedGoalCop?: string;
        initiativeSummary?: string;
        proposedMilestones?: ProposedMilestone[];
        attachedFiles?: Array<{ name: string; sizeLabel: string }>;
      };
      if (parsed.name) setName(parsed.name);
      if (parsed.contactEmail) setContactEmail(parsed.contactEmail);
      if (parsed.receivingWalletAddress && !isStellarSecretKey(parsed.receivingWalletAddress)) {
        setReceivingWalletAddress(parsed.receivingWalletAddress);
      }
      if (parsed.actionLine) setActionLine(parsed.actionLine);
      if (parsed.municipality) setMunicipality(parsed.municipality);
      if (parsed.estimatedGoalCop) setEstimatedGoalCop(parsed.estimatedGoalCop);
      if (parsed.initiativeSummary) setInitiativeSummary(parsed.initiativeSummary);
      if (Array.isArray(parsed.proposedMilestones) && parsed.proposedMilestones.length > 0) {
        setProposedMilestones(parsed.proposedMilestones);
      }
      if (Array.isArray(parsed.attachedFiles)) {
        setAttachedFiles(parsed.attachedFiles);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const trimmedWallet = receivingWalletAddress.trim();
  const walletIsSecretKey = isStellarSecretKey(trimmedWallet);
  const walletIsValid =
    !walletIsSecretKey && STELLAR_PUBLIC_KEY_REGEX.test(trimmedWallet);

  const handleUseConnectedWallet = async () => {
    setError(null);
    const addr = connectedWallet ?? (await connectWallet());
    if (addr && STELLAR_PUBLIC_KEY_REGEX.test(addr)) {
      setReceivingWalletAddress(addr);
    }
  };

  const goalNumeric = parseCopNumber(estimatedGoalCop);
  const milestonesValidation = validateCampaignMilestones(
    goalNumeric,
    proposedMilestones.map((m) => ({ amountCop: m.estimatedAmountCop })),
  );
  const assignedPct =
    goalNumeric > 0
      ? Math.round((milestonesValidation.sum / goalNumeric) * 100)
      : 0;

  const handleApplyAnalysis = ({
    formDraft,
    milestones,
  }: {
    formDraft: ProposalFormDraft;
    milestones: ProposedMilestone[];
  }) => {
    if (formDraft.name) {
      setName(formDraft.name);
    }
    if (formDraft.contactEmail) {
      setContactEmail(formDraft.contactEmail);
    }
    setActionLine(formDraft.actionLine);
    if (formDraft.estimatedGoalCop > 0) {
      setEstimatedGoalCop(formatCop(formDraft.estimatedGoalCop));
    }
    if (formDraft.municipality) {
      setMunicipality(formDraft.municipality);
    }
    setProposedMilestones(milestones);
    setInitiativeSummary(
      buildMilestonesSummaryText(formDraft.initiativeSummary, milestones),
    );
    setAssistantFilled(true);
    setError(null);
    setCreatedInfo(null);
  };

  const handleSyncMilestonesToSummary = (milestones: ProposedMilestone[]) => {
    setInitiativeSummary((prev) => buildMilestonesSummaryText(prev, milestones));
  };

  const handleClearForm = () => {
    setName("");
    setContactEmail("");
    setActionLine(ACTION_LINES[0]);
    setEstimatedGoalCop("");
    setMunicipality(MICRO_ORGANIZATION_PROFILE.municipality);
    setInitiativeSummary("");
    setProposedMilestones([]);
    setAssistantFilled(false);
    setError(null);
  };

  const handleAddMilestone = () => {
    const nextOrder = proposedMilestones.length + 1;
    setProposedMilestones((prev) => [
      ...prev,
      {
        order: nextOrder,
        title: `Nueva fase de ejecución ${nextOrder}`,
        description:
          "Actividad comunitaria con evidencia verificable para liberar este tramo.",
        deliverable: "Factura, acta comunitaria y registro fotográfico",
        dependsOn:
          nextOrder === 1
            ? "Inicio del proyecto"
            : `Depende del Hito ${nextOrder - 1}`,
        estimatedAmountCop: 250000,
      },
    ]);
  };

  const handleUpdateMilestone = (
    index: number,
    field: keyof ProposedMilestone,
    value: string | number,
  ) => {
    setProposedMilestones((prev) =>
      prev.map((m, idx) => (idx === index ? { ...m, [field]: value } : m)),
    );
  };

  const handleRemoveMilestone = (index: number) => {
    if (proposedMilestones.length <= 1) return;
    setProposedMilestones((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((m, idx) => ({ ...m, order: idx + 1 })),
    );
  };

  const addFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added = Array.from(files).map((file) => ({
      name: file.name,
      sizeLabel:
        file.size >= 1024 * 1024
          ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(file.size / 1024))} KB`,
    }));
    setAttachedFiles((prev) => [...prev, ...added]);
  };

  const handleFileSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(e.target.files);
    e.target.value = "";
  };

  const handleSaveDraft = () => {
    try {
      window.localStorage.setItem(
        PROPOSAL_DRAFT_KEY,
        JSON.stringify({
          name,
          contactEmail,
          receivingWalletAddress: walletIsSecretKey ? "" : trimmedWallet,
          actionLine,
          municipality,
          estimatedGoalCop,
          initiativeSummary,
          proposedMilestones,
          attachedFiles,
        }),
      );
    } catch {
      // Ignore storage errors
    }
    setDraftSavedFlash(true);
    setTimeout(() => setDraftSavedFlash(false), 2500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!sealUnlocked) {
      setError(
        "Primero debes completar los 3 cursos obligatorios en Aprendizaje para desbloquear tu Sello RENOVA.",
      );
      return;
    }

    if (walletIsSecretKey) {
      setError(
        "¡Alerta de seguridad! Pegaste una llave secreta (S...). Borra ese valor e ingresa únicamente tu dirección pública Stellar que empieza por G.",
      );
      return;
    }

    if (!walletIsValid) {
      setError(
        "Debes ingresar la cuenta Stellar receptora (56 caracteres iniciando por G) donde se recibirán los desembolsos de Trustless Work.",
      );
      return;
    }

    if (!milestonesValidation.valid) {
      setError(
        `La suma de los hitos (${formatCop(milestonesValidation.sum)}) debe coincidir exactamente con la meta total (${formatCop(goalNumeric)}) antes de enviar.`,
      );
      return;
    }

    setSubmitting(true);
    setError(null);
    setCreatedInfo(null);

    try {
      const res = await fetch("/api/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          contactEmail,
          actionLine,
          estimatedGoalCop,
          municipality,
          initiativeSummary,
          stellarPublicKey: trimmedWallet,
          ...(proposedMilestones.length > 0 ? { proposedMilestones } : {}),
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        organization?: PublicOrganization;
      };
      if (!res.ok || !json.organization) {
        throw new Error(json.error || "No se pudo guardar la postulación.");
      }

      const cleanCode = json.organization.renovaSeal.code.replace(/^#/, "");
      const newProject: MicroProject = {
        id: json.organization.id,
        code: `PRY-${cleanCode}`,
        title: name,
        organizationName,
        municipality,
        actionLine,
        statusLabel: "Propuesta enviada · En revisión",
        escrowLabel: "Pendiente de apertura en Stellar",
        receivingWalletAddress: trimmedWallet,
        subtitle:
          "Recibida por Fundación Reciclando Sonrisas · En validación de hitos",
        goalCop: goalNumeric > 0 ? goalNumeric : 1000000,
        raisedCop: 0,
        releasedCop: 0,
        nextDeliverableLabel: "Validación inicial",
        nextDeliverableSubtext: "Revisión de Fundación",
        milestones: (proposedMilestones.length > 0
          ? proposedMilestones
          : DEFAULT_MILESTONES
        ).map((m, idx) => ({
          id: `${json.organization!.id}-hito-${idx + 1}`,
          order: idx + 1,
          title: `Hito ${idx + 1} · ${m.title}`,
          amountCop: m.estimatedAmountCop,
          status: idx === 0 ? "pendiente_evidencia" : "bloqueado",
          deliverables: [m.deliverable],
        })),
      };

      onProposalCreated(newProject);
      try {
        window.localStorage.removeItem(PROPOSAL_DRAFT_KEY);
      } catch {
        // Ignore storage errors
      }
      setCreatedInfo({
        code: json.organization.renovaSeal.code,
        milestoneCount: proposedMilestones.length,
      });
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
    <div className="max-w-6xl mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Franja de habilitación / bloqueo del Sello RENOVA */}
      {sealUnlocked ? (
        <section className="rounded-md bg-light-surface-container-high border border-light-primary-container p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-start gap-gutter-md">
            <div className="w-10 h-10 rounded-full bg-light-primary-container flex items-center justify-center shrink-0">
              <BadgeCheck
                className="w-5 h-5 text-light-primary"
                aria-hidden="true"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-title text-body-md font-semibold text-light-primary">
                Sello RENOVA desbloqueado · Habilitado para postular propuestas
              </span>
              <span className="font-body text-label-lg text-light-on-surface-variant">
                Has aprobado Marketing digital, Formulación y Contabilidad. Tu
                propuesta pasará a revisión de Fundación Reciclando Sonrisas.
              </span>
            </div>
          </div>
          <span className="rounded-full bg-light-surface border border-light-outline-variant px-gutter-md py-1.5 font-mono text-label-sm text-light-primary">
            Credencial: {MICRO_ORGANIZATION_PROFILE.stellarCredentialHash}
          </span>
        </section>
      ) : (
        <section className="rounded-md bg-light-surface-container border border-light-outline-variant p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-start gap-gutter-md max-w-2xl">
            <div className="w-10 h-10 rounded-full bg-light-surface border border-light-outline-variant flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-light-primary" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-title text-body-md font-semibold text-light-primary">
                Sello RENOVA pendiente ({completedCoursesCount}/3 cursos
                aprobados)
              </span>
              <span className="font-body text-label-lg text-light-on-surface-variant">
                Ya puedes usar el asistente RENOVA y preparar tu borrador aquí,
                pero necesitas completar Contabilidad y desbloquear el Sello
                RENOVA para realizar el envío oficial.
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={onGoToLearning}
              className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-gutter-md py-2 font-label text-label-sm hover:bg-light-secondary transition-colors cursor-pointer"
            >
              <span>Completar curso pendiente</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onUnlockSealDemo}
              className="inline-flex items-center gap-1.5 rounded-full border border-light-outline bg-light-surface text-light-primary px-gutter-md py-2 font-label text-label-sm hover:bg-light-secondary-container transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Desbloquear Sello (demo)</span>
            </button>
          </div>
        </section>
      )}

      {/* Cabecera de sección */}
      <section className="flex flex-col gap-gutter-xs max-w-3xl">
        <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-primary">
          Crear nueva propuesta de proyecto
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Conversa con el asistente RENOVA para estructurar tu iniciativa
          ambiental o diligencia el formulario directamente, definiendo tu meta
          financiera y los hitos de desembolso con entregables verificables.
        </p>
      </section>

      {/* Asistente IA (chat movido desde la página principal) */}
      <section aria-label="Asistente de postulación RENOVA">
        <ProposalAgentPanel
          currentDraft={{
            name,
            contactEmail,
            actionLine,
            estimatedGoalCop: goalNumeric,
            initiativeSummary,
            proposedMilestones,
          }}
          onApplyAnalysis={handleApplyAnalysis}
          onMilestonesChange={setProposedMilestones}
          onSyncMilestonesToSummary={handleSyncMilestonesToSummary}
        />
      </section>

      {/* Layout principal 12 columnas: Formulario (8) + Resumen (4) */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start"
      >
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          {/* Tarjeta 01: Información del proyecto */}
          <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-7 h-7 rounded-full bg-light-primary-container text-light-on-primary-container font-mono text-label-sm flex items-center justify-center">
                  01
                </span>
                <h2 className="font-headline text-title-lg text-light-primary">
                  Información del proyecto
                </h2>
                {assistantFilled && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-light-primary-container text-light-on-primary-container px-2.5 py-0.5 font-label text-label-sm">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Prellenado por asistente</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-gutter-sm">
                {assistantFilled && (
                  <button
                    type="button"
                    onClick={handleClearForm}
                    className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Limpiar</span>
                  </button>
                )}
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Campos obligatorios
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <label className="md:col-span-2 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-light-on-surface">
                  Nombre del proyecto o iniciativa
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Vivero comunitario de mangle rojo en Puerto Colombia"
                  className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface placeholder:text-light-on-surface-variant/60 px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-light-on-surface">
                  Eje ambiental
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
                  Municipio / comunidad
                </span>
                <input
                  type="text"
                  required
                  value={municipality}
                  onChange={(e) => setMunicipality(e.target.value)}
                  placeholder="Ej. Puerto Colombia, Atlántico"
                  className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                />
              </label>

              <label className="md:col-span-2 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-light-on-surface">
                  Correo electrónico de contacto (solo coordinación interna)
                </span>
                <div className="relative flex items-center">
                  <Mail
                    aria-hidden="true"
                    className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none"
                  />
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="liderazgo@colectivo.org"
                    className="w-full rounded bg-light-surface-container-low border border-light-outline text-light-on-surface pl-9 pr-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                  />
                </div>
              </label>

              <label className="md:col-span-2 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-light-on-surface">
                  Descripción de la iniciativa y objetivo medible
                </span>
                <textarea
                  rows={4}
                  required
                  value={initiativeSummary}
                  onChange={(e) => setInitiativeSummary(e.target.value)}
                  placeholder="Describe qué necesita tu comunidad, cuántas personas participan y cuál será el impacto ambiental medible..."
                  className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface px-gutter-md py-gutter-sm text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                />
              </label>
            </div>
          </div>

          {/* Tarjeta 02: Meta financiera e hitos de desembolso */}
          <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-7 h-7 rounded-full bg-light-primary-container text-light-on-primary-container font-mono text-label-sm flex items-center justify-center">
                  02
                </span>
                <h2 className="font-headline text-title-lg text-light-primary">
                  Meta financiera e hitos de desembolso
                </h2>
              </div>
              <span
                className={`rounded-full px-3 py-1 font-mono text-label-sm tabular-nums ${
                  milestonesValidation.valid
                    ? "bg-light-primary-container text-light-on-primary-container"
                    : "bg-light-surface-container border border-light-outline-variant text-light-on-surface"
                }`}
              >
                {assignedPct}% asignado
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md items-start">
              <label className="md:col-span-4 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-lg text-light-on-surface">
                  Meta total solicitada (COP)
                </span>
                <input
                  type="text"
                  required
                  value={estimatedGoalCop}
                  onChange={(e) => setEstimatedGoalCop(e.target.value)}
                  placeholder="$1.000.000"
                  className="rounded bg-light-surface-container-low border border-light-outline text-light-on-surface px-gutter-md py-gutter-sm font-mono text-body-md tabular-nums focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
                />
              </label>

              <div className="md:col-span-8 flex flex-col gap-gutter-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="proposal-receiving-wallet"
                    className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-on-surface"
                  >
                    <Wallet
                      className="w-4 h-4 text-light-primary shrink-0"
                      aria-hidden="true"
                    />
                    <span>Cuenta receptora de fondos (Wallet Stellar G...)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleUseConnectedWallet()}
                    disabled={connecting}
                    className="inline-flex items-center gap-1.5 rounded-full border border-light-primary bg-light-surface text-light-primary px-3 py-1 font-label text-label-sm hover:bg-light-secondary-container transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {connectedWallet
                        ? `Usar Varial (${shortenStellarKey(connectedWallet, 4, 4)})`
                        : connecting
                          ? "Conectando..."
                          : "Autocompletar con Varial Wallet"}
                    </span>
                  </button>
                </div>

                <input
                  id="proposal-receiving-wallet"
                  type="text"
                  required
                  autoComplete="off"
                  spellCheck={false}
                  value={receivingWalletAddress}
                  onChange={(e) => {
                    setReceivingWalletAddress(e.target.value);
                    setError(null);
                  }}
                  placeholder="G... (56 caracteres — dirección pública Stellar para recibir USDC)"
                  className={`rounded bg-light-surface-container-low border px-gutter-md py-gutter-sm font-mono text-label-lg text-light-on-surface focus:outline-none focus:ring-2 ${
                    walletIsSecretKey
                      ? "border-light-error focus:border-light-error focus:ring-light-error-container"
                      : walletIsValid
                        ? "border-light-secondary focus:border-light-primary focus:ring-light-primary-container"
                        : "border-light-outline focus:border-light-primary focus:ring-light-primary-container"
                  }`}
                />

                {walletIsSecretKey ? (
                  <p
                    role="alert"
                    className="inline-flex items-start gap-1.5 rounded bg-light-error-container text-light-on-error-container px-3 py-2 font-label text-label-sm"
                  >
                    <AlertTriangle
                      className="w-4 h-4 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      ¡Detente! Eso es una llave secreta (empieza por S). Bórrala
                      de inmediato y pega únicamente tu dirección pública (empieza
                      por G).
                    </span>
                  </p>
                ) : walletIsValid ? (
                  <p className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-secondary">
                    <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      Dirección pública válida. Trustless Work enviará cada hito
                      aprobado a esta cuenta en USDC.
                    </span>
                  </p>
                ) : (
                  <p className="font-body text-label-sm text-light-on-surface-variant">
                    A esta cuenta se liberará el dinero de cada hito aprobado en
                    Trustless Work. Comparte solo tu dirección pública (G...), nunca
                    tu llave secreta (S...).
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-md">
              {proposedMilestones.map((milestone, idx) => {
                const pct =
                  goalNumeric > 0
                    ? Math.round(
                        (milestone.estimatedAmountCop / goalNumeric) * 100,
                      )
                    : 0;
                return (
                  <div
                    key={`${milestone.order}-${idx}`}
                    className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm flex-1 min-w-[200px]">
                        <span className="rounded-full bg-light-primary-container text-light-on-primary-container px-2.5 py-0.5 font-mono text-label-sm shrink-0">
                          Hito {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={milestone.title}
                          onChange={(e) =>
                            handleUpdateMilestone(idx, "title", e.target.value)
                          }
                          aria-label={`Título del Hito ${idx + 1}`}
                          className="flex-1 bg-transparent font-title text-body-md font-semibold text-light-on-surface border-b border-transparent focus:border-light-primary focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-gutter-sm">
                        <input
                          type="text"
                          inputMode="numeric"
                          aria-label={`Monto del Hito ${idx + 1}`}
                          value={formatCop(milestone.estimatedAmountCop)}
                          onChange={(e) =>
                            handleUpdateMilestone(
                              idx,
                              "estimatedAmountCop",
                              parseCopNumber(e.target.value),
                            )
                          }
                          className="w-32 text-right rounded bg-light-surface border border-light-outline-variant px-2.5 py-1 font-mono text-label-lg text-light-primary tabular-nums focus:border-light-primary focus:outline-none"
                        />
                        <span className="rounded-full bg-light-surface-container px-2 py-0.5 font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                          {pct}%
                        </span>
                        {proposedMilestones.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMilestone(idx)}
                            aria-label={`Eliminar Hito ${idx + 1}`}
                            className="p-1 text-light-on-surface-variant hover:text-light-error cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    <label className="flex items-center gap-gutter-xs text-label-lg text-light-on-surface-variant">
                      <CheckCircle2
                        className="w-4 h-4 text-light-secondary shrink-0"
                        aria-hidden="true"
                      />
                      <span className="font-label text-label-sm shrink-0">
                        Entregable:
                      </span>
                      <input
                        type="text"
                        value={milestone.deliverable}
                        onChange={(e) =>
                          handleUpdateMilestone(
                            idx,
                            "deliverable",
                            e.target.value,
                          )
                        }
                        className="flex-1 bg-transparent font-body text-label-lg text-light-on-surface-variant border-b border-transparent focus:border-light-primary focus:outline-none"
                      />
                    </label>
                  </div>
                );
              })}
            </div>

            <div>
              <button
                type="button"
                onClick={handleAddMilestone}
                disabled={proposedMilestones.length >= 6}
                className="inline-flex items-center gap-1.5 rounded-full border border-light-outline text-light-primary px-gutter-md py-1.5 font-label text-label-sm hover:bg-light-secondary-container transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Agregar otro hito</span>
              </button>
            </div>
          </div>

          {/* Tarjeta 03: Documentos de respaldo */}
          <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-7 h-7 rounded-full bg-light-primary-container text-light-on-primary-container font-mono text-label-sm flex items-center justify-center">
                  03
                </span>
                <h2 className="font-headline text-title-lg text-light-primary">
                  Documentos de respaldo
                </h2>
              </div>
              <span className="font-mono text-label-sm text-light-on-surface-variant">
                PDF · Máx. 10 MB
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={handleFileSelection}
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
                addFiles(e.dataTransfer.files);
              }}
              className={`rounded-md border-2 border-dashed transition-colors p-gutter-xl flex flex-col items-center justify-center gap-gutter-sm text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                isDragActive
                  ? "border-light-primary bg-light-surface-container-high"
                  : "border-light-outline bg-light-surface-container-low hover:bg-light-surface-container-high/50"
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-light-primary-container flex items-center justify-center">
                <Upload className="w-5 h-5 text-light-primary" aria-hidden="true" />
              </div>
              <span className="font-label text-label-lg text-light-on-surface">
                Arrastra o haz clic para adjuntar presupuesto en PDF y cronograma
              </span>
              <span className="font-body text-label-sm text-light-on-surface-variant">
                Selecciona o suelta archivos desde tu equipo
              </span>
            </button>

            {attachedFiles.length > 0 && (
              <div className="flex flex-col gap-gutter-xs">
                {attachedFiles.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm"
                  >
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <FileText
                        className="w-4 h-4 text-light-primary shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="font-label text-label-lg text-light-on-surface truncate">
                          {file.name}
                        </p>
                        <p className="font-mono text-label-sm text-light-on-surface-variant">
                          Adjuntado · {file.sizeLabel}
                        </p>
                      </div>
                    </div>
                    <CheckCircle2
                      className="w-4 h-4 text-light-secondary shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Columna derecha (4 cols): Resumen lateral en crema cálida */}
        <aside className="lg:col-span-4 rounded-lg bg-light-surface-container border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg lg:sticky lg:top-36">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-title-lg text-light-primary">
              Resumen de tu propuesta
            </h2>
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Revisión previa al envío oficial
            </span>
          </div>

          <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Meta total
              </span>
              <span className="font-mono text-label-lg text-light-on-surface tabular-nums">
                {goalNumeric > 0 ? `${formatCop(goalNumeric)} COP` : "$0 COP"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Hitos configurados
              </span>
              <span className="font-mono text-label-lg text-light-on-surface tabular-nums">
                {proposedMilestones.length} tramos
              </span>
            </div>
            <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Distribución
              </span>
              <span
                className={`font-mono text-label-lg tabular-nums ${
                  milestonesValidation.valid
                    ? "text-light-secondary"
                    : "text-light-error"
                }`}
              >
                {assignedPct}% asignado
              </span>
            </div>
          </div>

          <ul className="flex flex-col gap-gutter-sm">
            {[
              { label: "Sello RENOVA verificado", ok: sealUnlocked },
              {
                label: "3 cursos RENOVA aprobados",
                ok: completedCoursesCount === 3,
              },
              {
                label: "Cuenta Stellar receptora válida (G...)",
                ok: walletIsValid,
              },
              {
                label: "Hitos y entregables definidos",
                ok: proposedMilestones.length > 0 && milestonesValidation.valid,
              },
              {
                label: "Presupuesto adjunto",
                ok: attachedFiles.length > 0,
              },
            ].map((item) => (
              <li
                key={item.label}
                className="flex items-center gap-gutter-sm font-label text-label-lg text-light-on-surface"
              >
                {item.ok ? (
                  <CheckCircle2
                    className="w-4 h-4 text-light-secondary shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <Circle
                    className="w-4 h-4 text-light-outline shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={
                    item.ok ? "text-light-on-surface" : "text-light-on-surface-variant"
                  }
                >
                  {item.label}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-gutter-sm">
            <button
              type="submit"
              disabled={submitting || !sealUnlocked}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-3 font-label text-label-lg hover:bg-light-secondary transition-colors disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>
                {submitting
                  ? "Enviando propuesta..."
                  : sealUnlocked
                    ? "Enviar propuesta para revisión"
                    : "Requiere Sello RENOVA"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleSaveDraft}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-light-outline bg-light-surface text-light-primary px-gutter-lg py-2.5 font-label text-label-lg hover:bg-light-secondary-container transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>
                {draftSavedFlash
                  ? "Borrador guardado"
                  : "Guardar como borrador"}
              </span>
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-md bg-light-error-container text-light-on-error-container p-gutter-md font-label text-label-sm"
            >
              {error}
            </p>
          )}

          {createdInfo && (
            <div
              role="status"
              className="rounded-md bg-light-surface-container-high border border-light-primary-container p-gutter-md flex flex-col gap-gutter-sm"
            >
              <p className="font-label text-label-sm text-light-primary">
                Propuesta enviada ({createdInfo.code}) con{" "}
                {createdInfo.milestoneCount} hitos registrados. Fundación
                Reciclando Sonrisas iniciará la validación.
              </p>
              <button
                type="button"
                onClick={onGoToProjects}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-gutter-md py-1.5 font-label text-label-sm hover:bg-light-secondary transition-colors cursor-pointer"
              >
                <span>Ver en Mis proyectos</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </aside>
      </form>
    </div>
  );
}
