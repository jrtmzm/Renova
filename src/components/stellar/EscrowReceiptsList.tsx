"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  FileText,
  Printer,
  ReceiptText,
  RefreshCw,
  Search,
  Wallet,
} from "lucide-react";
import type { EscrowReceipt, EscrowReceiptAction } from "@/lib/types";
import { formatCop, formatUsdc, isStellarSecretKey } from "@/lib/privacy";
import {
  shortenStellarKey,
  SOROBAN_CONTRACT_ID_REGEX,
  STELLAR_PUBLIC_KEY_REGEX,
} from "@/lib/trustlessWork";
import { useStellarWallet } from "./StellarWalletProvider";
import {
  HumanReadableReceiptModal,
  printHtmlDocument,
} from "./HumanReadableReceiptModal";

const ACTION_LABEL: Record<
  EscrowReceiptAction,
  { label: string; pill: string }
> = {
  verify: {
    label: "Verificación ($0)",
    pill: "bg-light-secondary-container text-light-primary border border-light-primary-container",
  },
  deploy: {
    label: "Contrato creado",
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

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

interface EscrowReceiptsListProps {
  title?: string;
  subtitle?: string;
  orgCode?: string;
  projectCode?: string;
  contractId?: string;
  allowLookup?: boolean;
  refreshKey?: number;
}

export function EscrowReceiptsList({
  title = "Comprobantes verificables de Trustless Work",
  subtitle = "Registro oficial de cada operación ejecutada. Compartido con Fundación Reciclando Sonrisas y la micro-fundación destinataria.",
  orgCode,
  projectCode,
  contractId,
  allowLookup = false,
  refreshKey = 0,
}: EscrowReceiptsListProps) {
  const { address: connectedWallet, connectWallet } = useStellarWallet();

  // Campos de consulta cuando la micro-fundación busca sus comprobantes
  const [lookupOrgCode, setLookupOrgCode] = useState(orgCode || "");
  const [lookupIdentifier, setLookupIdentifier] = useState(contractId || "");
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [receipts, setReceipts] = useState<EscrowReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState<EscrowReceipt | null>(
    null,
  );

  const loadReceipts = useCallback(
    async (override?: { org?: string; idOrWallet?: string }) => {
      setLookupError(null);
      const effectiveOrg = (
        override?.org !== undefined
          ? override.org
          : allowLookup
            ? lookupOrgCode
            : orgCode || ""
      ).trim();

      const effectiveExtra = (
        override?.idOrWallet !== undefined
          ? override.idOrWallet
          : allowLookup
            ? lookupIdentifier
            : contractId || ""
      ).trim();

      if (effectiveExtra && isStellarSecretKey(effectiveExtra)) {
        setLookupError(
          "¡Seguridad! Pegaste una llave secreta (S...). Usa solo tu Sello RENOVA, un Contract ID (C...) o tu dirección pública Stellar (G...).",
        );
        return;
      }

      const params = new URLSearchParams();
      if (effectiveExtra) {
        if (SOROBAN_CONTRACT_ID_REGEX.test(effectiveExtra)) {
          params.set("contractId", effectiveExtra);
        } else if (STELLAR_PUBLIC_KEY_REGEX.test(effectiveExtra)) {
          params.set("receiverAddress", effectiveExtra);
        } else {
          setLookupError(
            "El identificador adicional debe ser un Contract ID válido (56 caracteres iniciando por C) o una cuenta pública Stellar (56 caracteres iniciando por G).",
          );
          return;
        }
      } else {
        if (effectiveOrg) params.set("orgCode", effectiveOrg);
        if (!allowLookup && projectCode) params.set("projectCode", projectCode);
      }

      setLoading(true);
      try {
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
    },
    [allowLookup, lookupOrgCode, lookupIdentifier, orgCode, projectCode, contractId],
  );

  useEffect(() => {
    void loadReceipts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey, orgCode, projectCode, contractId]);

  const handlePrintAllSummary = () => {
    if (receipts.length === 0) return;
    const rowsHtml = receipts
      .map(
        (r) => `
      <tr>
        <td><strong>${escapeHtml(ACTION_LABEL[r.action].label)}</strong><br/><span style="font-size:10.5px;color:#3a4a42">${escapeHtml(formatDate(r.createdAt))}</span></td>
        <td>${escapeHtml(r.projectTitle)}${r.milestoneTitle ? `<br/><span style="font-size:10.5px;color:#3a4a42">${escapeHtml(r.milestoneTitle)}</span>` : ""}</td>
        <td style="text-align:right;font-family:monospace">${escapeHtml(formatUsdc(r.amountUsdc))}<br/><span style="font-size:10.5px;color:#3a4a42">${escapeHtml(formatCop(r.amountCop))} COP</span></td>
        <td style="font-family:monospace;font-size:10.5px">${r.contractId ? escapeHtml(shortenStellarKey(r.contractId, 6, 5)) : "Verificación"}${r.txHash ? `<br/>Tx: ${escapeHtml(shortenStellarKey(r.txHash, 6, 5))}` : ""}</td>
      </tr>`,
      )
      .join("");

    const sealUrl = `${window.location.origin}/images/sello-renova.jpg`;
    printHtmlDocument(`<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Resumen de comprobantes RENOVA</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f1f18; margin: 0; font-size: 12px; }
    .head { border-bottom: 2px solid #1d4e35; padding-bottom: 10px; margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .seal { width: 60px; height: 60px; border-radius: 50%; object-fit: cover; border: 2px solid #8cb87e; flex-shrink: 0; }
    .brand { font-size: 11px; color: #006c49; font-weight: 700; text-transform: uppercase; }
    h1 { margin: 4px 0; font-size: 18px; color: #1d4e35; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th, td { border: 1px solid #c0c9c1; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #f6f4df; font-size: 11px; color: #3a4a42; }
  </style>
</head>
<body>
  <div class="head">
    <div>
      <div class="brand">Fundación Reciclando Sonrisas · Programa RENOVA</div>
      <h1>${escapeHtml(title)}</h1>
      <div style="font-size:11px;color:#3a4a42">${lookupOrgCode ? `Sello: ${escapeHtml(lookupOrgCode)} · ` : ""}Total registros: ${receipts.length}</div>
    </div>
    <img class="seal" src="${escapeHtml(sealUrl)}" alt="Sello RENOVA" />
  </div>
  <table>
    <thead>
      <tr><th>Operación y fecha</th><th>Proyecto / Hito</th><th style="text-align:right">Monto</th><th>Respaldo</th></tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
</body>
</html>`);
  };

  return (
    <section
      id="comprobantes-trustless-work"
      className="rounded-xl bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
    >
      <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
        <div className="flex flex-col gap-1">
          <span className="inline-flex self-start items-center gap-1.5 rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-0.5 font-label text-label-sm">
            <ReceiptText className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
            <span>Comprobantes oficiales · RENOVA</span>
          </span>
          <h3 className="font-headline text-title-lg text-light-primary">
            {title}
          </h3>
          <p className="font-body text-label-sm text-light-on-surface-variant max-w-3xl">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {receipts.length > 0 && (
            <button
              type="button"
              onClick={handlePrintAllSummary}
              className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-3.5 py-1.5 font-label text-label-sm hover:bg-light-secondary cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Imprimir resumen (PDF)</span>
            </button>
          )}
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
      </div>

      {/* Formulario de consulta para micro-fundaciones (pide Sello RENOVA, Contract ID o Cuenta Stellar) */}
      {allowLookup && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadReceipts();
          }}
          className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-sm font-semibold text-light-primary">
              Datos para consultar tus comprobantes
            </span>
            <button
              type="button"
              onClick={async () => {
                const addr = connectedWallet ?? (await connectWallet());
                if (addr) {
                  setLookupIdentifier(addr);
                  void loadReceipts({ idOrWallet: addr });
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-light-primary bg-light-surface text-light-primary px-3 py-1 font-label text-[12px] hover:bg-light-secondary-container cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {connectedWallet
                  ? `Buscar con mi wallet (${shortenStellarKey(connectedWallet, 4, 4)})`
                  : "Buscar con mi Varial Wallet"}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-sm items-end">
            <label className="md:col-span-4 flex flex-col gap-1">
              <span className="font-label text-[12px] text-light-on-surface-variant">
                Código Sello RENOVA (ej. RNV-2026-084 o RNV-2026-014)
              </span>
              <input
                type="text"
                value={lookupOrgCode}
                onChange={(e) => {
                  setLookupOrgCode(e.target.value);
                  setLookupError(null);
                }}
                placeholder="RNV-2026-084"
                className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-label-sm"
              />
            </label>

            <label className="md:col-span-5 flex flex-col gap-1">
              <span className="font-label text-[12px] text-light-on-surface-variant">
                Contract ID (C...) o Cuenta receptora Stellar (G...) — opcional
              </span>
              <input
                type="text"
                spellCheck={false}
                value={lookupIdentifier}
                onChange={(e) => {
                  setLookupIdentifier(e.target.value);
                  setLookupError(null);
                }}
                placeholder="C... (56 chars) o G... (56 chars)"
                className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-label-sm"
              />
            </label>

            <div className="md:col-span-3 flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-sm hover:bg-light-secondary cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Consultar</span>
              </button>
              {(lookupOrgCode || lookupIdentifier) && (
                <button
                  type="button"
                  onClick={() => {
                    setLookupOrgCode("");
                    setLookupIdentifier("");
                    void loadReceipts({ org: "", idOrWallet: "" });
                  }}
                  className="rounded-full border border-light-outline-variant bg-light-surface px-3 py-2 font-label text-[12px] text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                >
                  Todos
                </button>
              )}
            </div>
          </div>

          {lookupError && (
            <p
              role="alert"
              className="inline-flex items-center gap-1.5 rounded bg-light-error-container text-light-on-error-container px-3 py-2 font-label text-label-sm"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{lookupError}</span>
            </p>
          )}
        </form>
      )}

      {loading && receipts.length === 0 ? (
        <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-lg text-center font-body text-label-sm text-light-on-surface-variant">
          Consultando comprobantes...
        </div>
      ) : receipts.length === 0 ? (
        <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-lg text-center flex flex-col items-center gap-1.5">
          <ReceiptText className="w-6 h-6 text-light-outline" aria-hidden="true" />
          <p className="font-label text-label-lg text-light-on-surface">
            No se encontraron comprobantes con estos datos
          </p>
          <p className="font-body text-label-sm text-light-on-surface-variant max-w-xl">
            Verifica tu código de Sello RENOVA (por ejemplo{" "}
            <code className="font-mono">RNV-2026-084</code> o{" "}
            <code className="font-mono">RNV-2026-014</code>) o pega el Contract
            ID (<code className="font-mono">C...</code>) de tu proyecto para ver
            e imprimir tus comprobantes en PDF.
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
                <th className="px-4 py-3 text-right">Documento / PDF</th>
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
                          {r.contractId &&
                          SOROBAN_CONTRACT_ID_REGEX.test(r.contractId)
                            ? `Contrato: ${shortenStellarKey(r.contractId, 5, 5)}`
                            : "Verificación de cuenta"}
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
                        <span>Ver documento / PDF</span>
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
