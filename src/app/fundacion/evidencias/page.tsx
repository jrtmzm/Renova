"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  FileImage,
  FileText,
  FolderKanban,
  KeyRound,
  Printer,
  ReceiptText,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  type CampaignProposal,
  type EvidenceSubmission,
  formatCop,
} from "@/data/fundacionMock";
import { useFoundationStore } from "@/components/fundacion/FoundationStore";
import { WalletStatusBar } from "@/components/stellar/WalletStatusBar";
import { FoundationSecurityBanner } from "@/components/stellar/FoundationSecurityGate";
import { TrustlessWorkEscrowPanel } from "@/components/stellar/TrustlessWorkEscrowPanel";
import {
  HumanReadableReceiptModal,
  printHtmlDocument,
} from "@/components/stellar/HumanReadableReceiptModal";
import type { EscrowReceipt, EscrowReceiptAction } from "@/lib/types";
import { formatUsdc } from "@/lib/privacy";
import {
  shortenStellarKey,
  stellarExpertContractUrl,
  stellarExpertTxUrl,
} from "@/lib/trustlessWork";

const COL_DIVIDER_TH =
  "relative before:content-[''] before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-5 before:w-px before:bg-light-outline-variant";

const COL_DIVIDER_TD =
  "relative before:content-[''] before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:h-8 before:w-px before:bg-light-outline-variant";

type ProjectFilter = "todos" | "pendiente" | "al_dia" | "correccion";

interface ProjectMilestoneRow {
  id: string;
  order: number;
  title: string;
  deliverable: string;
  amountCop: number;
  deadline?: string;
  evidence?: EvidenceSubmission;
}

interface GroupedProject {
  key: string;
  projectCode: string;
  orgCode: string;
  organization: string;
  title: string;
  territory: string;
  totalGoalCop: number;
  milestones: ProjectMilestoneRow[];
  pendingCount: number;
  approvedCount: number;
  correctionCount: number;
  releasedCop: number;
  pendingCop: number;
}

const RECEIPT_ACTION_LABEL: Record<
  EscrowReceiptAction,
  { label: string; pill: string }
> = {
  verify: {
    label: "Verificación ($0)",
    pill: "bg-light-secondary-container text-light-primary border border-light-primary-container",
  },
  deploy: {
    label: "Contrato desplegado",
    pill: "bg-light-surface-container text-light-primary border border-light-outline-variant",
  },
  fund: {
    label: "Consignación en custodia",
    pill: "bg-light-secondary-container text-light-primary",
  },
  evidence: {
    label: "Evidencia registrada",
    pill: "bg-light-surface-container-low text-light-on-surface border border-light-outline-variant",
  },
  approve: {
    label: "Hito aprobado",
    pill: "bg-light-surface-container-high text-light-primary",
  },
  release: {
    label: "Desembolso liberado",
    pill: "bg-light-primary-container text-light-on-primary-container",
  },
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-CO", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function getAttachmentMeta(filename: string) {
  const lower = filename.toLowerCase();
  const isImage = /\.(jpg|jpeg|png|webp)$/.test(lower);
  if (isImage) {
    return {
      kind: "image" as const,
      typeLabel: "Registro fotográfico",
      summary:
        "Evidencia visual de entrega de insumos, montaje en campo o jornada comunitaria.",
    };
  }
  if (lower.includes("cotizacion")) {
    return {
      kind: "pdf" as const,
      typeLabel: "Cotización de proveedor",
      summary:
        "Documento de cotización formal con desglose de ítems, cantidades y valor total.",
    };
  }
  if (lower.includes("contrato-garantias")) {
    return {
      kind: "pdf" as const,
      typeLabel: "Contrato de garantías",
      summary:
        "Respaldo formal firmado para desembolso por adelantado sujeto a cumplimiento de entregables.",
    };
  }
  if (lower.includes("factura")) {
    return {
      kind: "pdf" as const,
      typeLabel: "Factura de compra",
      summary:
        "Soporte contable emitido por el proveedor con NIT, fecha y detalle de compra.",
    };
  }
  if (lower.includes("acta")) {
    return {
      kind: "pdf" as const,
      typeLabel: "Acta comunitaria",
      summary:
        "Registro firmado por líderes comunitarios y participantes validando la actividad.",
    };
  }
  return {
    kind: "pdf" as const,
    typeLabel: "Documento de soporte",
    summary:
      "Archivo adjunto cargado por la organización para auditoría de la fundación.",
  };
}

