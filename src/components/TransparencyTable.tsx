"use client";

import { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  ShieldCheck,
  Vault,
} from "lucide-react";
import type { LedgerMovement, LedgerStatus } from "@/lib/types";
import { formatCop } from "@/lib/privacy";
import { stellarExpertTxUrl } from "@/lib/trustlessWork";

type FilterValue = "ALL" | LedgerStatus;

const STATUS_META: Record<
  LedgerStatus,
  {
    label: string;
    pill: string;
    amount: string;
    bar: string;
    iconBg: string;
    icon: "done" | "review" | "escrow";
  }
> = {
  Liberado: {
    label: "Liberado",
    pill: "bg-light-primary-container text-light-on-primary-container",
    amount: "text-light-primary",
    bar: "bg-light-primary",
    iconBg: "bg-light-primary-container text-light-primary",
    icon: "done",
  },
  "En escrow": {
    label: "En custodia",
    pill: "bg-light-surface-container-high text-light-primary",
    amount: "text-light-on-surface",
    bar: "bg-light-secondary",
    iconBg: "bg-light-surface-container-high text-light-secondary",
    icon: "escrow",
  },
  "En revisión": {
    label: "En revisión",
    pill: "bg-light-surface-container border border-light-outline-variant text-light-on-surface",
    amount: "text-light-on-surface",
    bar: "bg-mint-emerald",
    iconBg:
      "bg-light-surface-container border border-light-outline-variant text-light-primary",
    icon: "review",
  },
};

const FILTER_OPTIONS: Array<{ value: FilterValue; label: string }> = [
  { value: "ALL", label: "Todos" },
  { value: "Liberado", label: "Liberado" },
  { value: "En escrow", label: "En custodia" },
  { value: "En revisión", label: "En revisión" },
];

function StatusIcon({ kind }: { kind: "done" | "review" | "escrow" }) {
  if (kind === "done") return <CheckCircle2 className="w-5 h-5" aria-hidden="true" />;
  if (kind === "review") return <Clock className="w-5 h-5" aria-hidden="true" />;
  return <Vault className="w-5 h-5" aria-hidden="true" />;
}

