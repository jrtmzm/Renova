"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  HandHeart,
  Leaf,
  Loader2,
  Lock,
  LockOpen,
  MapPin,
  Music,
  ReceiptText,
  Recycle,
  School,
  Sparkles,
  X,
} from "lucide-react";
import type { Campaign, MilestoneStatus } from "@/lib/types";
import type { CampaignProposal } from "@/data/fundacionMock";
import { copToUsdc, formatCop, formatUsdc } from "@/lib/privacy";
import { useStellarWallet } from "@/components/stellar/StellarWalletProvider";
import { WalletStatusBar } from "@/components/stellar/WalletStatusBar";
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

type BannerTheme = "music" | "recycling" | "crafts" | "mangrove" | "school";

interface ShowcaseMilestone {
  id: string;
  title: string;
  description: string;
  amountCop: number;
  status: MilestoneStatus;
}

export interface ShowcaseProject {
  id: string;
  title: string;
  organization: string;
  territory: string;
  sealCode: string;
  summary: string;
  goalCop: number;
  raisedCop: number;
  releasedCop: number;
  statusLabel: ProjectStatusLabel;
  bannerTheme: BannerTheme;
  escrowContractId?: string;
  milestones: ShowcaseMilestone[];
}

const AMOUNTS = [50000, 100000, 250000, 500000];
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

function pickBannerTheme(title: string): BannerTheme {
  const lower = title.toLowerCase();
  if (lower.includes("tambor") || lower.includes("sonido")) return "music";
  if (
    lower.includes("cester") ||
    lower.includes("fibra") ||
    lower.includes("artesan")
  )
    return "crafts";
  if (lower.includes("mangle") || lower.includes("vivero")) return "mangrove";
  if (lower.includes("escolar") || lower.includes("colegio")) return "school";
  return "recycling";
}

function ProjectCardBanner({
  theme,
  title,
}: {
  theme: BannerTheme;
  title: string;
}) {
  const styleMap: Record<
    BannerTheme,
    { bg: string; iconBg: string; icon: React.ReactNode }
  > = {
    music: {
      bg: "from-[#1D4E35] via-[#2A6A4B] to-[#0F2F21]",
      iconBg: "bg-[#F6F4DF]/15 border-[#BFE3D2]/40 text-[#F6F4DF]",
      icon: <Music className="w-8 h-8" aria-hidden="true" />,
    },
    recycling: {
      bg: "from-[#006C49] via-[#1D4E35] to-[#153C29]",
      iconBg: "bg-[#E5F8ED]/15 border-[#5DC092]/40 text-[#E5F8ED]",
      icon: <Recycle className="w-8 h-8" aria-hidden="true" />,
    },
    crafts: {
      bg: "from-[#2A6A4B] via-[#1D4E35] to-[#113122]",
      iconBg: "bg-[#F6F4DF]/15 border-[#F6F4DF]/40 text-[#F6F4DF]",
      icon: <Sparkles className="w-8 h-8" aria-hidden="true" />,
    },
    mangrove: {
      bg: "from-[#13422B] via-[#006C49] to-[#1D4E35]",
      iconBg: "bg-[#BFE3D2]/20 border-[#BFE3D2]/40 text-[#E5F8ED]",
      icon: <Leaf className="w-8 h-8" aria-hidden="true" />,
    },
    school: {
      bg: "from-[#1D4E35] via-[#245A40] to-[#006C49]",
      iconBg: "bg-[#F6F4DF]/15 border-[#BFE3D2]/40 text-[#F6F4DF]",
      icon: <School className="w-8 h-8" aria-hidden="true" />,
    },
  };

  const visual = styleMap[theme];

  return (
    <div
      role="img"
      aria-label={`Representación visual del proyecto ${title}`}
      className={`relative h-36 w-full bg-gradient-to-br ${visual.bg} overflow-hidden flex items-center justify-center`}
    >
      <svg
        viewBox="0 0 360 144"
        className="absolute inset-0 w-full h-full"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="310" cy="24" r="54" fill="#F6F4DF" fillOpacity="0.1" />
        <circle cx="48" cy="130" r="68" fill="#5DC092" fillOpacity="0.18" />
        <path
          d="M0 108C70 92 140 124 220 102C280 86 324 104 360 96V144H0V108Z"
          fill="#BFE3D2"
          fillOpacity="0.14"
        />
      </svg>
      <div
        className={`relative z-10 w-14 h-14 rounded-2xl border flex items-center justify-center backdrop-blur-xs ${visual.iconBg}`}
      >
        {visual.icon}
      </div>
    </div>
  );
}