function matchReceiptToProject(
  receipt: EscrowReceipt,
  project: GroupedProject,
): boolean {
  const rTitle = normalizeText(receipt.projectTitle);
  const pTitle = normalizeText(project.title);
  const rOrg = normalizeText(receipt.recipientOrgCode.replace(/^#/, ""));
  const pOrg = normalizeText(project.orgCode.replace(/^#/, ""));
  const rCode = normalizeText(receipt.projectCode);
  const pCode = normalizeText(project.projectCode);

  if (rCode && pCode && rCode === pCode) return true;
  if (rOrg && pOrg && rOrg === pOrg) return true;
  if (rTitle && pTitle && (rTitle.includes(pTitle) || pTitle.includes(rTitle))) {
    return true;
  }
  return false;
}

export default function EvidenciasPage() {
  const { evidences, campaigns, decideEvidence } = useFoundationStore();

  // Receipts state from Trustless Work backend
  const [receipts, setReceipts] = useState<EscrowReceipt[]>([]);
  const [loadingReceipts, setLoadingReceipts] = useState(true);

  // Section 2 filters (Projects table)
  const [projectSearch, setProjectSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState<ProjectFilter>("todos");

  // Section 2 Modal (Project milestones, evidences & Trustless Work disbursement)
  const [activeProjectKey, setActiveProjectKey] = useState<string | null>(null);
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string | null>(
    null,
  );
  const [selectedAttachment, setSelectedAttachment] = useState<string | null>(
    null,
  );
  const [confirmingDisburseId, setConfirmingDisburseId] = useState<
    string | null
  >(null);

  // Section 3 (Receipts by project table & modal)
  const [receiptSearch, setReceiptSearch] = useState("");
  const [receiptsModalProjectKey, setReceiptsModalProjectKey] = useState<
    string | null
  >(null);
  const [selectedReceiptDoc, setSelectedReceiptDoc] =
    useState<EscrowReceipt | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement | null>(null);

  const loadReceipts = useCallback(async () => {
    setLoadingReceipts(true);
    try {
      const res = await fetch("/api/receipts", { cache: "no-store" });
      const json = (await res.json()) as { receipts?: EscrowReceipt[] };
      if (res.ok && Array.isArray(json.receipts)) {
        setReceipts(json.receipts);
      }
    } catch {
      // keep previous receipts
    } finally {
      setLoadingReceipts(false);
    }
  }, []);

  useEffect(() => {
    void loadReceipts();
  }, [loadReceipts]);

  // Agrupar campañas y evidencias por Proyecto
  const groupedProjects = useMemo<GroupedProject[]>(() => {
    const map = new Map<string, GroupedProject>();

    campaigns.forEach((camp: CampaignProposal, idx: number) => {
      const key = normalizeText(camp.title);
      const matchingEvidences = evidences.filter(
        (ev) =>
          normalizeText(ev.campaignTitle) === key ||
          normalizeText(ev.organization) === normalizeText(camp.organization),
      );

      const milestones: ProjectMilestoneRow[] = camp.milestones.map((m, i) => {
        const matchedEv =
          matchingEvidences.find((ev) =>
            normalizeText(ev.milestoneLabel).includes(`hito ${i + 1}`),
          ) ??
          matchingEvidences.find(
            (ev) =>
              normalizeText(ev.milestoneLabel) === normalizeText(m.title),
          );
        return {
          id: m.id,
          order: i + 1,
          title: m.title,
          deliverable: m.deliverable,
          amountCop: m.amountCop,
          deadline: m.deadline,
          evidence: matchedEv,
        };
      });

      const pendingCount = milestones.filter(
        (m) => m.evidence?.status === "pendiente",
      ).length;
      const approvedCount = milestones.filter(
        (m) => m.evidence?.status === "aprobada",
      ).length;
      const correctionCount = milestones.filter(
        (m) => m.evidence?.status === "correccion",
      ).length;

      const releasedCop = milestones.reduce(
        (sum, m) =>
          sum + (m.evidence?.status === "aprobada" ? m.amountCop : 0),
        0,
      );
      const pendingCop = Math.max(0, camp.totalGoalCop - releasedCop);

      map.set(key, {
        key,
        projectCode: camp.id.toUpperCase(),
        orgCode: camp.orgCode || `RNV-2026-${String(20 + idx).padStart(3, "0")}`,
        organization: camp.organization,
        title: camp.title,
        territory: camp.territory,
        totalGoalCop: camp.totalGoalCop,
        milestones,
        pendingCount,
        approvedCount,
        correctionCount,
        releasedCop,
        pendingCop,
      });
    });

    // Incluir cualquier evidencia cuyo proyecto no esté listado en campaigns
    for (const ev of evidences) {
      const key = normalizeText(ev.campaignTitle);
      if (map.has(key)) continue;

      const siblingEvs = evidences.filter(
        (other) => normalizeText(other.campaignTitle) === key,
      );
      const milestones: ProjectMilestoneRow[] = siblingEvs.map((item, idx) => ({
        id: item.id,
        order: idx + 1,
        title: item.milestoneLabel,
        deliverable: item.attachments.join(", "),
        amountCop: item.amountToReleaseCop,
        evidence: item,
      }));
      const totalGoalCop = milestones.reduce((s, m) => s + m.amountCop, 0);
      const releasedCop = milestones.reduce(
        (s, m) => s + (m.evidence?.status === "aprobada" ? m.amountCop : 0),
        0,
      );

      map.set(key, {
        key,
        projectCode: `PRY-${ev.id.toUpperCase()}`,
        orgCode: "RNV-2026-014",
        organization: ev.organization,
        title: ev.campaignTitle,
        territory: "Atlántico",
        totalGoalCop,
        milestones,
        pendingCount: milestones.filter(
          (m) => m.evidence?.status === "pendiente",
        ).length,
        approvedCount: milestones.filter(
          (m) => m.evidence?.status === "aprobada",
        ).length,
        correctionCount: milestones.filter(
          (m) => m.evidence?.status === "correccion",
        ).length,
        releasedCop,
        pendingCop: Math.max(0, totalGoalCop - releasedCop),
      });
    }

    return Array.from(map.values());
  }, [campaigns, evidences]);

  const filteredProjects = useMemo(() => {
    const q = normalizeText(projectSearch.trim());
    return groupedProjects.filter((proj) => {
      if (projectFilter === "pendiente" && proj.pendingCount === 0) return false;
      if (projectFilter === "correccion" && proj.correctionCount === 0)
        return false;
      if (
        projectFilter === "al_dia" &&
        (proj.pendingCount > 0 || proj.correctionCount > 0)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        normalizeText(proj.title).includes(q) ||
        normalizeText(proj.organization).includes(q) ||
        normalizeText(proj.territory).includes(q)
      );
    });
  }, [groupedProjects, projectSearch, projectFilter]);

  const projectsWithReceipts = useMemo(() => {
    const q = normalizeText(receiptSearch.trim());
    const rows = groupedProjects.map((proj) => {
      const matched = receipts.filter((r) => matchReceiptToProject(r, proj));
      const totalUsdc = matched
        .filter((r) => r.action === "release" || r.action === "fund")
        .reduce((s, r) => s + r.amountUsdc, 0);
      const totalCop = matched
        .filter((r) => r.action === "release" || r.action === "fund")
        .reduce((s, r) => s + r.amountCop, 0);
      return {
        project: proj,
        receipts: matched,
        totalUsdc,
        totalCop,
        latest: matched[0] ?? null,
      };
    });

    if (!q) return rows;
    return rows.filter(
      (row) =>
        normalizeText(row.project.title).includes(q) ||
        normalizeText(row.project.organization).includes(q) ||
        row.receipts.some((r) => normalizeText(r.contractId).includes(q)),
    );
  }, [groupedProjects, receipts, receiptSearch]);

  const unmatchedReceipts = useMemo(() => {
    return receipts.filter(
      (r) => !groupedProjects.some((proj) => matchReceiptToProject(r, proj)),
    );
  }, [receipts, groupedProjects]);

  const activeProject =
    groupedProjects.find((p) => p.key === activeProjectKey) ?? null;

  const activeMilestone =
    activeProject?.milestones.find((m) => m.id === selectedMilestoneId) ??
    activeProject?.milestones.find((m) => Boolean(m.evidence)) ??
    activeProject?.milestones[0] ??
    null;

  const activeEvidence = activeMilestone?.evidence ?? null;
  const activeAttachment =
    selectedAttachment ?? activeEvidence?.attachments[0] ?? null;
  const activeMeta = activeAttachment
    ? getAttachmentMeta(activeAttachment)
    : null;

  const receiptsModalRow =
    projectsWithReceipts.find((r) => r.project.key === receiptsModalProjectKey) ??
    null;

  const openProjectModal = (proj: GroupedProject) => {
    setActiveProjectKey(proj.key);
    const firstWithEvidence =
      proj.milestones.find((m) => m.evidence?.status === "pendiente") ??
      proj.milestones.find((m) => Boolean(m.evidence)) ??
      proj.milestones[0];
    setSelectedMilestoneId(firstWithEvidence?.id ?? null);
    setSelectedAttachment(firstWithEvidence?.evidence?.attachments[0] ?? null);
    setConfirmingDisburseId(null);
  };

  const closeProjectModal = () => {
    setActiveProjectKey(null);
    setSelectedMilestoneId(null);
    setSelectedAttachment(null);
    setConfirmingDisburseId(null);
  };

  useEffect(() => {
    if (!activeProjectKey && !receiptsModalProjectKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveProjectKey(null);
        setReceiptsModalProjectKey(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeProjectKey, receiptsModalProjectKey]);

  const handleDecision = (
    evidenceId: string,
    nextStatus: "aprobada" | "correccion",
  ) => {
    decideEvidence(evidenceId, nextStatus);
    setConfirmingDisburseId(null);
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-6xl w-full min-w-0 mx-auto px-gutter-md sm:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Encabezado */}
      <section className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs max-w-2xl">
          <span className="inline-flex items-center self-start rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-md py-1 font-label text-label-sm">
            Etapas 4 y 5 · Pagos, custodia y comprobantes
          </span>
          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-light-primary">
            Gestión de pagos y desembolsos
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Administra las credenciales de Fundación Reciclando Sonrisas, revisa
            los hitos y evidencias de cada proyecto y consulta los comprobantes
            verificables de Trustless Work.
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

      {/* SECCIÓN 1: Cuenta de Fundación Reciclando Sonrisas (Credenciales y Contraseña) */}
      <section
        aria-labelledby="pagos-seccion-cuenta"
        className="rounded-xl bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-light-outline-variant pb-gutter-sm">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-light-primary-container text-light-primary font-mono text-label-sm font-semibold flex items-center justify-center shrink-0">
              01
            </span>
            <div className="flex flex-col">
              <h2
                id="pagos-seccion-cuenta"
                className="font-headline text-title-lg text-light-primary"
              >
                Cuenta de Fundación Reciclando Sonrisas
              </h2>
              <p className="font-body text-label-sm text-light-on-surface-variant">
                Conecta la wallet operativa, habilita el activo USDC y gestiona
                la contraseña requerida para autorizar consignaciones y
                desembolsos.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-light-secondary-container text-light-primary px-3 py-1 font-label text-label-sm">
            <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Credenciales y seguridad</span>
          </span>
        </div>

        <WalletStatusBar />
        <FoundationSecurityBanner />
      </section>

      {/* SECCIÓN 2: Proyectos — Revisión de hitos, evidencias y desembolsos */}
      <section
        aria-labelledby="pagos-seccion-proyectos"
        className="flex flex-col gap-gutter-md"
      >
        <div className="flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-light-primary-container text-light-primary font-mono text-label-sm font-semibold flex items-center justify-center shrink-0">
              02
            </span>
            <div className="flex flex-col">
              <h2
                id="pagos-seccion-proyectos"
                className="font-headline text-title-lg text-light-primary"
              >
                Proyectos, revisión de hitos y desembolsos
              </h2>
              <p className="font-body text-label-sm text-light-on-surface-variant">
                Selecciona un proyecto para revisar todos sus hitos, auditar sus
                evidencias y autorizar desembolsos en Trustless Work.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container border border-light-outline-variant px-3 py-1 font-label text-label-sm text-light-on-surface-variant">
            <FolderKanban className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
            <span>{filteredProjects.length} proyectos</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="relative w-full sm:max-w-sm">
            <Search
              className="w-4 h-4 text-light-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              name="search-projects-payments"
              autoComplete="off"
              value={projectSearch}
              onChange={(e) => setProjectSearch(e.target.value)}
              placeholder="Buscar proyecto u organización..."
              aria-label="Buscar proyecto u organización"
              className="w-full rounded-full border border-light-outline-variant bg-light-surface pl-10 pr-9 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary-container"
            />
            {projectSearch && (
              <button
                type="button"
                onClick={() => setProjectSearch("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filtrar proyectos por estado de revisión"
            className="flex flex-wrap items-center gap-gutter-xs"
          >
            {(
              [
                { id: "todos", label: "Todos" },
                { id: "pendiente", label: "Con hitos por revisar" },
                { id: "al_dia", label: "Al día" },
                { id: "correccion", label: "En corrección" },
              ] as const
            ).map((opt) => {
              const active = projectFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setProjectFilter(opt.id)}
                  aria-pressed={active}
                  className={`min-h-[38px] rounded-full px-3.5 py-1.5 font-label text-label-sm transition-colors cursor-pointer ${
                    active
                      ? "bg-light-primary text-light-on-primary"
                      : "bg-light-surface border border-light-outline-variant text-light-on-surface-variant hover:bg-light-secondary-container"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg bg-light-surface border border-light-outline-variant overflow-hidden">
          <div className="overflow-x-auto scrollbar-minimal">
            <table className="w-full min-w-[920px] table-fixed text-left border-collapse">
              <colgroup>
                <col className="w-[34%]" />
                <col className="w-[18%]" />
                <col className="w-[16%]" />
                <col className="w-[14%]" />
                <col className="w-[18%]" />
              </colgroup>
              <thead>
                <tr className="bg-light-surface-container border-b border-light-outline-variant">
                  <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface">
                    Proyecto y organización
                  </th>
                  <th
                    className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                  >
                    Hitos
                  </th>
                  <th
                    className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                  >
                    Presupuesto
                  </th>
                  <th
                    className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                  >
                    Estado
                  </th>
                  <th
                    className={`px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                  >
                    Revisión y pago
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filteredProjects.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-gutter-lg py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                    >
                      No se encontraron proyectos con ese filtro.
                    </td>
                  </tr>
                )}
                {filteredProjects.map((proj, idx) => (
                  <tr
                    key={proj.key}
                    className={
                      idx % 2 === 0
                        ? "bg-light-surface"
                        : "bg-light-surface-container-low"
                    }
                  >
                    <td className="px-gutter-lg py-gutter-md">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-title text-body-md font-semibold text-light-on-surface">
                          {proj.title}
                        </span>
                        <span className="font-label text-label-sm text-light-secondary">
                          {proj.organization} · {proj.territory}
                        </span>
                      </div>
                    </td>
                    <td
                      className={`px-gutter-md py-gutter-md text-center ${COL_DIVIDER_TD}`}
                    >
                      <div className="flex flex-col items-center gap-1">
                        <span className="inline-flex items-center justify-center rounded-full bg-light-surface-container border border-light-outline-variant px-3 py-0.5 font-mono text-label-sm font-semibold text-light-primary tabular-nums">
                          {proj.approvedCount}/{proj.milestones.length} liberados
                        </span>
                        {proj.pendingCount > 0 && (
                          <span className="font-label text-[12px] text-light-secondary">
                            {proj.pendingCount} por revisar
                          </span>
                        )}
                      </div>
                    </td>
                    <td
                      className={`px-gutter-md py-gutter-md text-center ${COL_DIVIDER_TD}`}
                    >
                      <div className="flex flex-col items-center">
                        <span className="font-mono text-mono-md font-semibold text-light-primary tabular-nums">
                          {formatCop(proj.totalGoalCop)}
                        </span>
                        <span className="font-label text-[12px] text-light-on-surface-variant tabular-nums">
                          Liberado: {formatCop(proj.releasedCop)}
                        </span>
                      </div>
                    </td>
                    <td
                      className={`px-gutter-md py-gutter-md text-center ${COL_DIVIDER_TD}`}
                    >
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-label text-label-sm ${
                          proj.pendingCount > 0
                            ? "bg-light-surface-container text-light-primary border border-light-outline-variant"
                            : proj.correctionCount > 0
                              ? "bg-light-error-container text-light-on-error-container"
                              : "bg-light-primary-container text-light-on-primary-container"
                        }`}
                      >
                        {proj.pendingCount === 0 &&
                          proj.correctionCount === 0 && (
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-light-primary"
                              aria-hidden="true"
                            />
                          )}
                        {proj.pendingCount > 0
                          ? "Pendiente revisión"
                          : proj.correctionCount > 0
                            ? "En corrección"
                            : "Al día"}
                      </span>
                    </td>
                    <td
                      className={`px-gutter-lg py-gutter-md text-center ${COL_DIVIDER_TD}`}
                    >
                      <button
                        type="button"
                        onClick={() => openProjectModal(proj)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-sm hover:bg-light-secondary transition-colors cursor-pointer"
                      >
                        <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Revisar hitos</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECCIÓN 3: Comprobantes de pago por proyecto e hito */}
      <section
        id="comprobantes-trustless-work"
        aria-labelledby="pagos-seccion-comprobantes"
        className="flex flex-col gap-gutter-md"
      >
        <div className="flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-light-primary-container text-light-primary font-mono text-label-sm font-semibold flex items-center justify-center shrink-0">
              03
            </span>
            <div className="flex flex-col">
              <h2
                id="pagos-seccion-comprobantes"
                className="font-headline text-title-lg text-light-primary"
              >
                Comprobantes de pago por proyecto e hito
              </h2>
              <p className="font-body text-label-sm text-light-on-surface-variant">
                Consulta los comprobantes oficiales generados en Trustless Work
                para cada hito. Estos mismos comprobantes están disponibles para
                cada micro-fundación en Mis proyectos.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadReceipts()}
            className="inline-flex items-center gap-1.5 rounded-full border border-light-outline bg-light-surface text-light-primary px-3.5 py-1.5 font-label text-label-sm hover:bg-light-secondary-container cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loadingReceipts ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Actualizar ({receipts.length})</span>
          </button>
        </div>

        <div className="relative w-full sm:max-w-sm">
          <Search
            className="w-4 h-4 text-light-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            name="search-project-receipts"
            autoComplete="off"
            value={receiptSearch}
            onChange={(e) => setReceiptSearch(e.target.value)}
            placeholder="Buscar proyecto o Contract ID..."
            aria-label="Buscar proyecto o Contract ID"
            className="w-full rounded-full border border-light-outline-variant bg-light-surface pl-10 pr-9 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary-container"
          />
          {receiptSearch && (
            <button
              type="button"
              onClick={() => setReceiptSearch("")}
              aria-label="Limpiar búsqueda de comprobantes"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="rounded-lg bg-light-surface border border-light-outline-variant overflow-hidden">
          <div className="overflow-x-auto scrollbar-minimal">
            <table className="w-full min-w-[920px] table-fixed text-left border-collapse">
              <colgroup>
                <col className="w-[34%]" />
                <col className="w-[18%]" />
                <col className="w-[16%]" />
                <col className="w-[14%]" />
                <col className="w-[18%]" />
              </colgroup>
              <thead>
                <tr className="bg-light-surface-container border-b border-light-outline-variant">
                  <th className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface">
                    Proyecto y organización
                  </th>
                  <th
                    className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                  >
                    Comprobantes registrados
                  </th>
                  <th
                    className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                  >
                    Monto verificado
                  </th>
                  <th
                    className={`px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                  >
                    Contrato activo
                  </th>
                  <th
                    className={`px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface text-center ${COL_DIVIDER_TH}`}
                  >
                    Comprobantes
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {projectsWithReceipts.map((row, idx) => (
                  <tr
                    key={row.project.key}
                    className={
                      idx % 2 === 0
                        ? "bg-light-surface"
                        : "bg-light-surface-container-low"
                    }
                  >
                    <td className="px-gutter-lg py-gutter-md">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-title text-body-md font-semibold text-light-on-surface">
                          {row.project.title}
                        </span>
                        <span className="font-label text-label-sm text-light-secondary">
                          {row.project.organization} ({row.project.orgCode})
                        </span>
                      </div>
                    </td>
                    <td
                      className={`px-gutter-md py-gutter-md text-center ${COL_DIVIDER_TD}`}
                    >
                      <span
                        className={`inline-flex items-center justify-center rounded-full px-3 py-0.5 font-mono text-label-sm tabular-nums ${
                          row.receipts.length > 0
                            ? "bg-light-primary-container text-light-on-primary-container"
                            : "bg-light-surface-container border border-light-outline-variant text-light-on-surface-variant"
                        }`}
                      >
                        {row.receipts.length}{" "}
                        {row.receipts.length === 1
                          ? "comprobante"
                          : "comprobantes"}
                      </span>
                    </td>
                    <td
                      className={`px-gutter-md py-gutter-md text-center font-mono tabular-nums ${COL_DIVIDER_TD}`}
                    >
                      <div className="flex flex-col items-center">
                        <span className="text-mono-md font-semibold text-light-primary">
                          {row.totalUsdc > 0
                            ? formatUsdc(row.totalUsdc)
                            : formatCop(row.project.releasedCop)}
                        </span>
                        {row.totalCop > 0 && (
                          <span className="text-[12px] text-light-on-surface-variant">
                            ≈ {formatCop(row.totalCop)} COP
                          </span>
                        )}
                      </div>
                    </td>
                    <td
                      className={`px-gutter-md py-gutter-md text-center font-mono text-[12px] ${COL_DIVIDER_TD}`}
                    >
                      {row.latest?.contractId ? (
                        <a
                          href={stellarExpertContractUrl(row.latest.contractId)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-light-primary underline"
                        >
                          <span>
                            {shortenStellarKey(row.latest.contractId, 4, 4)}
                          </span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-light-on-surface-variant">
                          Sin contrato
                        </span>
                      )}
                    </td>
                    <td
                      className={`px-gutter-lg py-gutter-md text-center ${COL_DIVIDER_TD}`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setReceiptsModalProjectKey(row.project.key)
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-light-outline bg-light-surface text-light-primary px-4 py-2 font-label text-label-sm hover:bg-light-secondary-container transition-colors cursor-pointer"
                      >
                        <ReceiptText
                          className="w-4 h-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Ver comprobantes</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Comprobantes adicionales registrados directamente desde contratos */}
        {unmatchedReceipts.length > 0 && (
          <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-2">
            <span className="font-label text-label-sm text-light-primary">
              Otros comprobantes Trustless Work registrados (
              {unmatchedReceipts.length})
            </span>
            <div className="flex flex-col gap-2">
              {unmatchedReceipts.map((r) => (
                <div
                  key={r.id}
                  className="rounded-md bg-light-surface border border-light-outline-variant p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex flex-col">
                    <span className="font-title text-label-lg font-semibold text-light-on-surface">
                      {r.projectTitle}{" "}
                      {r.milestoneTitle ? `· ${r.milestoneTitle}` : ""}
                    </span>
                    <span className="font-mono text-[12px] text-light-on-surface-variant">
                      {RECEIPT_ACTION_LABEL[r.action].label} ·{" "}
                      {formatUsdc(r.amountUsdc)} · Contrato{" "}
                      {shortenStellarKey(r.contractId, 5, 5)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedReceiptDoc(r)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-3.5 py-1.5 font-label text-[12px] hover:bg-light-secondary cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ver documento</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* MODAL SECCIÓN 2: Revisar hitos, evidencias y desembolsos del proyecto */}
      {activeProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-project-milestones-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeProjectModal();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/45 p-gutter-md overflow-hidden"
        >
          <div
            ref={dialogRef}
            className="w-full max-w-5xl max-h-[92vh] overflow-y-auto overscroll-contain scrollbar-minimal rounded-xl bg-light-surface border border-light-outline-variant shadow-[0_12px_36px_rgba(15,31,24,0.2)] p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg"
          >
            <div className="flex items-start justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-secondary">
                  {activeProject.organization} ({activeProject.orgCode}) · Meta:{" "}
                  <span className="font-mono">
                    {formatCop(activeProject.totalGoalCop)}
                  </span>
                </span>
                <h2
                  id="modal-project-milestones-title"
                  className="font-headline text-headline-md text-light-primary"
                >
                  Hitos y evidencias — {activeProject.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeProjectModal}
                aria-label="Cerrar revisión de hitos"
                className="w-10 h-10 shrink-0 rounded-full border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Selector de hitos del proyecto */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg">
              <div className="md:col-span-5 flex flex-col gap-2">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Hitos del proyecto ({activeProject.milestones.length})
                </span>
                {activeProject.milestones.map((ms) => {
                  const isSelected = activeMilestone?.id === ms.id;
                  const evStatus = ms.evidence?.status;
                  return (
                    <button
                      key={ms.id}
                      type="button"
                      onClick={() => {
                        setSelectedMilestoneId(ms.id);
                        setSelectedAttachment(
                          ms.evidence?.attachments[0] ?? null,
                        );
                        setConfirmingDisburseId(null);
                      }}
                      className={`w-full rounded-lg border p-3 text-left flex flex-col gap-1.5 transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-light-primary-container/60 border-light-primary"
                          : "bg-light-surface-container-low border-light-outline-variant hover:bg-light-secondary-container/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[12px] font-semibold text-light-primary">
                          Hito {ms.order} · {formatCop(ms.amountCop)}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-label text-[11px] ${
                            evStatus === "aprobada"
                              ? "bg-light-primary-container text-light-on-primary-container"
                              : evStatus === "correccion"
                                ? "bg-light-error-container text-light-on-error-container"
                                : evStatus === "pendiente"
                                  ? "bg-light-surface border border-light-primary text-light-primary"
                                  : "bg-light-surface-container text-light-on-surface-variant"
                          }`}
                        >
                          {evStatus === "aprobada"
                            ? "Desembolsado"
                            : evStatus === "correccion"
                              ? "En corrección"
                              : evStatus === "pendiente"
                                ? "Evidencia por revisar"
                                : "Sin evidencia aún"}
                        </span>
                      </div>
                      <span className="font-title text-label-lg font-semibold text-light-on-surface">
                        {ms.title}
                      </span>
                      <span className="font-body text-[12px] text-light-on-surface-variant">
                        Entregable: {ms.deliverable}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Visor de evidencias y decisión del hito seleccionado */}
              <div className="md:col-span-7 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-md">
                {activeMilestone && activeEvidence ? (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-light-outline-variant pb-gutter-sm">
                      <div>
                        <span className="font-label text-[12px] text-light-secondary">
                          Evidencia cargada el {activeEvidence.submittedAt}
                        </span>
                        <h3 className="font-title text-title-lg text-light-primary">
                          {activeMilestone.title}
                        </h3>
                      </div>
                      <span className="font-mono text-title-lg font-semibold text-light-primary tabular-nums">
                        {formatCop(activeEvidence.amountToReleaseCop)}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {activeEvidence.attachments.map((file) => {
                        const meta = getAttachmentMeta(file);
                        const selected = activeAttachment === file;
                        return (
                          <button
                            key={file}
                            type="button"
                            onClick={() => setSelectedAttachment(file)}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[12px] cursor-pointer ${
                              selected
                                ? "bg-light-primary text-light-on-primary border-light-primary"
                                : "bg-light-surface border-light-outline-variant text-light-on-surface hover:bg-light-secondary-container"
                            }`}
                          >
                            {meta.kind === "image" ? (
                              <FileImage className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{file}</span>
                          </button>
                        );
                      })}
                    </div>

                    {activeAttachment && activeMeta && (
                      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-label text-label-sm font-semibold text-light-primary">
                            {activeMeta.typeLabel}
                          </span>
                          <span className="font-mono text-[12px] text-light-on-surface-variant">
                            {activeAttachment}
                          </span>
                        </div>
                        <p className="font-body text-label-sm text-light-on-surface-variant">
                          {activeMeta.summary}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-light-outline-variant">
                      {confirmingDisburseId === activeEvidence.id ? (
                        <div className="rounded-full bg-light-primary-container px-4 py-1.5 flex items-center gap-2">
                          <span className="font-label text-label-sm text-light-on-primary-container">
                            ¿Aprobar evidencia del hito?
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleDecision(activeEvidence.id, "aprobada")
                            }
                            className="rounded-full bg-light-primary text-light-on-primary px-3 py-1 font-label text-label-sm hover:bg-light-secondary cursor-pointer"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmingDisburseId(null)}
                            className="rounded-full border border-light-outline bg-light-surface text-light-primary px-3 py-1 font-label text-label-sm cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={activeEvidence.status === "aprobada"}
                            onClick={() =>
                              handleDecision(activeEvidence.id, "correccion")
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border border-light-outline bg-light-surface text-light-primary px-4 py-2 font-label text-label-sm hover:bg-light-surface-container disabled:opacity-50 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Solicitar corrección</span>
                          </button>
                          <button
                            type="button"
                            disabled={activeEvidence.status === "aprobada"}
                            onClick={() =>
                              setConfirmingDisburseId(activeEvidence.id)
                            }
                            className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-sm hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {activeEvidence.status === "aprobada"
                                ? "Evidencia aprobada"
                                : "Aprobar evidencia"}
                            </span>
                          </button>
                        </>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="py-gutter-xl text-center flex flex-col items-center gap-2">
                    <FileText
                      className="w-7 h-7 text-light-outline"
                      aria-hidden="true"
                    />
                    <p className="font-label text-label-lg text-light-on-surface">
                      {activeMilestone?.title}
                    </p>
                    <p className="font-body text-label-sm text-light-on-surface-variant max-w-md">
                      La micro-fundación aún no ha cargado documentos de soporte
                      para este hito. Entregable esperado:{" "}
                      {activeMilestone?.deliverable}.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Operación real Trustless Work para este proyecto */}
            <TrustlessWorkEscrowPanel
              mode="fundacion"
              hideAccountHeader
              showReceipts={false}
              defaultTitle={activeProject.title}
              defaultEngagementId={activeProject.projectCode}
              defaultGoalCop={activeProject.totalGoalCop}
              recipientOrgCode={activeProject.orgCode}
              recipientOrgName={activeProject.organization}
              onTransactionSuccess={() => void loadReceipts()}
            />
          </div>
        </div>
      )}

      {/* MODAL SECCIÓN 3: Comprobantes por hito del proyecto */}
      {receiptsModalRow && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-project-receipts-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReceiptsModalProjectKey(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/45 p-gutter-md overflow-hidden"
        >
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto overscroll-contain scrollbar-minimal rounded-xl bg-light-surface border border-light-outline-variant shadow-[0_12px_36px_rgba(15,31,24,0.2)] p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex items-start justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
              <div className="flex flex-col gap-1">
                <span className="inline-flex self-start items-center gap-1.5 rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-0.5 font-label text-label-sm">
                  <ReceiptText className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
                  <span>Comprobantes oficiales · Trustless Work</span>
                </span>
                <h2
                  id="modal-project-receipts-title"
                  className="font-headline text-headline-md text-light-primary"
                >
                  {receiptsModalRow.project.title}
                </h2>
                <span className="font-label text-label-sm text-light-secondary">
                  {receiptsModalRow.project.organization} (
                  {receiptsModalRow.project.orgCode})
                </span>
              </div>
              <div className="no-print flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const esc = (s: string) =>
                      s
                        .replace(/&/g, "&amp;")
                        .replace(/</g, "&lt;")
                        .replace(/>/g, "&gt;");
                    const rowsHtml = receiptsModalRow.project.milestones
                      .map((ms) => {
                        const list = receiptsModalRow.receipts.filter(
                          (r) => r.milestoneIndex === ms.order - 1,
                        );
                        const detail =
                          list.length > 0
                            ? list
                                .map(
                                  (r) =>
                                    `${RECEIPT_ACTION_LABEL[r.action].label} (${formatUsdc(r.amountUsdc)}) · ${formatDateTime(r.createdAt)}${r.txHash ? ` · Tx ${shortenStellarKey(r.txHash, 6, 5)}` : ""}`,
                                )
                                .join("<br/>")
                            : "Sin comprobante registrado aún";
                        return `<tr><td><strong>Hito ${ms.order}</strong></td><td>${esc(ms.title)}</td><td style="text-align:right;font-family:monospace">${esc(formatCop(ms.amountCop))}</td><td>${detail}</td></tr>`;
                      })
                      .join("");
                    const sealUrl = `${window.location.origin}/images/sello-renova.jpg`;
                    printHtmlDocument(`<!doctype html><html lang="es"><head><meta charset="utf-8"/><title>Comprobantes ${esc(receiptsModalRow.project.title)}</title><style>@page{size:A4 portrait;margin:14mm;}body{font-family:sans-serif;color:#0f1f18;margin:0;font-size:12px;}h1{color:#1d4e35;font-size:18px;margin:4px 0;}table{width:100%;border-collapse:collapse;margin-top:12px;}th,td{border:1px solid #c0c9c1;padding:6px 8px;text-align:left;vertical-align:top;}th{background:#f6f4df;}</style></head><body><div style="border-bottom:2px solid #1d4e35;padding-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:12px;"><div><div style="font-size:11px;color:#006c49;font-weight:700;">FUNDACIÓN RECICLANDO SONRISAS · PROGRAMA RENOVA</div><h1>Comprobantes por hito — ${esc(receiptsModalRow.project.title)}</h1><div>${esc(receiptsModalRow.project.organization)} (${esc(receiptsModalRow.project.orgCode)})</div></div><img src="${esc(sealUrl)}" alt="Sello RENOVA" style="width:60px;height:60px;border-radius:50%;object-fit:cover;border:2px solid #8cb87e;flex-shrink:0;"/></div><table><thead><tr><th>Hito</th><th>Descripción</th><th>Monto</th><th>Comprobantes Trustless Work</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-3.5 py-1.5 font-label text-label-sm hover:bg-light-secondary cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Imprimir / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptsModalProjectKey(null)}
                  aria-label="Cerrar comprobantes del proyecto"
                  className="w-9 h-9 rounded-full border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Comprobantes agrupados por cada hito del proyecto */}
            <div className="flex flex-col gap-gutter-md">
              {receiptsModalRow.project.milestones.map((ms) => {
                const msReceipts = receiptsModalRow.receipts.filter(
                  (r) => r.milestoneIndex === ms.order - 1,
                );
                return (
                  <div
                    key={ms.id}
                    className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-light-primary-container text-light-on-primary-container px-2.5 py-0.5 font-mono text-[12px]">
                          Hito {ms.order}
                        </span>
                        <span className="font-title text-label-lg font-semibold text-light-on-surface">
                          {ms.title}
                        </span>
                      </div>
                      <span className="font-mono text-label-lg text-light-primary tabular-nums">
                        {formatCop(ms.amountCop)}
                      </span>
                    </div>

                    {msReceipts.length === 0 ? (
                      <p className="font-body text-label-sm text-light-on-surface-variant">
                        Sin comprobante Trustless Work registrado para este hito
                        todavía.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {msReceipts.map((r) => (
                          <div
                            key={r.id}
                            className="rounded-md bg-light-surface border border-light-outline-variant p-3 flex flex-col gap-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={`rounded-full px-2.5 py-0.5 font-label text-[12px] ${RECEIPT_ACTION_LABEL[r.action].pill}`}
                              >
                                {RECEIPT_ACTION_LABEL[r.action].label}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[12px] text-light-on-surface-variant">
                                  {formatDateTime(r.createdAt)} ·{" "}
                                  <strong className="text-light-primary">
                                    {formatUsdc(r.amountUsdc)}
                                  </strong>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setSelectedReceiptDoc(r)}
                                  className="no-print inline-flex items-center gap-1 rounded-full bg-light-primary text-light-on-primary px-3 py-1 font-label text-[12px] hover:bg-light-secondary cursor-pointer"
                                >
                                  <FileText className="w-3 h-3" aria-hidden="true" />
                                  <span>Ver documento</span>
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[12px] font-mono">
                              <div className="flex items-center justify-between gap-1 rounded bg-light-surface-container-low px-2.5 py-1.5">
                                <span className="truncate">
                                  Contrato: {shortenStellarKey(r.contractId, 6, 5)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopy(`c-${r.id}`, r.contractId)
                                  }
                                  className="no-print cursor-pointer text-light-primary"
                                  aria-label="Copiar Contract ID"
                                >
                                  {copiedField === `c-${r.id}` ? (
                                    <Check className="w-3.5 h-3.5" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>

                              {r.txHash && (
                                <div className="flex items-center justify-between gap-1 rounded bg-light-surface-container-low px-2.5 py-1.5">
                                  <span className="truncate">
                                    Tx: {shortenStellarKey(r.txHash, 6, 5)}
                                  </span>
                                  <a
                                    href={stellarExpertTxUrl(r.txHash)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-light-primary underline shrink-0"
                                  >
                                    <span>Stellar Expert</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                </div>
                              )}
                            </div>

                            {r.authorizedByPassword && (
                              <span className="inline-flex items-center gap-1 font-label text-[12px] text-light-secondary">
                                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>
                                  Autorizado con contraseña operativa de
                                  Fundación
                                </span>
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Comprobantes generales del proyecto (despliegue / consignación global) */}
              {receiptsModalRow.receipts.filter(
                (r) => r.milestoneIndex === undefined,
              ).length > 0 && (
                <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-2">
                  <span className="font-label text-label-sm font-semibold text-light-primary">
                    Operaciones generales del contrato (Despliegue y
                    consignaciones)
                  </span>
                  {receiptsModalRow.receipts
                    .filter((r) => r.milestoneIndex === undefined)
                    .map((r) => (
                      <div
                        key={r.id}
                        className="rounded-md bg-light-surface border border-light-outline-variant p-3 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex flex-col gap-0.5">
                          <span className="font-label text-label-sm text-light-on-surface">
                            {RECEIPT_ACTION_LABEL[r.action].label} ·{" "}
                            <span className="font-mono text-light-primary">
                              {formatUsdc(r.amountUsdc)}
                            </span>
                          </span>
                          <span className="font-mono text-[12px] text-light-on-surface-variant">
                            {formatDateTime(r.createdAt)} · Contrato{" "}
                            {shortenStellarKey(r.contractId, 6, 5)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedReceiptDoc(r)}
                          className="no-print inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-3.5 py-1.5 font-label text-[12px] hover:bg-light-secondary cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Ver documento</span>
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <HumanReadableReceiptModal
        receipt={selectedReceiptDoc}
        onClose={() => setSelectedReceiptDoc(null)}
      />
    </div>
  );
}
