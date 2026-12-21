"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Lock,
  LockOpen,
  ReceiptText,
} from "lucide-react";
import type { Campaign, MilestoneStatus } from "@/lib/types";
import { copToUsdc, formatCop, formatUsdc } from "@/lib/privacy";
import { useStellarWallet } from "@/components/stellar/StellarWalletProvider";
import { WalletStatusBar } from "@/components/stellar/WalletStatusBar";
import {
  shortenStellarKey,
  stellarExpertContractUrl,
  stellarExpertTxUrl,
} from "@/lib/trustlessWork";

const AMOUNTS = [50000, 100000, 250000];

const MILESTONE_BADGE: Record<
  MilestoneStatus,
  { label: string; badgeClass: string; icon: "done" | "review" | "pending" }
> = {
  RELEASED: {
    label: "Liberado",
    badgeClass:
      "bg-light-primary-container text-light-on-primary-container",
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

function CampaignBanner() {
  return (
    <div
      role="img"
      aria-label="Dotación de tambores tradicionales y sonido portátil para jornadas ambientales comunitarias"
      className="w-full h-64 bg-gradient-to-r from-[#E5F8ED] via-[#F6F4DF] to-[#BFE3D2] flex items-center justify-center overflow-hidden border-b border-light-outline-variant"
    >
      <svg
        viewBox="0 0 720 256"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="130" cy="198" r="88" fill="#5DC092" fillOpacity="0.22" />
        <circle cx="590" cy="60" r="76" fill="#1D4E35" fillOpacity="0.1" />

        <g transform="translate(415, 58)">
          <rect x="0" y="0" width="104" height="148" rx="16" fill="#1D4E35" />
          <circle cx="52" cy="44" r="20" fill="#0F2F21" stroke="#5DC092" strokeWidth="3" />
          <circle cx="52" cy="44" r="7" fill="#BFE3D2" />
          <circle cx="52" cy="106" r="30" fill="#0F2F21" stroke="#5DC092" strokeWidth="3" />
          <circle cx="52" cy="106" r="11" fill="#5DC092" />
        </g>

        <g transform="translate(188, 70)">
          <ellipse cx="46" cy="16" rx="38" ry="11" fill="#F6F4DF" stroke="#1D4E35" strokeWidth="2.5" />
          <path
            d="M8 16L18 122C20 130 72 130 74 122L84 16C74 25 18 25 8 16Z"
            fill="#2A6A4B"
            stroke="#1D4E35"
            strokeWidth="2.5"
          />
          <path
            d="M16 48L32 62L46 50L60 62L76 48"
            stroke="#F6F4DF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        <g transform="translate(285, 88)">
          <ellipse cx="42" cy="14" rx="34" ry="10" fill="#F6F4DF" stroke="#1D4E35" strokeWidth="2.5" />
          <path
            d="M8 14L17 104C19 112 65 112 67 104L76 14C66 22 18 22 8 14Z"
            fill="#1D4E35"
            stroke="#0F1F18"
            strokeWidth="2"
          />
          <path
            d="M15 44L42 62L69 44"
            stroke="#5DC092"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        <circle cx="556" cy="142" r="7" fill="#1D4E35" fillOpacity="0.4" />
        <circle cx="576" cy="118" r="10" fill="#5DC092" fillOpacity="0.7" />
        <circle cx="152" cy="110" r="8" fill="#5DC092" fillOpacity="0.65" />
        <circle cx="132" cy="134" r="5" fill="#1D4E35" fillOpacity="0.45" />
      </svg>
    </div>
  );
}

export function ActiveCampaignSection({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const { address, connectWallet, signAndSendXdr } = useStellarWallet();
  const [selectedAmount, setSelectedAmount] = useState(100000);
  const [funding, setFunding] = useState(false);
  const [fundResult, setFundResult] = useState<{
    kind: "ok" | "err";
    text: string;
    txHash?: string;
  } | null>(null);

  const handleDonate = async () => {
    setFundResult(null);

    if (!campaign.escrowContractId) {
      setFundResult({
        kind: "err",
        text: "Primero despliega el contrato de custodia en /fundacion/donaciones para habilitar donaciones.",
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
          contractId: campaign.escrowContractId,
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
        campaignId: campaign.id,
        contractId: campaign.escrowContractId,
        title: campaign.title,
        amountCop: selectedAmount,
      });

      setFundResult({
        kind: "ok",
        text: `¡Donación confirmada! ${formatCop(selectedAmount)} (${formatUsdc(amountUsdc)}) protegidos en custodia.`,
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

  const progressPct =
    campaign.goalCop > 0
      ? Math.min(100, Math.round((campaign.raisedCop / campaign.goalCop) * 100))
      : 0;
  const inEscrowCop = Math.max(0, campaign.raisedCop - campaign.releasedCop);
  const remainingCop = Math.max(0, campaign.goalCop - campaign.raisedCop);

  return (
    <section
      id="campana"
      className="scroll-mt-24 bg-light-surface-container-low border-y border-light-outline-variant py-section"
    >
      <div className="max-w-6xl mx-auto px-page-margin">
        <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-xl">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-secondary">
              {campaign.locationLabel}
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary">
              {campaign.title}
            </h2>
          </div>
          <div className="inline-flex items-center gap-gutter-xs rounded-full bg-light-primary-container text-light-on-primary-container px-gutter-md py-gutter-xs">
            <BadgeCheck
              className="w-5 h-5 text-light-primary shrink-0"
              aria-hidden="true"
            />
            <span className="font-label text-label-sm">
              Sello Renova · {campaign.sealCode}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            <article className="rounded-lg bg-light-surface border border-light-outline-variant overflow-hidden">
              <CampaignBanner />
              <div className="p-gutter-lg flex flex-col gap-gutter-md">
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  {campaign.problemStatement}
                </p>

                <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-gutter-sm">
                    <div>
                      <span className="font-headline text-headline-md text-light-primary tabular-nums">
                        {formatCop(campaign.raisedCop)} COP
                      </span>
                      <span className="font-body text-body-md text-light-on-surface-variant">
                        {" "}
                        recaudados de {formatCop(campaign.goalCop)} (
                        {formatUsdc(campaign.goalUsdc)})
                      </span>
                    </div>
                    <span className="font-mono text-mono-md text-light-secondary tabular-nums">
                      {progressPct}% financiado
                    </span>
                  </div>
                  <div
                    className="w-full h-3 rounded-full bg-light-surface-container-high overflow-hidden"
                    role="progressbar"
                    aria-valuenow={progressPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Progreso de financiamiento del proyecto"
                  >
                    <div
                      className="h-full rounded-full bg-light-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap justify-between gap-gutter-sm text-light-on-surface-variant">
                    <span className="font-label text-label-sm tabular-nums">
                      Liberado: {formatCop(campaign.releasedCop)}
                    </span>
                    <span className="font-label text-label-sm tabular-nums">
                      En custodia: {formatCop(inEscrowCop)}
                    </span>
                    <span className="font-label text-label-sm tabular-nums">
                      Faltan: {formatCop(remainingCop)}
                    </span>
                  </div>
                </div>
              </div>
            </article>

            <div className="flex flex-col gap-gutter-md">
              <h3 className="font-title text-title-lg text-light-on-surface">
                Hitos de liberación del proyecto
              </h3>

              {campaign.milestones.map((m) => {
                const meta = MILESTONE_BADGE[m.status];
                return (
                  <div
                    key={m.index}
                    className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
                  >
                    <div className="flex items-start gap-gutter-md">
                      {meta.icon === "done" ? (
                        <CheckCircle2
                          className="w-6 h-6 text-light-secondary shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      ) : meta.icon === "review" ? (
                        <Clock
                          className="w-6 h-6 text-light-primary shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <Lock
                          className="w-6 h-6 text-light-on-surface-variant shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      )}
                      <div>
                        <p className="font-label text-label-lg text-light-on-surface">
                          {m.title}
                        </p>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          {m.description}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-gutter-sm">
                      <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                        {formatCop(m.amountCop)}
                      </span>
                      <span
                        className={`rounded-full px-gutter-md py-gutter-xs font-label text-label-sm whitespace-nowrap shrink-0 ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <article className="rounded-lg bg-light-surface border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
              <header className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-secondary uppercase tracking-wide">
                  Aporte protegido · RENOVA
                </span>
                <h3 className="font-headline text-headline-md text-light-primary">
                  Aportar al fondo del proyecto
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Tu aporte permanece en custodia y solo se libera al aprobar la
                  evidencia de cada hito.
                </p>
              </header>

              <fieldset className="flex flex-col gap-gutter-sm">
                <legend className="font-label text-label-lg text-light-on-surface mb-gutter-sm">
                  Selecciona un monto (COP)
                </legend>
                <div className="grid grid-cols-3 gap-gutter-sm">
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

              <div className="rounded-md bg-light-surface-container p-gutter-md flex flex-col gap-gutter-xs border border-light-outline-variant">
                <div className="flex items-center gap-gutter-sm">
                  <ReceiptText
                    className="w-5 h-5 text-light-primary shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-label text-label-lg text-light-on-surface">
                    Certificado y cumplimiento
                  </span>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Reciclando Sonrisas gestiona la verificación previa y emite tu
                  certificado de donación. Ningún dato personal se hace público.
                </p>
              </div>

              <WalletStatusBar compact />

              {campaign.escrowContractId ? (
                <div className="rounded-md bg-light-surface-container-high border border-light-primary-container px-gutter-md py-2 flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-light-primary">
                    Escrow activo:
                  </span>
                  <a
                    href={stellarExpertContractUrl(campaign.escrowContractId)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-label-sm text-light-primary underline"
                  >
                    <span>{shortenStellarKey(campaign.escrowContractId, 6, 5)}</span>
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

              <footer className="flex flex-col gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => void handleDonate()}
                  disabled={funding}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md font-label text-label-lg transition-colors duration-150 ease-out hover:bg-light-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary disabled:opacity-60 cursor-pointer"
                >
                  {funding ? (
                    <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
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
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                )}
              </footer>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