export function TransparencyTable({ entries }: { entries: LedgerMovement[] }) {
  const [filter, setFilter] = useState<FilterValue>("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const summary = useMemo(() => {
    let escrow = 0;
    let released = 0;
    let reviewing = 0;

    for (const row of entries) {
      if (row.status === "Liberado") released += row.amountCop;
      else if (row.status === "En revisión") reviewing += row.amountCop;
      else escrow += row.amountCop;
    }

    const totalVolume = escrow + released + reviewing;
    return {
      escrow,
      released,
      reviewing,
      totalVolume,
      releasedPct:
        totalVolume > 0 ? Math.round((released / totalVolume) * 100) : 0,
      reviewingPct:
        totalVolume > 0 ? Math.round((reviewing / totalVolume) * 100) : 0,
      escrowPct: totalVolume > 0 ? Math.round((escrow / totalVolume) * 100) : 0,
    };
  }, [entries]);

  const counts = useMemo(() => {
    const map: Record<FilterValue, number> = {
      ALL: entries.length,
      Liberado: 0,
      "En escrow": 0,
      "En revisión": 0,
    };
    for (const row of entries) {
      map[row.status] += 1;
    }
    return map;
  }, [entries]);

  const filteredEntries = useMemo(() => {
    if (filter === "ALL") return entries;
    return entries.filter((row) => row.status === filter);
  }, [entries, filter]);

  async function handleCopyHash(entry: LedgerMovement) {
    try {
      await navigator.clipboard.writeText(entry.hash);
      setCopiedId(entry.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === entry.id ? null : prev));
      }, 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  return (
    <section
      id="transparencia"
      className="scroll-mt-24 max-w-6xl mx-auto px-page-margin py-section"
    >
      {/* Encabezado */}
      <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-xl">
        <div className="flex flex-col gap-gutter-xs max-w-2xl">
          <span className="eco-badge-smile inline-flex items-center gap-1.5 self-start rounded-full px-3.5 py-1 font-label text-label-sm">
            <ShieldCheck className="w-3.5 h-3.5 text-botanical-emerald" aria-hidden="true" />
            <span>Rendición de cuentas verificable</span>
          </span>
          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary text-balance">
            Registro público de transparencia
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            Sigue el movimiento de cada aporte desde su ingreso hasta la
            liberación por hitos aprobados, sin exponer datos personales.
          </p>
        </div>
        <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-md text-light-primary bg-light-surface border border-leaf-sage/60 px-gutter-md py-1.5 rounded-full shadow-xs">
          <ShieldCheck className="w-4 h-4 text-botanical-emerald shrink-0" aria-hidden="true" />
          <span>Auditoría abierta</span>
        </span>
      </div>

      {/* KPIs + barra segmentada */}
      <div className="eco-card rounded-[24px] p-gutter-lg mb-gutter-lg flex flex-col gap-gutter-lg">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
          <div className="relative overflow-hidden rounded-2xl bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-1.5">
            <div aria-hidden="true" className="absolute top-0 left-0 right-0 h-1 bg-botanical-emerald" />
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Aportes en custodia
              </span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-light-secondary-container text-botanical-emerald">
                <Vault className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
            <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
              {formatCop(summary.escrow)} COP
            </span>
            <span className="font-label text-label-sm text-light-secondary tabular-nums">
              {counts["En escrow"]} movimiento
              {counts["En escrow"] === 1 ? "" : "s"}
            </span>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#e8f6ec] to-[#d3ecd8]/80 border border-leaf-sage/60 p-gutter-md flex flex-col gap-1.5">
            <div aria-hidden="true" className="absolute top-0 left-0 right-0 h-1 bg-light-primary" />
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-light-on-primary-container">
                Liberado por hitos
              </span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-light-surface text-light-primary shadow-xs">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
            <span className="font-headline text-headline-md text-light-primary tabular-nums">
              {formatCop(summary.released)} COP
            </span>
            <span className="font-label text-label-sm text-light-primary tabular-nums">
              {counts.Liberado} aprobación
              {counts.Liberado === 1 ? "" : "es"}
            </span>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#fff4e6]/75 to-[#f6f5e8] border border-warm-smile/60 p-gutter-md flex flex-col gap-1.5">
            <div aria-hidden="true" className="absolute top-0 left-0 right-0 h-1 bg-warm-smile" />
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                En revisión técnica
              </span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-light-surface text-light-primary shadow-xs">
                <Clock className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
            <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
              {formatCop(summary.reviewing)} COP
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
              {counts["En revisión"]} soporte
              {counts["En revisión"] === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <div
            className="flex h-3 w-full overflow-hidden rounded-full bg-light-surface-container-high gap-0.5"
            aria-label="Distribución de movimientos registrados"
            role="img"
          >
            {summary.releasedPct > 0 && (
              <div
                className="h-full bg-light-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
                style={{ width: `${summary.releasedPct}%` }}
              />
            )}
            {summary.escrowPct > 0 && (
              <div
                className="h-full bg-light-secondary transition-[width] duration-300 ease-out motion-reduce:transition-none"
                style={{ width: `${summary.escrowPct}%` }}
              />
            )}
            {summary.reviewingPct > 0 && (
              <div
                className="h-full bg-mint-emerald transition-[width] duration-300 ease-out motion-reduce:transition-none"
                style={{ width: `${summary.reviewingPct}%` }}
              />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-gutter-lg gap-y-1 font-label text-label-sm text-light-on-surface-variant tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full bg-light-primary"
                aria-hidden="true"
              />
              Liberado ({summary.releasedPct}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full bg-light-secondary"
                aria-hidden="true"
              />
              En custodia ({summary.escrowPct}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full bg-mint-emerald"
                aria-hidden="true"
              />
              En revisión ({summary.reviewingPct}%)
            </span>
          </div>
        </div>
      </div>

      {/* Filtros por estado */}
      <div
        className="flex flex-wrap items-center gap-gutter-sm mb-gutter-md"
        role="group"
        aria-label="Filtrar movimientos por estado"
      >
        {FILTER_OPTIONS.map((opt) => {
          const isActive = filter === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => setFilter(opt.value)}
              className={`inline-flex min-h-10 items-center gap-gutter-xs rounded-full border px-gutter-md py-1.5 font-label text-label-sm transition-colors duration-150 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                isActive
                  ? "border-light-primary bg-light-primary text-light-on-primary"
                  : "border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-primary hover:bg-light-secondary-container"
              }`}
            >
              <span>{opt.label}</span>
              <span
                className={`font-mono tabular-nums ${
                  isActive
                    ? "text-light-on-primary/85"
                    : "text-light-on-surface-variant"
                }`}
              >
                {counts[opt.value]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Línea de tiempo verificable */}
      <div className="eco-card rounded-[24px] overflow-hidden">
        {filteredEntries.length === 0 ? (
          <div className="px-gutter-lg py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant">
            No hay movimientos registrados con este filtro.
          </div>
        ) : (
          <ul className="divide-y divide-light-outline-variant">
            {filteredEntries.map((row) => {
              const meta = STATUS_META[row.status];
              const isCopied = copiedId === row.id;

              return (
                <li
                  key={row.id}
                  className="p-gutter-md sm:p-gutter-lg flex flex-col sm:flex-row sm:items-center gap-gutter-md hover:bg-light-surface-container-low/80 transition-colors duration-150 ease-out"
                >
                  <div className="flex items-start gap-gutter-md flex-1 min-w-0">
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${meta.iconBg}`}
                    >
                      <StatusIcon kind={meta.icon} />
                    </span>
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-gutter-xs">
                        <span
                          className={`inline-flex rounded-full px-gutter-sm py-0.5 font-label text-label-sm whitespace-nowrap ${meta.pill}`}
                        >
                          {meta.label}
                        </span>
                        <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                          {row.dateLabel}
                        </span>
                      </div>

                      <p className="font-title text-label-lg text-light-on-surface">
                        {row.movement}
                      </p>

                      <div className="flex flex-wrap items-center gap-gutter-xs">
                        <span className="font-label text-label-sm text-light-on-surface-variant">
                          Comprobante:
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyHash(row)}
                          aria-label={`Copiar comprobante ${row.hash}`}
                          className="inline-flex items-center gap-1 rounded-md border border-light-outline-variant bg-light-surface-container-low px-2 py-0.5 font-mono text-label-sm text-light-secondary hover:border-light-primary hover:text-light-primary transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                        >
                          <span>{isCopied ? "Copiado" : row.hash}</span>
                          {isCopied ? (
                            <Check
                              className="w-3.5 h-3.5 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <Copy
                              className="w-3.5 h-3.5 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                        {row.txHash && (
                          <a
                            href={stellarExpertTxUrl(row.txHash)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-light-outline-variant bg-light-surface-container-low px-2 py-0.5 font-label text-label-sm text-light-secondary hover:border-light-primary hover:text-light-primary transition-colors duration-150"
                          >
                            <span>Stellar Expert</span>
                            <ExternalLink
                              className="w-3.5 h-3.5 shrink-0"
                              aria-hidden="true"
                            />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="sm:text-right pl-14 sm:pl-0 shrink-0">
                    <p
                      className={`font-headline text-title-lg tabular-nums whitespace-nowrap ${meta.amount}`}
                    >
                      {formatCop(row.amountCop)}
                    </p>
                    <p className="font-label text-label-sm text-light-on-surface-variant">
                      COP
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Aviso de privacidad */}
      <div className="mt-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
        <ShieldCheck
          className="w-5 h-5 text-light-primary shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <p className="font-label text-label-sm text-light-on-surface-variant">
          Por privacidad, aquí solo publicamos montos, estados y huellas
          criptográficas de verificación. Los nombres, facturas y datos
          personales de donantes y beneficiarios nunca se exponen públicamente.
        </p>
      </div>
    </section>
  );
}