function mapProposalsToShowcase(
  activeCampaign: Campaign | undefined,
  proposals: CampaignProposal[],
): ShowcaseProject[] {
  const projects: ShowcaseProject[] = [];

  if (activeCampaign) {
    projects.push({
      id: activeCampaign.id,
      title: activeCampaign.title,
      organization: "Brigada Infantil Ambiental — Ritmo Verde",
      territory: "Soledad · Atlántico",
      sealCode: activeCampaign.sealCode,
      summary: activeCampaign.problemStatement,
      goalCop: activeCampaign.goalCop,
      raisedCop: activeCampaign.raisedCop,
      releasedCop: activeCampaign.releasedCop,
      statusLabel: "En ejecución",
      bannerTheme: pickBannerTheme(activeCampaign.title),
      escrowContractId: activeCampaign.escrowContractId,
      milestones: activeCampaign.milestones.map((m) => ({
        id: `${activeCampaign.id}-m-${m.index}`,
        title: m.title,
        description: m.description,
        amountCop: m.amountCop,
        status: m.status,
      })),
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

    projects.push({
      id: p.id,
      title: p.title,
      organization: p.organization,
      territory: p.territory,
      sealCode: `#RNV-2026-${sealNumber}`,
      summary: p.summary,
      goalCop: p.totalGoalCop,
      raisedCop,
      releasedCop,
      statusLabel,
      bannerTheme: pickBannerTheme(p.title),
      milestones: p.milestones.map((m, idx) => ({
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
      })),
    });
  }

  return projects;
}

export function ProjectsShowcaseSection({
  activeCampaign,
  proposals,
}: {
  activeCampaign?: Campaign;
  proposals: CampaignProposal[];
}) {
  const projects = useMemo(
    () => mapProposalsToShowcase(activeCampaign, proposals),
    [activeCampaign, proposals],
  );
  const loopProjects = useMemo(
    () => [
      ...projects.map((p) => ({ project: p, isClone: false })),
      ...projects.map((p) => ({ project: p, isClone: true })),
    ],
    [projects],
  );

  const router = useRouter();
  const { address, connectWallet, signAndSendXdr } = useStellarWallet();
  const [modalProject, setModalProject] = useState<ShowcaseProject | null>(
    null,
  );
  const [selectedAmount, setSelectedAmount] = useState(100000);
  const [funding, setFunding] = useState(false);
  const [fundResult, setFundResult] = useState<{
    kind: "ok" | "err";
    text: string;
    txHash?: string;
  } | null>(null);

  const handleRealDonate = async () => {
    if (!modalProject) return;
    setFundResult(null);

    if (!modalProject.escrowContractId) {
      setFundResult({
        kind: "err",
        text: "Esta causa aún no tiene un contrato de custodia activo. Despliégalo primero en Portal Fundación → Donaciones.",
      });
      return;
    }

    const activeAddress = address ?? (await connectWallet());
    if (!activeAddress) return;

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

      setFundResult({
        kind: "ok",
        text: `¡Donación confirmada! ${formatCop(selectedAmount)} (${formatUsdc(amountUsdc)}) protegidos en custodia. Comprobante registrado en Transparencia.`,
        txHash: tx.txHash,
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
    // Wrap seamlessly when user drags/scrolls past either end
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
    // Do not start drag capture when clicking directly on an action button
    if ((e.target as HTMLElement).closest("button")) {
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
  };

  const closeModal = useCallback(() => {
    setModalProject(null);
    setFundResult(null);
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

  function openDonateModal(
    project: ShowcaseProject,
    trigger: HTMLButtonElement | null,
  ) {
    lastTriggerRef.current = trigger;
    setSelectedAmount(100000);
    setFundResult(null);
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
        className="scroll-mt-24 bg-light-surface-container-low border-y border-light-outline-variant py-section overflow-hidden"
      >
        <div className="max-w-6xl mx-auto px-page-margin mb-gutter-xl">
          <div className="flex flex-col gap-gutter-xs max-w-2xl">
            <span className="font-label text-label-lg text-light-secondary">
              Portafolio comunitario · Atlántico
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary text-balance">
              Proyectos que estamos manejando
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Desliza para explorar las iniciativas respaldadas con Sello Renova
              y pulsa <strong>Donar a esta causa</strong> en cualquier tarjeta
              para ver sus hitos y aportar.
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

                return (
                  <article
                    key={`${project.id}-${isClone ? "clone" : "orig"}-${index}`}
                    aria-hidden={isClone ? "true" : undefined}
                    className="shrink-0 w-[82vw] sm:w-[320px] lg:w-[340px] rounded-lg bg-light-surface border border-light-outline-variant hover:border-light-primary flex flex-col overflow-hidden transition-colors duration-150 ease-out"
                  >
                    <ProjectCardBanner
                      theme={project.bannerTheme}
                      title={project.title}
                    />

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
                            className="h-full rounded-full bg-light-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        <button
                          type="button"
                          tabIndex={isClone ? -1 : undefined}
                          onClick={(e) => {
                            if (dragStateRef.current.moved) return;
                            openDonateModal(project, e.currentTarget);
                          }}
                          className="mt-gutter-xs inline-flex min-h-11 w-full items-center justify-center gap-gutter-xs rounded-full bg-light-primary text-light-on-primary px-gutter-md font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                        >
                          <HandHeart
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>Donar a esta causa</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Modal de donación */}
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
            <div className="sticky top-0 z-10 flex items-start justify-between gap-gutter-md bg-light-surface border-b border-light-outline-variant p-gutter-lg">
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-sm py-0.5 font-label text-label-sm whitespace-nowrap">
                    <BadgeCheck
                      className="w-4 h-4 text-light-primary shrink-0"
                      aria-hidden="true"
                    />
                    Sello Renova · {modalProject.sealCode}
                  </span>
                  <span
                    className={`inline-flex rounded-full px-gutter-sm py-0.5 font-label text-label-sm whitespace-nowrap ${STATUS_PILL_CLASS[modalProject.statusLabel]}`}
                  >
                    {modalProject.statusLabel}
                  </span>
                </div>
                <h2
                  id="donate-modal-title"
                  className="font-headline text-headline-md text-light-primary"
                >
                  ¿Quieres donar a esta causa?
                </h2>
                <p className="font-label text-label-sm text-light-on-surface-variant">
                  {modalProject.title} · {modalProject.territory}
                </p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeModal}
                aria-label="Cerrar modal de donación"
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-high hover:text-light-primary transition-colors duration-150 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-gutter-lg flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-sm">
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  {modalProject.summary}
                </p>

                <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-gutter-sm">
                    <div>
                      <span className="font-title text-title-lg text-light-primary tabular-nums">
                        {formatCop(modalProject.raisedCop)} COP
                      </span>
                      <span className="font-body text-body-md text-light-on-surface-variant">
                        {" "}
                        de {formatCop(modalProject.goalCop)} (
                        {formatUsdc(copToUsdc(modalProject.goalCop))})
                      </span>
                    </div>
                    <span className="font-mono text-mono-md text-light-secondary tabular-nums">
                      {modalProgressPct}%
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
                      className="h-full rounded-full bg-light-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
                      style={{ width: `${modalProgressPct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap justify-between gap-gutter-sm text-light-on-surface-variant">
                    <span className="font-label text-label-sm tabular-nums">
                      Liberado: {formatCop(modalProject.releasedCop)}
                    </span>
                    <span className="font-label text-label-sm tabular-nums">
                      En custodia: {formatCop(modalInEscrowCop)}
                    </span>
                    <span className="font-label text-label-sm tabular-nums">
                      Faltan: {formatCop(modalRemainingCop)}
                    </span>
                  </div>
                </div>
              </div>

              <fieldset className="flex flex-col gap-gutter-sm">
                <legend className="font-label text-label-lg text-light-on-surface mb-gutter-sm">
                  Selecciona un monto (COP)
                </legend>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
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
                        className={`min-h-11 rounded-md border py-gutter-sm font-mono text-mono-md transition-colors duration-150 ease-out tabular-nums cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                          selected
                            ? "border-light-primary bg-light-surface-container-high text-light-primary"
                            : "border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary"
                        }`}
                      >
                        {formatCop(amount)}
                      </button>
                    );
                  })}
                </div>
                <p className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                  Equivalente estimado: {formatUsdc(copToUsdc(selectedAmount))}
                </p>
              </fieldset>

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
                        <div className="flex items-center gap-gutter-sm min-w-0">
                          {meta.icon === "done" ? (
                            <CheckCircle2
                              className="w-5 h-5 text-light-secondary shrink-0"
                              aria-hidden="true"
                            />
                          ) : meta.icon === "review" ? (
                            <Clock
                              className="w-5 h-5 text-light-primary shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <Lock
                              className="w-5 h-5 text-light-on-surface-variant shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className="font-label text-label-sm text-light-on-surface truncate">
                            {m.title}
                          </span>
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

              <div className="rounded-md bg-light-surface-container p-gutter-md flex items-start gap-gutter-sm border border-light-outline-variant">
                <ReceiptText
                  className="w-5 h-5 text-light-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="font-label text-label-sm text-light-on-surface-variant">
                  Tu aporte permanece en custodia y solo se libera al aprobar la
                  evidencia. Reciclando Sonrisas emite tu certificado sin exponer
                  datos personales.
                </p>
              </div>

              <WalletStatusBar compact />

              {modalProject.escrowContractId ? (
                <div className="rounded-md bg-light-surface-container-high border border-light-primary-container px-gutter-md py-2 flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-primary">
                    Contrato Trustless Work activo:
                  </span>
                  <a
                    href={stellarExpertContractUrl(
                      modalProject.escrowContractId,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-label-sm text-light-primary underline"
                  >
                    <span>
                      {shortenStellarKey(modalProject.escrowContractId, 6, 5)}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              ) : (
                <p className="font-body text-label-sm text-light-on-surface-variant">
                  Aún sin contrato de custodia activo.{" "}
                  <Link
                    href="/fundacion/donaciones"
                    className="font-semibold text-light-primary underline"
                  >
                    Configurar custodia en Portal Fundación
                  </Link>
                </p>
              )}

              <div className="flex flex-col gap-gutter-sm">
                <button
                  type="button"
                  disabled={funding}
                  onClick={() => void handleRealDonate()}
                  className="w-full min-h-11 inline-flex items-center justify-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                >
                  {funding ? (
                    <Loader2
                      className="w-5 h-5 animate-spin shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <LockOpen className="w-5 h-5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {funding
                      ? "Firmando con Varial Wallet..."
                      : `Donar ${formatCop(selectedAmount)} en custodia`}
                  </span>
                </button>
                {fundResult && (
                  <div
                    role={fundResult.kind === "err" ? "alert" : "status"}
                    className={`rounded-md p-3 font-label text-label-sm text-center flex flex-col items-center gap-1 ${
                      fundResult.kind === "ok"
                        ? "bg-light-surface-container-high text-light-primary"
                        : "bg-light-error-container text-light-on-error-container"
                    }`}
                  >
                    <span>{fundResult.text}</span>
                    {fundResult.txHash && (
                      <a
                        href={stellarExpertTxUrl(fundResult.txHash)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-mono underline"
                      >
                        <span>Ver transacción en Stellar Expert</span>
                        <ExternalLink
                          className="w-3.5 h-3.5"
                          aria-hidden="true"
                        />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
