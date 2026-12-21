"use client";

import { useCallback, useEffect, useState } from "react";
import {
  FileText,
  ReceiptText,
  RefreshCw,
} from "lucide-react";
import type { EscrowReceipt, EscrowReceiptAction } from "@/lib/types";
import { formatCop, formatUsdc } from "@/lib/privacy";
import { shortenStellarKey } from "@/lib/trustlessWork";
import { HumanReadableReceiptModal } from "./HumanReadableReceiptModal";

const ACTION_LABEL: Record<
  EscrowReceiptAction,
  { label: string; pill: string }
> = {
  verify: {
    label: "Verificación ($0)",
    pill: "bg-light-secondary-container text-light-primary border border-light-primary-container",
  },
  deploy: {
    label: "Escrow desplegado",
    pill: "bg-light-surface-container text-light-primary border border-light-outline-variant",
  },
  fund: {
    label: "Fondeo en custodia",
    pill: "bg-light-secondary-container text-light-primary",
  },
  evidence: {
    label: "Evidencia on-chain",
    pill: "bg-light-surface-container-low text-light-on-surface border border-light-outline-variant",
  },
  approve: {
    label: "Hito aprobado",
    pill: "bg-light-surface-container-high text-light-primary",
  },
  release: {
    label: "Pago liberado",
    pill: "bg-light-primary-container text-light-on-primary-container",
  },
};

function formatDate(iso: string): string {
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

interface EscrowReceiptsListProps {
  title?: string;
  subtitle?: string;
  orgCode?: string;
  projectCode?: string;
  contractId?: string;
  refreshKey?: number;
}

export function EscrowReceiptsList({
  title = "Comprobantes verificables de Trustless Work",
  subtitle = "Registro oficial de cada operación ejecutada. Compartido con Fundación Reciclando Sonrisas y la micro-fundación destinataria.",
  orgCode,
  projectCode,
  contractId,
  refreshKey = 0,
}: EscrowReceiptsListProps) {
  const [receipts, setReceipts] = useState<EscrowReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState<EscrowReceipt | null>(
    null,
  );

  const loadReceipts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (orgCode) params.set("orgCode", orgCode);
      if (projectCode) params.set("projectCode", projectCode);
      if (contractId) params.set("contractId", contractId);

      const query = params.toString();
      const res = await fetch(`/api/receipts${query ? `?${query}` : ""}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as { receipts?: EscrowReceipt[] };
      if (res.ok && Array.isArray(json.receipts)) {
        setReceipts(json.receipts);
      }
    } catch {
      // keep previous receipts
    } finally {
      setLoading(false);
    }
  }, [orgCode, projectCode, contractId]);

  useEffect(() => {
    void loadReceipts();
  }, [loadReceipts, refreshKey]);

  return (
    <section
      id="comprobantes-trustless-work"
      className="rounded-xl bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
    >
      <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
        <div className="flex flex-col gap-1">
          <span className="inline-flex self-start items-center gap-1.5 rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-0.5 font-label text-label-sm">
            <ReceiptText className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
            <span>Comprobantes Trustless Work · Stellar</span>
          </span>
          <h3 className="font-headline text-title-lg text-light-primary">
            {title}
          </h3>
          <p className="font-body text-label-sm text-light-on-surface-variant max-w-3xl">
            {subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadReceipts()}
          className="inline-flex items-center gap-1.5 rounded-full border border-light-outline bg-light-surface text-light-primary px-3.5 py-1.5 font-label text-label-sm hover:bg-light-secondary-container cursor-pointer"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>Actualizar ({receipts.length})</span>
        </button>
      </div>

      {loading && receipts.length === 0 ? (
        <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-lg text-center font-body text-label-sm text-light-on-surface-variant">
          Consultando comprobantes de Trustless Work...
        </div>
      ) : receipts.length === 0 ? (
        <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-lg text-center flex flex-col items-center gap-1.5">
          <ReceiptText className="w-6 h-6 text-light-outline" aria-hidden="true" />
          <p className="font-label text-label-lg text-light-on-surface">
            Aún no hay comprobantes on-chain registrados
          </p>
          <p className="font-body text-label-sm text-light-on-surface-variant max-w-xl">
            Cada vez que se despliegue un contrato, se consigne al escrow o se
            libere un pago en Trustless Work, el comprobante oficial con hash de
            Stellar aparecerá automáticamente aquí.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto scrollbar-minimal rounded-lg border border-light-outline-variant">
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="bg-light-surface-container border-b border-light-outline-variant font-label text-label-sm text-light-on-surface">
                <th className="px-4 py-3">Fecha y operación</th>
                <th className="px-4 py-3">Proyecto / Hito</th>
                <th className="px-4 py-3">Monto</th>
                <th className="px-4 py-3">Contrato / Cuenta receptora</th>
                <th className="px-4 py-3 text-right">Comprobante</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {receipts.map((r) => {
                const badge = ACTION_LABEL[r.action];
                return (
                  <tr
                    key={r.id}
                    className="bg-light-surface hover:bg-light-surface-container-low/70 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <span
                          className={`inline-flex self-start rounded-full px-2.5 py-0.5 font-label text-[12px] ${badge.pill}`}
                        >
                          {badge.label}
                        </span>
                        <span className="font-mono text-[12px] text-light-on-surface-variant">
                          {formatDate(r.createdAt)}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-title text-label-lg font-semibold text-light-on-surface">
                          {r.projectTitle}
                        </span>
                        <span className="font-body text-[12px] text-light-on-surface-variant">
                          {r.milestoneTitle
                            ? r.milestoneTitle
                            : `${r.recipientOrgName} (${r.recipientOrgCode})`}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      <div className="flex flex-col">
                        <span className="text-label-lg font-semibold text-light-primary">
                          {formatUsdc(r.amountUsdc)}
                        </span>
                        <span className="text-[12px] text-light-on-surface-variant">
                          ≈ {formatCop(r.amountCop)} COP
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px]">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-light-on-surface">
                          Contrato: {shortenStellarKey(r.contractId, 5, 5)}
                        </span>
                        {r.receiverAddress && (
                          <span className="text-light-on-surface-variant">
                            Receptor: {shortenStellarKey(r.receiverAddress, 5, 5)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedReceipt(r)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-3.5 py-1.5 font-label text-[12px] hover:bg-light-secondary cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Ver documento</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <HumanReadableReceiptModal
        receipt={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />
    </section>
  );
}
