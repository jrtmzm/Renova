"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  FileImage,
  FileText,
  Globe,
  HandHeart,
  Info,
  Leaf,
  Loader2,
  Lock,
  LockOpen,
  MapPin,
  ReceiptText,
  ShieldCheck,
  X,
} from "lucide-react";
import type { Campaign, EscrowReceipt, MilestoneStatus } from "@/lib/types";
import type {
  CampaignProposal,
  EvidenceSubmission,
  ProjectAccessType,
} from "@/data/fundacionMock";
import { copToUsdc, formatCop, formatUsdc } from "@/lib/privacy";
import { useStellarWallet } from "@/components/stellar/StellarWalletProvider";
import { WalletStatusBar } from "@/components/stellar/WalletStatusBar";
import { HumanReadableReceiptModal } from "@/components/stellar/HumanReadableReceiptModal";
import {
  shortenStellarKey,
  stellarExpertContractUrl,
  stellarExpertTxUrl,
} from "@/lib/trustlessWork";

type ProjectStatusLabel =
  | "En ejecución"
  | "Publicada"
  | "Por verificar"
  | "Finalizada";

interface ShowcaseMilestone {
  id: string;
  title: string;
  description: string;
  amountCop: number;
  status: MilestoneStatus;
  evidenceHash?: string;
  txHash?: string;
}

interface ApprovedEvidenceItem {
  id: string;
  milestoneLabel: string;
  submittedAt: string;
  attachments: string[];
  amountCop?: number;
  evidenceHash?: string;
  txHash?: string;
}

export interface ShowcaseProject {
  id: string;
  title: string;
  organization: string;
  territory: string;
  sealCode: string;
  summary: string;
  accessType: ProjectAccessType;
  participationInfo: string;
  imageUrl: string;
  goalCop: number;
  raisedCop: number;
  releasedCop: number;
  statusLabel: ProjectStatusLabel;
  escrowContractId?: string;
  milestones: ShowcaseMilestone[];
  approvedEvidences: ApprovedEvidenceItem[];
}

const AMOUNTS = [0, 50000, 100000, 250000, 500000];
const AUTO_SCROLL_SPEED_PX_PER_SEC = 38;
const RESUME_DELAY_MS = 2500;

const STATUS_PILL_CLASS: Record<ProjectStatusLabel, string> = {
  "En ejecución":
    "bg-light-primary-container text-light-on-primary-container",
  Publicada: "bg-light-surface-container-high text-light-primary",
  "Por verificar":
    "bg-light-surface-container text-light-on-surface border border-light-outline-variant",
  Finalizada: "bg-forest-green text-light-on-primary",
};

const MILESTONE_META: Record<
  MilestoneStatus,
  { label: string; badgeClass: string; icon: "done" | "review" | "pending" }
> = {
  RELEASED: {
    label: "Liberado",
    badgeClass: "bg-light-primary-container text-light-on-primary-container",
    icon: "done",
  },
  APPROVED: {
    label: "Aprobado",
    badgeClass: "bg-light-surface-container-high text-light-primary",
    icon: "done",
  },
  EVIDENCE_SUBMITTED: {
    label: "En revisión",
    badgeClass:
      "bg-light-surface-container text-light-on-surface border border-light-outline-variant",
    icon: "review",
  },
  DISPUTED: {
    label: "En disputa",
    badgeClass: "bg-light-error-container text-light-on-error-container",
    icon: "review",
  },
  PENDING: {
    label: "Pendiente",
    badgeClass:
      "bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant",
    icon: "pending",
  },
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function inferImageForTitle(title: string): string {
  const lower = normalizeText(title);
  if (lower.includes("tambor") || lower.includes("sonido")) {
    return "/images/projects/tambores-sonido.jpg";
  }
  if (
    lower.includes("cester") ||
    lower.includes("fibra") ||
    lower.includes("artesan")
  ) {
    return "/images/projects/cesteria-fibras.jpg";
  }
  if (lower.includes("mangle") || lower.includes("vivero")) {
    return "/images/projects/vivero-mangle.jpg";
  }
  if (lower.includes("escolar") || lower.includes("colegio")) {
    return "/images/projects/ruta-escolar-reciclaje.jpg";
  }
  return "/images/projects/estacion-acopio.jpg";
}

function inferAccessType(title: string): ProjectAccessType {
  const lower = normalizeText(title);
  if (
    lower.includes("escolar") ||
    lower.includes("colegio") ||
    lower.includes("capacitacion") ||
    lower.includes("taller de cesteria")
  ) {
    return "privado";
  }
  return "publico";
}

function collectApprovedEvidences(
  title: string,
  organization: string,
  milestones: ShowcaseMilestone[],
  evidences: EvidenceSubmission[],
  receipts: EscrowReceipt[],
): ApprovedEvidenceItem[] {
  const items: ApprovedEvidenceItem[] = [];
  const normTitle = normalizeText(title);
  const normOrg = normalizeText(organization);

  // 1. Evidencias aprobadas del repositorio de Fundación
  for (const ev of evidences) {
    if (ev.status !== "aprobada") continue;
    const evTitle = normalizeText(ev.campaignTitle);
    const evOrg = normalizeText(ev.organization);
    if (
      evTitle.includes(normTitle) ||
      normTitle.includes(evTitle) ||
      evOrg === normOrg
    ) {
      items.push({
        id: `ev-${ev.id}`,
        milestoneLabel: ev.milestoneLabel,
        submittedAt: ev.submittedAt,
        attachments: ev.attachments,
        amountCop: ev.amountToReleaseCop,
      });
    }
  }

  // 2. Hitos liberados o aprobados directamente en la campaña (con hash / txHash real)
  for (const m of milestones) {
    if (m.status !== "RELEASED" && m.status !== "APPROVED") continue;
    const alreadyListed = items.some((it) =>
      normalizeText(it.milestoneLabel).includes(
        normalizeText(m.title.split("·")[0] || m.title),
      ),
    );
    if (!alreadyListed) {
      items.push({
        id: `ms-${m.id}`,
        milestoneLabel: m.title,
        submittedAt: "Verificado por Fundación Reciclando Sonrisas",
        attachments: [m.description],
        amountCop: m.amountCop,
        evidenceHash: m.evidenceHash,
        txHash: m.txHash,
      });
    }
  }

  // 3. Comprobantes reales de aprobación/liberación de Trustless Work
  for (const r of receipts) {
    if (r.action !== "release" && r.action !== "approve") continue;
    const rTitle = normalizeText(r.projectTitle);
    if (rTitle.includes(normTitle) || normTitle.includes(rTitle)) {
      items.push({
        id: `rcp-${r.id}`,
        milestoneLabel:
          r.milestoneTitle || `Hito ${(r.milestoneIndex ?? 0) + 1}`,
        submittedAt: new Intl.DateTimeFormat("es-CO", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
          .format(new Date(r.createdAt))
          .replace(".", ""),
        attachments: [
          r.action === "release"
            ? "Desembolso liberado y verificado en custodia"
            : "Evidencia de hito aprobada por Fundación",
        ],
        amountCop: r.amountCop,
        evidenceHash: r.evidenceHash,
        txHash: r.txHash,
      });
    }
  }

  return items;
}

function mapProposalsToShowcase(
  activeCampaign: Campaign | undefined,
  proposals: CampaignProposal[],
  evidences: EvidenceSubmission[],
  receipts: EscrowReceipt[],
): ShowcaseProject[] {
  const projects: ShowcaseProject[] = [];

  if (activeCampaign) {
    const milestones: ShowcaseMilestone[] = activeCampaign.milestones.map(
      (m) => ({
        id: `${activeCampaign.id}-m-${m.index}`,
        title: m.title,
        description: m.description,
        amountCop: m.amountCop,
        status: m.status,
        evidenceHash: m.evidenceHash,
        txHash: m.txHash,
      }),
    );
    const orgName = "Brigada Infantil Ambiental — Ritmo Verde";
    projects.push({
      id: activeCampaign.id,
      title: activeCampaign.title,
      organization: orgName,
      territory: "Soledad · Atlántico",
      sealCode: activeCampaign.sealCode,
      summary: activeCampaign.problemStatement,
      accessType: "publico",
      participationInfo:
        "Jornadas comunitarias abiertas al público: cualquier persona puede asistir y sumarse a las jornadas ambientales y culturales en el barrio.",
      imageUrl: inferImageForTitle(activeCampaign.title),
      goalCop: activeCampaign.goalCop,
      raisedCop: activeCampaign.raisedCop,
      releasedCop: activeCampaign.releasedCop,
      statusLabel:
        activeCampaign.raisedCop >= activeCampaign.goalCop
          ? "Finalizada"
          : "En ejecución",
      escrowContractId: activeCampaign.escrowContractId,
      milestones,
      approvedEvidences: collectApprovedEvidences(
        activeCampaign.title,
        orgName,
        milestones,
        evidences,
        receipts,
      ),
    });
  }

  for (const p of proposals) {
    if (p.id === "camp-1" && activeCampaign) continue;

    const statusLabel: ProjectStatusLabel =
      p.status === "publicada"
        ? "Publicada"
        : p.status === "finalizada"
          ? "Finalizada"
          : "Por verificar";

    const raisedCop =
      p.status === "finalizada"
        ? p.totalGoalCop
        : p.status === "publicada"
          ? Math.round(p.totalGoalCop * 0.6)
          : Math.round(p.totalGoalCop * 0.25);

    const releasedCop =
      p.status === "finalizada"
        ? p.totalGoalCop
        : p.status === "publicada"
          ? Math.round(p.totalGoalCop * 0.4)
          : 0;

    const sealNumber = p.id.replace(/\D/g, "").padStart(3, "0") || "020";
    const milestones: ShowcaseMilestone[] = p.milestones.map((m, idx) => ({
      id: m.id,
      title: m.title,
      description: m.deliverable,
      amountCop: m.amountCop,
      status:
        p.status === "finalizada"
          ? "RELEASED"
          : p.status === "publicada" && idx === 0
            ? "RELEASED"
            : p.status === "publicada" && idx === 1
              ? "EVIDENCE_SUBMITTED"
              : "PENDING",
    }));

    const accessType = p.accessType ?? inferAccessType(p.title);
    const participationInfo =
      p.participationInfo ??
      (accessType === "publico"
        ? "Actividad abierta al público general en la comunidad."
        : "Actividad privada / institucional para el grupo beneficiario. Se muestra únicamente información del proyecto y sus evidencias aprobadas.");

    projects.push({
      id: p.id,
      title: p.title,
      organization: p.organization,
      territory: p.territory,
      sealCode: p.orgCode ? `#${p.orgCode}` : `#RNV-2026-${sealNumber}`,
      summary: p.summary,
      accessType,
      participationInfo,
      imageUrl: p.imageUrl || inferImageForTitle(p.title),
      goalCop: p.totalGoalCop,
      raisedCop,
      releasedCop,
      statusLabel,
      milestones,
      approvedEvidences: collectApprovedEvidences(
        p.title,
        p.organization,
        milestones,
        evidences,
        receipts,
      ),
    });
  }

  return projects;
}

export function ProjectsShowcaseSection({
  activeCampaign,
  proposals,
  evidences = [],
  receipts = [],
}: {
  activeCampaign?: Campaign;
  proposals: CampaignProposal[];
  evidences?: EvidenceSubmission[];
  receipts?: EscrowReceipt[];
}) {
  const projects = useMemo(
    () => mapProposalsToShowcase(activeCampaign, proposals, evidences, receipts),
    [activeCampaign, proposals, evidences, receipts],
  );
  const loopProjects = useMemo(
    () => [
      ...projects.map((p) => ({ project: p, isClone: false })),
      ...projects.map((p) => ({ project: p, isClone: true })),
    ],
    [projects],
  );

  const router = useRouter();
  const {
    address,
    accountExists,
    hasUsdcTrustline,
    usdcBalance,
    busyAction,
    connectWallet,
    fundXlmFriendbot,
    enableUsdcTrustline,
    signAndSendXdr,
  } = useStellarWallet();
  const [modalProject, setModalProject] = useState<ShowcaseProject | null>(
    null,
  );
  const [modalTab, setModalTab] = useState<"info" | "donate">("info");
  const [selectedAmount, setSelectedAmount] = useState(100000);
  const [funding, setFunding] = useState(false);
  const [openReceiptDoc, setOpenReceiptDoc] = useState<EscrowReceipt | null>(
    null,
  );
  const [fundResult, setFundResult] = useState<{
    kind: "ok" | "err";
    text: string;
    txHash?: string;
    receipt?: EscrowReceipt;
  } | null>(null);

  const modalIsFullyFunded = Boolean(
    modalProject &&
      (modalProject.raisedCop >= modalProject.goalCop ||
        modalProject.statusLabel === "Finalizada"),
  );

  const handleRealDonate = async () => {
    if (!modalProject || modalIsFullyFunded) return;
    setFundResult(null);

    const activeAddress = address ?? (await connectWallet());
    if (!activeAddress) return;

    // Flujo de verificación con $0 COP (0 USDC) — firma real en Stellar sin mover dinero
    if (selectedAmount === 0) {
      if (!accountExists) {
        setFundResult({
          kind: "err",
          text: "Tu cuenta Stellar aún no está activada. Haz clic en «Activar cuenta Stellar» en los requisitos antes de firmar.",
        });
        return;
      }

      setFunding(true);
      try {
        const res = await fetch("/api/trustless-work/verify-connection", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            address: activeAddress,
            requireFoundationAuth: false,
            projectCode: modalProject.id.toUpperCase(),
          }),
        });
        const json = (await res.json()) as {
          unsignedTransaction?: string;
          error?: string;
        };
        if (!res.ok || !json.unsignedTransaction) {
          throw new Error(
            json.error ||
              "No se pudo preparar la transacción de verificación ($0 COP).",
          );
        }

        const tx = await signAndSendXdr(json.unsignedTransaction, {
          action: "verify",
          campaignId: modalProject.id,
          projectCode: modalProject.id.toUpperCase(),
          recipientOrgCode: modalProject.sealCode.replace(/^#/, ""),
          recipientOrgName: modalProject.organization,
          ...(modalProject.escrowContractId
            ? { contractId: modalProject.escrowContractId }
            : {}),
          title: modalProject.title,
          amountUsdc: 0,
          amountCop: 0,
          signerAddress: activeAddress,
          authorizedByPassword: false,
        });

        if (tx.receipt) setOpenReceiptDoc(tx.receipt);
        setFundResult({
          kind: "ok",
          text: "¡Conexión y registro verificados ($0 COP / 0.00 USDC)! Se generó tu comprobante oficial y se registró en Transparencia.",
          txHash: tx.txHash,
          receipt: tx.receipt,
        });
        router.refresh();
      } catch (err) {
        setFundResult({
          kind: "err",
          text:
            err instanceof Error
              ? err.message
              : "Error al realizar la verificación ($0 COP).",
        });
      } finally {
        setFunding(false);
      }
      return;
    }

    if (!accountExists) {
      setFundResult({
        kind: "err",
        text: "Primero activa tu cuenta Stellar en el paso de requisitos.",
      });
      return;
    }

    if (!hasUsdcTrustline) {
      setFundResult({
        kind: "err",
        text: "Primero habilita el activo USDC en tu wallet usando el botón «Habilitar activo USDC».",
      });
      return;
    }

    if (!modalProject.escrowContractId) {
      setFundResult({
        kind: "err",
        text: "Esta causa aún no tiene un contrato de custodia activo para donaciones en USDC. Puedes seleccionar $0 COP para comprobar conexión y registro, o configurar el contrato en Portal Fundación → Donaciones.",
      });
      return;
    }

    setFunding(true);
    try {
      const amountUsdc = copToUsdc(selectedAmount);
      const res = await fetch("/api/trustless-work/fund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contractId: modalProject.escrowContractId,
          signer: activeAddress,
          amount: amountUsdc,
        }),
      });
      const json = (await res.json()) as {
        unsignedTransaction?: string;
        error?: string;
      };
      if (!res.ok || !json.unsignedTransaction) {
        throw new Error(
          json.error || "No se pudo preparar la donación en Trustless Work.",
        );
      }

      const tx = await signAndSendXdr(json.unsignedTransaction, {
        action: "fund",
        campaignId: modalProject.id,
        projectCode: modalProject.id.toUpperCase(),
        recipientOrgCode: modalProject.sealCode.replace(/^#/, ""),
        recipientOrgName: modalProject.organization,
        contractId: modalProject.escrowContractId,
        title: modalProject.title,
        amountUsdc,
        amountCop: selectedAmount,
        signerAddress: activeAddress,
        authorizedByPassword: false,
      });

      if (tx.receipt) setOpenReceiptDoc(tx.receipt);
      setFundResult({
        kind: "ok",
        text: `¡Donación confirmada! ${formatCop(selectedAmount)} (${formatUsdc(amountUsdc)}) protegidos en custodia. Comprobante registrado en Transparencia.`,
        txHash: tx.txHash,
        receipt: tx.receipt,
      });
      router.refresh();
    } catch (err) {
      setFundResult({
        kind: "err",
        text:
          err instanceof Error
            ? err.message
            : "Error al procesar la donación con Trustless Work.",
      });
    } finally {
      setFunding(false);
    }
  };

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  const scrollPosRef = useRef(0);
  const isAutoPausedRef = useRef(false);
  const resumeTimerRef = useRef<number | null>(null);
  const isModalOpenRef = useRef(false);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });

  useEffect(() => {
    isModalOpenRef.current = Boolean(modalProject);
  }, [modalProject]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) =>
      setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const pauseAndScheduleResume = useCallback(() => {
    isAutoPausedRef.current = true;
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
    }
    resumeTimerRef.current = window.setTimeout(() => {
      const el = trackRef.current;
      if (el) {
        scrollPosRef.current = el.scrollLeft;
      }
      isAutoPausedRef.current = false;
      resumeTimerRef.current = null;
    }, RESUME_DELAY_MS);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion || projects.length === 0) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const el = trackRef.current;
      if (
        el &&
        !isAutoPausedRef.current &&
        !dragStateRef.current.active &&
        !isModalOpenRef.current
      ) {
        const halfWidth = el.scrollWidth / 2;
        if (halfWidth > 0) {
          scrollPosRef.current += AUTO_SCROLL_SPEED_PX_PER_SEC * dt;
          if (scrollPosRef.current >= halfWidth) {
            scrollPosRef.current -= halfWidth;
          } else if (scrollPosRef.current < 0) {
            scrollPosRef.current += halfWidth;
          }
          el.scrollLeft = scrollPosRef.current;
        }
      } else if (el) {
        scrollPosRef.current = el.scrollLeft;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current);
      }
    };
  }, [prefersReducedMotion, projects.length]);

  const handleTrackScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const halfWidth = el.scrollWidth / 2;
    if (halfWidth <= 0) return;
    if (el.scrollLeft >= halfWidth) {
      el.scrollLeft -= halfWidth;
      scrollPosRef.current = el.scrollLeft;
    } else if (el.scrollLeft <= 0 && dragStateRef.current.active) {
      el.scrollLeft += halfWidth;
      scrollPosRef.current = el.scrollLeft;
    }
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const el = trackRef.current;
    if (!el) return;
    // Reset moved/active cleanly so clicking action buttons is NEVER blocked by a prior drag
    if ((e.target as HTMLElement).closest("button, a")) {
      dragStateRef.current.active = false;
      dragStateRef.current.moved = false;
      setIsDragging(false);
      pauseAndScheduleResume();
      return;
    }
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
    pauseAndScheduleResume();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    const el = trackRef.current;
    if (!el) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 4) {
      drag.moved = true;
    }
    el.scrollLeft = drag.startScrollLeft - dx;
    scrollPosRef.current = el.scrollLeft;
    pauseAndScheduleResume();
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      !dragStateRef.current.active ||
      dragStateRef.current.pointerId !== e.pointerId
    ) {
      return;
    }
    dragStateRef.current.active = false;
    setIsDragging(false);
    pauseAndScheduleResume();
    // Always clear `moved` after the pointer release cycle so future clicks never get locked
    window.setTimeout(() => {
      dragStateRef.current.moved = false;
    }, 0);
  };

  const closeModal = useCallback(() => {
    setModalProject(null);
    setFundResult(null);
    dragStateRef.current.active = false;
    dragStateRef.current.moved = false;
    setIsDragging(false);
    window.requestAnimationFrame(() => {
      lastTriggerRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!modalProject) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [modalProject, closeModal]);

  function openProjectModal(
    project: ShowcaseProject,
    initialTab: "info" | "donate",
    trigger: HTMLButtonElement | null,
  ) {
    dragStateRef.current.active = false;
    dragStateRef.current.moved = false;
    setIsDragging(false);
    lastTriggerRef.current = trigger;
    setSelectedAmount(100000);
    setFundResult(null);
    const isFull =
      project.raisedCop >= project.goalCop ||
      project.statusLabel === "Finalizada";
    setModalTab(isFull ? "info" : initialTab);
    setModalProject(project);
  }

  if (projects.length === 0) return null;

  const modalProgressPct =
    modalProject && modalProject.goalCop > 0
      ? Math.min(
          100,
          Math.round((modalProject.raisedCop / modalProject.goalCop) * 100),
        )
      : 0;
  const modalInEscrowCop = modalProject
    ? Math.max(0, modalProject.raisedCop - modalProject.releasedCop)
    : 0;
  const modalRemainingCop = modalProject
    ? Math.max(0, modalProject.goalCop - modalProject.raisedCop)
    : 0;

  return (
    <>
      <section
        id="campana"
        className="scroll-mt-24 bg-gradient-to-b from-[#edf6ef]/70 via-[#f6f5e8]/80 to-[#fcfcf7] border-y border-light-outline-variant/85 py-section overflow-hidden"
      >
        <div className="max-w-6xl mx-auto px-page-margin mb-gutter-xl">
          <div className="flex flex-col gap-gutter-xs max-w-2xl">
            <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-light-primary-container text-light-on-primary-container px-3.5 py-1 font-label text-label-sm">
              <Leaf className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
              <span>Portafolio comunitario · Atlántico</span>
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary text-balance">
              Proyectos que estamos manejando
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Explora las iniciativas respaldadas con Sello Renova, consulta si
              son abiertas al público o institucionales, revisa las evidencias
              aprobadas y aporta a las causas activas.
            </p>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-page-margin">
          <div
            className="relative overflow-hidden"
            style={{
              WebkitMaskImage:
                "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
              maskImage:
                "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
            }}
          >
            <div
              ref={trackRef}
              aria-roledescription="carrusel"
              aria-label="Proyectos actuales de RENOVA"
              onWheel={pauseAndScheduleResume}
              onTouchStart={pauseAndScheduleResume}
              onTouchMove={pauseAndScheduleResume}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onPointerLeave={endDrag}
              onScroll={handleTrackScroll}
              className={`flex gap-gutter-lg overflow-x-auto scrollbar-none py-1 select-none ${
                isDragging ? "cursor-grabbing" : "cursor-grab"
              }`}
            >
              {loopProjects.map(({ project, isClone }, index) => {
                const pct =
                  project.goalCop > 0
                    ? Math.min(
                        100,
                        Math.round((project.raisedCop / project.goalCop) * 100),
                      )
                    : 0;
                const isFullyFunded =
                  pct >= 100 ||
                  project.raisedCop >= project.goalCop ||
                  project.statusLabel === "Finalizada";

                return (
                  <article
                    key={`${project.id}-${isClone ? "clone" : "orig"}-${index}`}
                    aria-hidden={isClone ? "true" : undefined}
                    className="eco-card shrink-0 w-[82vw] sm:w-[330px] lg:w-[350px] rounded-2xl flex flex-col overflow-hidden"
                  >
                    {/* Imagen real del proyecto + insignia de acceso */}
                    <div className="relative h-44 w-full overflow-hidden border-b border-light-outline-variant bg-light-primary-container">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={project.imageUrl}
                        alt={`Fotografía representativa del proyecto ${project.title}`}
                        draggable={false}
                        className="h-full w-full object-cover transition-transform duration-300 ease-out hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0F1F18]/55 via-transparent to-transparent pointer-events-none" />
                      <span
                        className={`absolute top-3 left-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-label text-[11px] shadow-xs backdrop-blur-xs ${
                          project.accessType === "publico"
                            ? "bg-light-surface/92 text-light-primary"
                            : "bg-[#0F1F18]/82 text-white"
                        }`}
                      >
                        {project.accessType === "publico" ? (
                          <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                        ) : (
                          <Building2
                            className="w-3 h-3 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {project.accessType === "publico"
                            ? "Abierto al público"
                            : "Privado · Institucional"}
                        </span>
                      </span>

                      {project.approvedEvidences.length > 0 && (
                        <span className="absolute bottom-2.5 right-3 inline-flex items-center gap-1 rounded-full bg-light-primary-container/95 text-light-on-primary-container px-2.5 py-0.5 font-label text-[11px]">
                          <FileCheck2
                            className="w-3 h-3 text-light-primary shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {project.approvedEvidences.length} evidencia
                            {project.approvedEvidences.length === 1 ? "" : "s"}
                          </span>
                        </span>
                      )}
                    </div>

                    <div className="p-gutter-lg flex-1 flex flex-col gap-gutter-md">
                      <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                        <span
                          className={`inline-flex rounded-full px-gutter-md py-gutter-xs font-label text-label-sm whitespace-nowrap ${STATUS_PILL_CLASS[project.statusLabel]}`}
                        >
                          {project.statusLabel}
                        </span>
                        <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                          {project.milestones.length} hitos
                        </span>
                      </div>

                      <div className="flex flex-col gap-1">
                        <h3 className="font-title text-title-lg text-light-primary leading-snug line-clamp-2">
                          {project.title}
                        </h3>
                        <p className="font-label text-label-sm text-light-on-surface-variant">
                          {project.organization}
                        </p>
                        <p className="inline-flex items-center gap-1 font-label text-label-sm text-light-secondary">
                          <MapPin
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{project.territory}</span>
                        </p>
                      </div>

                      <p className="font-body text-body-md text-light-on-surface-variant line-clamp-3">
                        {project.summary}
                      </p>

                      <div className="mt-auto flex flex-col gap-gutter-sm pt-gutter-xs">
                        <div className="flex items-baseline justify-between gap-gutter-xs">
                          <span className="font-mono text-mono-md text-light-primary tabular-nums">
                            {formatCop(project.raisedCop)}
                          </span>
                          <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                            {pct}% de {formatCop(project.goalCop)}
                          </span>
                        </div>
                        <div
                          className="w-full h-2.5 rounded-full bg-light-surface-container-high overflow-hidden"
                          role="progressbar"
                          aria-valuenow={pct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`Avance de ${project.title}`}
                        >
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#1d4e35] via-[#2b6b53] to-[#8cb87e] transition-[width] duration-300 ease-out motion-reduce:transition-none"
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        <div className="mt-gutter-xs flex flex-col gap-2">
                          <button
                            type="button"
                            tabIndex={isClone ? -1 : undefined}
                            onClick={(e) => {
                              e.stopPropagation();
                              openProjectModal(
                                project,
                                "info",
                                e.currentTarget,
                              );
                            }}
                            className="eco-btn-secondary inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full px-gutter-md font-label text-label-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                          >
                            <Info
                              className="w-4 h-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Ver información y evidencias</span>
                          </button>

                          {isFullyFunded ? (
                            <button
                              type="button"
                              disabled
                              tabIndex={isClone ? -1 : undefined}
                              aria-disabled="true"
                              className="inline-flex min-h-11 w-full items-center justify-center gap-gutter-xs rounded-full bg-light-surface-container border border-light-outline-variant text-light-on-surface-variant px-gutter-md font-label text-label-lg opacity-65 cursor-not-allowed"
                            >
                              <CheckCircle2
                                className="w-4 h-4 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Meta alcanzada (100%)</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              tabIndex={isClone ? -1 : undefined}
                              onClick={(e) => {
                                e.stopPropagation();
                                openProjectModal(
                                  project,
                                  "donate",
                                  e.currentTarget,
                                );
                              }}
                              className="inline-flex min-h-11 w-full items-center justify-center gap-gutter-xs rounded-full bg-light-primary text-light-on-primary px-gutter-md font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                            >
                              <HandHeart
                                className="w-4 h-4 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Donar a esta causa</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Modal de información, evidencias aprobadas y donación */}
      {modalProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-[#0F1F18]/65 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="donate-modal-title"
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto overscroll-contain rounded-xl bg-light-surface border border-light-outline-variant shadow-2xl scrollbar-minimal"
          >
            {/* Cabecera con fotografía del proyecto */}
            <div className="relative h-48 w-full overflow-hidden bg-light-primary-container">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={modalProject.imageUrl}
                alt={`Imagen del proyecto ${modalProject.title}`}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F1F18]/75 via-[#0F1F18]/20 to-transparent" />
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeModal}
                aria-label="Cerrar ventana del proyecto"
                className="absolute top-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-surface/90 text-light-on-surface hover:bg-light-surface cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
              <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-sm py-0.5 font-label text-label-sm">
                  <BadgeCheck
                    className="w-4 h-4 text-light-primary shrink-0"
                    aria-hidden="true"
                  />
                  Sello Renova · {modalProject.sealCode}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-gutter-sm py-0.5 font-label text-label-sm ${
                    modalProject.accessType === "publico"
                      ? "bg-light-surface/95 text-light-primary"
                      : "bg-[#0F1F18]/85 text-white"
                  }`}
                >
                  {modalProject.accessType === "publico" ? (
                    <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Building2
                      className="w-3.5 h-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {modalProject.accessType === "publico"
                      ? "Abierto al público"
                      : "Privado · Institucional"}
                  </span>
                </span>
              </div>
            </div>

            <div className="sticky top-0 z-10 bg-light-surface border-b border-light-outline-variant px-gutter-lg py-gutter-md flex flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <h2
                  id="donate-modal-title"
                  className="font-headline text-headline-md text-light-primary"
                >
                  {modalProject.title}
                </h2>
                <p className="font-label text-label-sm text-light-on-surface-variant">
                  {modalProject.organization} · {modalProject.territory}
                </p>
              </div>

              {/* Pestañas internas del modal */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalTab("info")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-label text-label-sm transition-colors cursor-pointer ${
                    modalTab === "info"
                      ? "bg-light-primary text-light-on-primary"
                      : "bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:bg-light-secondary-container"
                  }`}
                >
                  <Info className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Información y evidencias</span>
                </button>
                <button
                  type="button"
                  disabled={modalIsFullyFunded}
                  onClick={() => setModalTab("donate")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-label text-label-sm transition-colors ${
                    modalIsFullyFunded
                      ? "bg-light-surface-container text-light-on-surface-variant opacity-60 cursor-not-allowed"
                      : modalTab === "donate"
                        ? "bg-light-primary text-light-on-primary cursor-pointer"
                        : "bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:bg-light-secondary-container cursor-pointer"
                  }`}
                >
                  <HandHeart className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {modalIsFullyFunded
                      ? "Meta completa (100%)"
                      : "Aportar en custodia"}
                  </span>
                </button>
              </div>
            </div>

            <div className="p-gutter-lg flex flex-col gap-gutter-lg">
              {/* Barra de avance financiera */}
              <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-gutter-xs">
                  <div>
                    <span className="font-headline text-title-lg text-light-primary tabular-nums">
                      {formatCop(modalProject.raisedCop)} COP
                    </span>
                    <span className="font-body text-label-lg text-light-on-surface-variant">
                      {" "}
                      de {formatCop(modalProject.goalCop)} COP
                    </span>
                  </div>
                  <span className="font-mono text-mono-md text-light-secondary tabular-nums">
                    {modalProgressPct}% financiado
                  </span>
                </div>
                <div
                  className="w-full h-2.5 rounded-full bg-light-surface-container-high overflow-hidden"
                  role="progressbar"
                  aria-valuenow={modalProgressPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progreso de financiamiento del proyecto"
                >
                  <div
                    className="h-full rounded-full bg-light-primary transition-[width] duration-300 ease-out"
                    style={{ width: `${modalProgressPct}%` }}
                  />
                </div>
                <div className="flex flex-wrap justify-between gap-gutter-sm font-label text-label-sm text-light-on-surface-variant tabular-nums">
                  <span>Liberado: {formatCop(modalProject.releasedCop)}</span>
                  <span>En custodia: {formatCop(modalInEscrowCop)}</span>
                  <span>Faltan: {formatCop(modalRemainingCop)}</span>
                </div>
              </div>

              {modalTab === "info" ? (
                <>
                  {/* Carácter del proyecto: Abierto al público vs Privado / Institucional */}
                  <div
                    className={`rounded-lg border p-gutter-md flex items-start gap-3 ${
                      modalProject.accessType === "publico"
                        ? "bg-light-secondary-container/70 border-light-primary-container"
                        : "bg-light-surface-container border-light-outline-variant"
                    }`}
                  >
                    {modalProject.accessType === "publico" ? (
                      <Globe
                        className="w-5 h-5 text-light-primary shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <Building2
                        className="w-5 h-5 text-light-primary shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    )}
                    <div className="flex flex-col gap-1">
                      <span className="font-label text-label-lg text-light-primary">
                        {modalProject.accessType === "publico"
                          ? "Proyecto de carácter público — Participación abierta"
                          : "Proyecto privado / institucional — Solo información"}
                      </span>
                      <p className="font-body text-label-sm text-light-on-surface">
                        {modalProject.participationInfo}
                      </p>
                    </div>
                  </div>

                  {/* Descripción del proyecto */}
                  <div className="flex flex-col gap-1.5">
                    <h3 className="font-label text-label-lg text-light-on-surface">
                      Acerca de esta iniciativa
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {modalProject.summary}
                    </p>
                  </div>

                  {/* Hitos del proyecto */}
                  <div className="flex flex-col gap-gutter-sm">
                    <h3 className="font-label text-label-lg text-light-on-surface">
                      Hitos de liberación ({modalProject.milestones.length})
                    </h3>
                    <div className="flex flex-col gap-gutter-xs">
                      {modalProject.milestones.map((m) => {
                        const meta = MILESTONE_META[m.status];
                        return (
                          <div
                            key={m.id}
                            className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm"
                          >
                            <div className="flex items-start gap-gutter-sm min-w-0 flex-1">
                              {meta.icon === "done" ? (
                                <CheckCircle2
                                  className="w-5 h-5 text-light-secondary shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                              ) : meta.icon === "review" ? (
                                <Clock
                                  className="w-5 h-5 text-light-primary shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Lock
                                  className="w-5 h-5 text-light-on-surface-variant shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                              )}
                              <div className="flex flex-col min-w-0">
                                <span className="font-label text-label-sm text-light-on-surface">
                                  {m.title}
                                </span>
                                <span className="font-body text-[12px] text-light-on-surface-variant">
                                  {m.description}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-gutter-xs">
                              <span className="font-mono text-label-sm text-light-on-surface tabular-nums">
                                {formatCop(m.amountCop)}
                              </span>
                              <span
                                className={`rounded-full px-gutter-sm py-0.5 font-label text-label-sm whitespace-nowrap shrink-0 ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Evidencias aprobadas reflejadas públicamente */}
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary">
                        <ShieldCheck
                          className="w-4 h-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          Evidencias aprobadas (
                          {modalProject.approvedEvidences.length})
                        </span>
                      </h3>
                      <span className="font-label text-[12px] text-light-on-surface-variant">
                        Sin datos personales
                      </span>
                    </div>

                    {modalProject.approvedEvidences.length === 0 ? (
                      <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md font-body text-label-sm text-light-on-surface-variant">
                        Aún no hay evidencias aprobadas publicadas para este
                        proyecto. A medida que Fundación Reciclando Sonrisas
                        apruebe los soportes de cada hito, aparecerán aquí.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {modalProject.approvedEvidences.map((ev) => (
                          <div
                            key={ev.id}
                            className="rounded-lg bg-light-surface-container-low border border-light-primary-container p-3 flex flex-col gap-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 font-title text-label-lg font-semibold text-light-primary">
                                <CheckCircle2
                                  className="w-4 h-4 text-light-secondary shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{ev.milestoneLabel}</span>
                              </span>
                              <span className="font-mono text-[12px] text-light-on-surface-variant">
                                {ev.submittedAt}
                                {ev.amountCop
                                  ? ` · ${formatCop(ev.amountCop)}`
                                  : ""}
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {ev.attachments.map((att, idx) => {
                                const isImg = /\.(jpg|jpeg|png|webp)$/i.test(
                                  att,
                                );
                                return (
                                  <span
                                    key={`${ev.id}-${idx}`}
                                    className="inline-flex items-center gap-1 rounded-full bg-light-surface border border-light-outline-variant px-2.5 py-1 font-mono text-[11px] text-light-on-surface"
                                  >
                                    {isImg ? (
                                      <FileImage
                                        className="w-3.5 h-3.5 text-light-primary shrink-0"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <FileText
                                        className="w-3.5 h-3.5 text-light-primary shrink-0"
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span>{att}</span>
                                  </span>
                                );
                              })}
                            </div>

                            {(ev.evidenceHash || ev.txHash) && (
                              <div className="flex flex-wrap items-center gap-3 text-[12px] font-mono text-light-secondary">
                                {ev.evidenceHash && (
                                  <span>Huella: {ev.evidenceHash}</span>
                                )}
                                {ev.txHash && (
                                  <a
                                    href={stellarExpertTxUrl(ev.txHash)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 underline text-light-primary"
                                  >
                                    <span>Ver respaldo</span>
                                    <ExternalLink
                                      className="w-3 h-3"
                                      aria-hidden="true"
                                    />
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Botón pie en vista de información */}
                  <div className="pt-1">
                    {modalIsFullyFunded ? (
                      <div className="rounded-lg bg-light-surface-container border border-light-outline-variant p-3 text-center font-label text-label-sm text-light-on-surface-variant">
                        Este proyecto alcanzó el 100% de su meta y ya no recibe
                        más donaciones.
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setModalTab("donate")}
                        className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md font-label text-label-lg hover:bg-light-secondary cursor-pointer"
                      >
                        <HandHeart className="w-4 h-4" aria-hidden="true" />
                        <span>Aportar a esta causa</span>
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  {/* Vista de donación con requisitos Trustless Work + opción $0 COP */}
                  <div className="flex flex-col gap-gutter-sm">
                    <span className="font-label text-label-lg text-light-primary">
                      1. Conexión y requisitos Trustless Work
                    </span>
                    <WalletStatusBar />

                    <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-3 flex flex-col gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-label-sm">
                        <span className="inline-flex items-center gap-1.5 font-label text-light-on-surface">
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 ${
                              address
                                ? "text-light-secondary"
                                : "text-light-outline"
                            }`}
                            aria-hidden="true"
                          />
                          <span>Varial Wallet conectada</span>
                        </span>
                        <span className="font-mono text-[12px] text-light-on-surface-variant">
                          {address ? shortenStellarKey(address, 5, 4) : "Pendiente"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-label-sm">
                        <span className="inline-flex items-center gap-1.5 font-label text-light-on-surface">
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 ${
                              accountExists
                                ? "text-light-secondary"
                                : "text-light-outline"
                            }`}
                            aria-hidden="true"
                          />
                          <span>Cuenta Stellar activada (XLM)</span>
                        </span>
                        {address && !accountExists ? (
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() => void fundXlmFriendbot()}
                            className="rounded-full bg-light-primary text-light-on-primary px-3 py-0.5 font-label text-[12px] hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
                          >
                            Activar cuenta
                          </button>
                        ) : (
                          <span className="font-mono text-[12px] text-light-on-surface-variant">
                            {accountExists ? "Lista" : "Pendiente"}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-label-sm">
                        <span className="inline-flex items-center gap-1.5 font-label text-light-on-surface">
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 ${
                              hasUsdcTrustline
                                ? "text-light-secondary"
                                : "text-light-outline"
                            }`}
                            aria-hidden="true"
                          />
                          <span>Activo USDC habilitado</span>
                        </span>
                        {address && accountExists && !hasUsdcTrustline ? (
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() => void enableUsdcTrustline()}
                            className="rounded-full bg-light-primary text-light-on-primary px-3 py-0.5 font-label text-[12px] hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
                          >
                            Habilitar USDC
                          </button>
                        ) : (
                          <span className="font-mono text-[12px] text-light-on-surface-variant">
                            {hasUsdcTrustline
                              ? `${usdcBalance ?? "0"} USDC`
                              : "Opcional para $0"}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-label-sm">
                        <span className="inline-flex items-center gap-1.5 font-label text-light-on-surface">
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 ${
                              modalProject.escrowContractId
                                ? "text-light-secondary"
                                : "text-light-outline"
                            }`}
                            aria-hidden="true"
                          />
                          <span>Contrato de custodia del proyecto</span>
                        </span>
                        {modalProject.escrowContractId ? (
                          <a
                            href={stellarExpertContractUrl(
                              modalProject.escrowContractId,
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[12px] text-light-primary underline"
                          >
                            <span>
                              {shortenStellarKey(
                                modalProject.escrowContractId,
                                5,
                                4,
                              )}
                            </span>
                            <ExternalLink
                              className="w-3 h-3"
                              aria-hidden="true"
                            />
                          </a>
                        ) : (
                          <Link
                            href="/fundacion/donaciones"
                            className="font-label text-[12px] text-light-primary underline"
                          >
                            Configurar en Fundación
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>

                  <fieldset className="flex flex-col gap-gutter-sm">
                    <legend className="font-label text-label-lg text-light-primary mb-gutter-sm">
                      2. Selecciona un monto (COP)
                    </legend>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-gutter-sm">
                      {AMOUNTS.map((amount) => {
                        const selected = selectedAmount === amount;
                        return (
                          <button
                            key={amount}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => {
                              setSelectedAmount(amount);
                              setFundResult(null);
                            }}
                            className={`min-h-11 rounded-md border px-2 py-gutter-sm font-mono text-mono-md transition-colors duration-150 ease-out tabular-nums cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary flex flex-col items-center justify-center ${
                              selected
                                ? "border-light-primary bg-light-surface-container-high text-light-primary"
                                : "border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary"
                            }`}
                          >
                            <span>{formatCop(amount)}</span>
                            {amount === 0 && (
                              <span className="font-label text-[10px] text-light-secondary">
                                Verificación
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <p className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                      {selectedAmount === 0
                        ? "Transacción de verificación ($0 COP / 0.00 USDC): firma real en Stellar sin transferir dinero."
                        : `Equivalente estimado: ${formatUsdc(copToUsdc(selectedAmount))}`}
                    </p>
                  </fieldset>

                  <div className="rounded-md bg-light-surface-container p-gutter-md flex items-start gap-gutter-sm border border-light-outline-variant">
                    <ReceiptText
                      className="w-5 h-5 text-light-primary shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="font-label text-label-sm text-light-on-surface-variant">
                      Tu aporte permanece en custodia y solo se libera al aprobar
                      la evidencia. Al confirmar, recibirás un documento
                      comprobante sencillo e imprimible sin exponer datos
                      personales.
                    </p>
                  </div>

                  <div className="flex flex-col gap-gutter-sm">
                    <button
                      type="button"
                      disabled={funding || modalIsFullyFunded}
                      onClick={() => void handleRealDonate()}
                      className="w-full min-h-11 inline-flex items-center justify-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                    >
                      {funding ? (
                        <Loader2
                          className="w-5 h-5 animate-spin shrink-0"
                          aria-hidden="true"
                        />
                      ) : selectedAmount === 0 ? (
                        <ShieldCheck
                          className="w-5 h-5 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <LockOpen
                          className="w-5 h-5 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {funding
                          ? "Firmando con Varial Wallet..."
                          : selectedAmount === 0
                            ? "Verificar conexión y registro ($0 COP)"
                            : `Donar ${formatCop(selectedAmount)} en custodia`}
                      </span>
                    </button>
                    {fundResult && (
                      <div
                        role={fundResult.kind === "err" ? "alert" : "status"}
                        className={`rounded-md p-3 font-label text-label-sm text-center flex flex-col items-center gap-2 ${
                          fundResult.kind === "ok"
                            ? "bg-light-surface-container-high text-light-primary"
                            : "bg-light-error-container text-light-on-error-container"
                        }`}
                      >
                        <span>{fundResult.text}</span>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          {fundResult.receipt && (
                            <button
                              type="button"
                              onClick={() =>
                                setOpenReceiptDoc(fundResult.receipt!)
                              }
                              className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-3.5 py-1 font-label text-[12px] hover:bg-light-secondary cursor-pointer"
                            >
                              <FileText
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Ver documento comprobante</span>
                            </button>
                          )}
                          {fundResult.txHash && (
                            <a
                              href={stellarExpertTxUrl(fundResult.txHash)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-[12px] underline"
                            >
                              <span>Respaldo técnico</span>
                              <ExternalLink
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <HumanReadableReceiptModal
        receipt={openReceiptDoc}
        onClose={() => setOpenReceiptDoc(null)}
      />
    </>
  );
}
