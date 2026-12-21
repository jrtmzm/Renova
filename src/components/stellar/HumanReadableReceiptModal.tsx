"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Printer,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import type { EscrowReceipt, EscrowReceiptAction } from "@/lib/types";
import { formatCop, formatUsdc } from "@/lib/privacy";
import {
  shortenStellarKey,
  stellarExpertContractUrl,
  stellarExpertTxUrl,
} from "@/lib/trustlessWork";

function formatFullDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-CO", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

interface HumanExplanation {
  documentTitle: string;
  badge: string;
  whatHappened: string;
  moneyLocation: string;
  movesMoney: boolean;
  nextStep: string;
}

function describeReceiptInPlainSpanish(
  receipt: EscrowReceipt,
): HumanExplanation {
  const cop = formatCop(receipt.amountCop);
  const usdc = formatUsdc(receipt.amountUsdc);
  const milestone = receipt.milestoneTitle || "el hito seleccionado";

  const map: Record<EscrowReceiptAction, HumanExplanation> = {
    deploy: {
      documentTitle: "Constancia de apertura de custodia del proyecto",
      badge: "Contrato creado",
      whatHappened: `Se creó una cuenta de custodia exclusiva para el proyecto «${receipt.projectTitle}» con las reglas de desembolso por hitos y la cuenta receptora de ${receipt.recipientOrgName}. En este paso todavía no se transfirió dinero.`,
      moneyLocation:
        "Cuenta de custodia creada y lista para recibir fondos (saldo inicial $0).",
      movesMoney: false,
      nextStep:
        "El siguiente paso es consignar los fondos al contrato para respaldar los hitos del proyecto.",
    },
    fund: {
      documentTitle: "Comprobante de consignación en custodia",
      badge: "Fondos en custodia",
      whatHappened: `Se consignaron ${cop} COP (${usdc}) dentro de la cuenta de custodia del proyecto «${receipt.projectTitle}». El dinero queda resguardado de forma segura y solo podrá liberarse cuando Fundación Reciclando Sonrisas apruebe el cumplimiento de cada hito.`,
      moneyLocation: `Resguardado en custodia segura del proyecto (${cop} COP / ${usdc}). Aún no entregado a la micro-fundación.`,
      movesMoney: true,
      nextStep:
        "Cuando la micro-fundación cargue las evidencias del hito y Fundación las apruebe, se podrá liberar el tramo correspondiente.",
    },
    evidence: {
      documentTitle: "Constancia de registro de evidencia",
      badge: "Evidencia registrada",
      whatHappened: `${receipt.recipientOrgName} registró la evidencia de cumplimiento para «${milestone}» del proyecto «${receipt.projectTitle}». Solo se publicó una huella digital de verificación sin exponer datos personales.`,
      moneyLocation:
        "Los fondos continúan resguardados en custodia mientras Fundación Reciclando Sonrisas revisa la evidencia.",
      movesMoney: false,
      nextStep:
        "Fundación Reciclando Sonrisas revisará los soportes adjuntos para aprobar el hito o solicitar ajustes.",
    },
    approve: {
      documentTitle: "Constancia de aprobación de hito",
      badge: "Hito aprobado",
      whatHappened: `Fundación Reciclando Sonrisas revisó y aprobó formalmente los soportes de «${milestone}» del proyecto «${receipt.projectTitle}».`,
      moneyLocation:
        "Los fondos siguen en la cuenta de custodia, ya habilitados para realizar el desembolso de este hito.",
      movesMoney: false,
      nextStep:
        "Ya puedes ejecutar el botón de liberación para transferir este tramo a la cuenta receptora de la micro-fundación.",
    },
    release: {
      documentTitle: "Comprobante oficial de desembolso entregado",
      badge: "Pago liberado",
      whatHappened: `Se transfirieron ${cop} COP (${usdc}) desde la cuenta de custodia del proyecto «${receipt.projectTitle}» hacia la cuenta receptora de ${receipt.recipientOrgName}, por el cumplimiento aprobado de «${milestone}».`,
      moneyLocation: `Entregado en la cuenta receptora de ${receipt.recipientOrgName}${receipt.receiverAddress ? ` (${shortenStellarKey(receipt.receiverAddress, 6, 5)})` : ""}.`,
      movesMoney: true,
      nextStep:
        "Este comprobante queda guardado tanto en Pagos de Fundación como en Mis proyectos de la micro-fundación y en el Portal de transparencia.",
    },
    verify: {
      documentTitle: "Constancia de verificación de conexión",
      badge: "Conexión verificada ($0)",
      whatHappened: `Se confirmó correctamente la conexión entre RENOVA, la contraseña operativa y la firma electrónica de Varial Wallet para «${receipt.projectTitle}» sin transferir dinero.`,
      moneyLocation: "Sin movimiento de dinero ($0 COP / 0.00 USDC).",
      movesMoney: false,
      nextStep:
        "La cuenta está lista para desplegar contratos, consignar fondos o liberar pagos por hitos.",
    },
  };

  return map[receipt.action];
}

function buildPlainTextDocument(
  receipt: EscrowReceipt,
  info: HumanExplanation,
): string {
  const lines = [
    "================================================================",
    "FUNDACION RECICLANDO SONRISAS · PROGRAMA RENOVA",
    info.documentTitle.toUpperCase(),
    "================================================================",
    `Comprobante No.: ${receipt.id}`,
    `Fecha y hora:    ${formatFullDate(receipt.createdAt)}`,
    `Estado:          Confirmado (${info.badge})`,
    "",
    "1. RESUMEN DE LA OPERACION",
    info.whatHappened,
    "",
    "2. DATOS DEL PROYECTO Y BENEFICIARIO",
    `Proyecto:        ${receipt.projectTitle} (${receipt.projectCode})`,
    `Organizacion:    ${receipt.recipientOrgName} (${receipt.recipientOrgCode})`,
    ...(receipt.milestoneTitle ? [`Hito:            ${receipt.milestoneTitle}`] : []),
    `Monto operacion: ${
      info.movesMoney
        ? `${formatCop(receipt.amountCop)} COP (${formatUsdc(receipt.amountUsdc)})`
        : "$0 COP (sin transferencia de fondos en este paso)"
    }`,
    `Estado del dinero: ${info.moneyLocation}`,
    "",
  ];

  if (receipt.milestonesSummary && receipt.milestonesSummary.length > 0) {
    lines.push("3. PLAN DE HITOS ACORDADO EN EL CONTRATO");
    for (const ms of receipt.milestonesSummary) {
      lines.push(
        `   - Hito ${ms.order}: ${ms.title} -> ${formatCop(ms.amountCop)} COP (${formatUsdc(ms.amountUsdc)})`,
      );
    }
    lines.push("");
  }

  lines.push(
    "4. SIGUIENTE PASO",
    info.nextStep,
    "",
    "5. RESPALDO Y SEGURIDAD (REFERENCIAS TECNICAS)",
    `Autorizacion:    ${
      receipt.authorizedByPassword
        ? "Contrasena operativa de Fundacion + Firma electronica Varial Wallet"
        : "Firma electronica no custodial Varial Wallet"
    }`,
    `Privacidad:      Cero datos personales expuestos en blockchain.`,
    ...(receipt.contractId ? [`Codigo contrato: ${receipt.contractId}`] : []),
    ...(receipt.txHash ? [`Codigo recibo:   ${receipt.txHash}`] : []),
    ...(receipt.receiverAddress
      ? [`Cuenta receptora: ${receipt.receiverAddress}`]
      : []),
    ...(receipt.evidenceHash
      ? [`Huella evidencia: ${receipt.evidenceHash}`]
      : []),
    "================================================================",
  );

  return lines.join("\n");
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildPrintableReceiptHtml(
  receipt: EscrowReceipt,
  info: HumanExplanation,
): string {
  const milestonesHtml =
    receipt.milestonesSummary && receipt.milestonesSummary.length > 0
      ? `
        <div class="box">
          <h3>Plan de hitos definido en este contrato</h3>
          <table>
            <thead>
              <tr><th>Hito</th><th>Descripción</th><th style="text-align:right">Monto</th></tr>
            </thead>
            <tbody>
              ${receipt.milestonesSummary
                .map(
                  (ms) => `
                <tr>
                  <td><strong>Hito ${ms.order}</strong></td>
                  <td>${escapeHtml(ms.title)}</td>
                  <td style="text-align:right;font-family:monospace">${escapeHtml(formatCop(ms.amountCop))} COP (${escapeHtml(formatUsdc(ms.amountUsdc))})</td>
                </tr>`,
                )
                .join("")}
            </tbody>
          </table>
        </div>`
      : "";

  const techLines = [
    receipt.contractId
      ? `<div><strong>Código de contrato:</strong> <code>${escapeHtml(receipt.contractId)}</code></div>`
      : "",
    receipt.txHash
      ? `<div><strong>Código único de transacción:</strong> <code>${escapeHtml(receipt.txHash)}</code></div>`
      : "",
    receipt.receiverAddress
      ? `<div><strong>Cuenta receptora:</strong> <code>${escapeHtml(receipt.receiverAddress)}</code></div>`
      : "",
    receipt.evidenceHash
      ? `<div><strong>Huella digital de evidencia:</strong> <code>${escapeHtml(receipt.evidenceHash)}</code></div>`
      : "",
  ]
    .filter(Boolean)
    .join("");

  const sealImgUrl =
    typeof window !== "undefined" && window.location?.origin
      ? `${window.location.origin}/images/sello-renova.jpg`
      : "/images/sello-renova.jpg";

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Comprobante RENOVA #${escapeHtml(receipt.id)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0f1f18;
      background: #ffffff;
      font-size: 12.5px;
      line-height: 1.45;
    }
    .sheet { max-width: 720px; margin: 0 auto; }
    .header {
      border-bottom: 2px solid #1d4e35;
      padding-bottom: 10px;
      margin-bottom: 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
    }
    .header-seal {
      width: 68px;
      height: 68px;
      border-radius: 50%;
      object-fit: cover;
      border: 2px solid #8cb87e;
      flex-shrink: 0;
    }
    .brand { font-size: 11px; color: #006c49; font-weight: 700; letter-spacing: 0.4px; text-transform: uppercase; }
    .badge {
      display: inline-block;
      background: #bfe3d2;
      color: #0f1f18;
      border-radius: 999px;
      padding: 2px 10px;
      font-size: 11px;
      font-weight: 700;
      margin-right: 8px;
    }
    h1 { margin: 6px 0 4px; font-size: 20px; color: #1d4e35; }
    .meta { font-family: monospace; font-size: 11px; color: #3a4a42; }
    .highlight {
      background: #e5f8ed;
      border: 1px solid #bfe3d2;
      border-radius: 10px;
      padding: 12px 14px;
      margin-bottom: 14px;
    }
    .highlight h2 { margin: 0 0 4px; font-size: 12px; color: #1d4e35; text-transform: uppercase; }
    .highlight p { margin: 0; font-size: 13px; }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-bottom: 14px;
    }
    .card {
      background: #fdfcf8;
      border: 1px solid #c0c9c1;
      border-radius: 8px;
      padding: 10px 12px;
    }
    .label { font-size: 10.5px; color: #3a4a42; text-transform: uppercase; font-weight: 600; margin-bottom: 3px; }
    .val { font-size: 13.5px; font-weight: 700; color: #0f1f18; }
    .sub { font-size: 11.5px; color: #3a4a42; margin-top: 2px; }
    .amount { font-size: 17px; font-weight: 800; color: #1d4e35; }
    .box {
      border: 1px solid #c0c9c1;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 12px;
      page-break-inside: avoid;
    }
    .box h3 { margin: 0 0 6px; font-size: 12px; color: #1d4e35; }
    table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
    th, td { padding: 5px 6px; border-bottom: 1px solid #e2e8e4; text-align: left; }
    th { font-size: 10.5px; color: #3a4a42; background: #f6f4df; }
    .tech { font-size: 10.5px; color: #3a4a42; word-break: break-all; }
    .tech code { font-family: monospace; color: #1d4e35; }
    .footer {
      margin-top: 14px;
      padding-top: 8px;
      border-top: 1px solid #c0c9c1;
      font-size: 10.5px;
      color: #3a4a42;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div><span class="badge">${escapeHtml(info.badge)}</span><span class="brand">Fundación Reciclando Sonrisas · Programa RENOVA</span></div>
        <h1>${escapeHtml(info.documentTitle)}</h1>
        <div class="meta">Comprobante #${escapeHtml(receipt.id)} · ${escapeHtml(formatFullDate(receipt.createdAt))}</div>
      </div>
      <img class="header-seal" src="${escapeHtml(sealImgUrl)}" alt="Sello RENOVA" />
    </div>

    <div class="highlight">
      <h2>¿Qué se realizó en esta operación?</h2>
      <p>${escapeHtml(info.whatHappened)}</p>
    </div>

    <div class="grid">
      <div class="card">
        <div class="label">Proyecto</div>
        <div class="val">${escapeHtml(receipt.projectTitle)}</div>
        <div class="sub">Código: ${escapeHtml(receipt.projectCode)}</div>
      </div>
      <div class="card">
        <div class="label">Organización beneficiaria</div>
        <div class="val">${escapeHtml(receipt.recipientOrgName)}</div>
        <div class="sub">Sello: ${escapeHtml(receipt.recipientOrgCode)}</div>
      </div>
      <div class="card">
        <div class="label">Monto de la operación</div>
        ${
          info.movesMoney
            ? `<div class="amount">${escapeHtml(formatCop(receipt.amountCop))} COP</div><div class="sub">Equivalente en custodia: ${escapeHtml(formatUsdc(receipt.amountUsdc))}</div>`
            : `<div class="amount">$0 COP</div><div class="sub">Sin transferencia de dinero en este paso</div>`
        }
      </div>
      <div class="card">
        <div class="label">Estado actual del dinero</div>
        <div class="sub" style="color:#0f1f18;font-weight:600">${escapeHtml(info.moneyLocation)}</div>
      </div>
    </div>

    ${
      receipt.milestoneTitle
        ? `<div class="box"><h3>Hito asociado</h3><div>${escapeHtml(receipt.milestoneTitle)}</div></div>`
        : ""
    }

    ${milestonesHtml}

    <div class="box">
      <h3>Siguiente paso y autorización</h3>
      <div>${escapeHtml(info.nextStep)}</div>
      <div class="sub" style="margin-top:5px">${
        receipt.authorizedByPassword
          ? "Autorizado con contraseña operativa de Fundación Reciclando Sonrisas y firma electrónica en Varial Wallet. Ningún dato personal fue expuesto."
          : "Firmado de forma segura con Varial Wallet. Ningún dato personal fue expuesto."
      }</div>
    </div>

    ${
      techLines
        ? `<div class="box tech"><h3>Referencias técnicas de respaldo</h3>${techLines}</div>`
        : ""
    }

    <div class="footer">
      <span>Plataforma RENOVA — Transparencia verificable</span>
      <span>Documento emitido automáticamente (1 página)</span>
    </div>
  </div>
</body>
</html>`;
}

export function printHtmlDocument(html: string) {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 500);
  };

  iframe.contentWindow.onafterprint = cleanup;

  const imgs = Array.from(doc.images || []);
  const waitForImages = Promise.all(
    imgs.map(
      (img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.addEventListener("load", () => resolve(), { once: true });
              img.addEventListener("error", () => resolve(), { once: true });
            }),
    ),
  );
  const timeout = new Promise<void>((resolve) => {
    window.setTimeout(resolve, 750);
  });

  void Promise.race([waitForImages, timeout]).then(() => {
    window.setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    }, 80);
  });
}

interface HumanReadableReceiptModalProps {
  receipt: EscrowReceipt | null;
  onClose: () => void;
}

export function HumanReadableReceiptModal({
  receipt,
  onClose,
}: HumanReadableReceiptModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!receipt) return null;

  const info = describeReceiptInPlainSpanish(receipt);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // ignore
    }
  };

  const handleDownloadTxt = () => {
    const text = buildPlainTextDocument(receipt, info);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `comprobante-renova-${receipt.id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="simple-doc-receipt-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/50 p-gutter-md"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto overscroll-contain scrollbar-minimal rounded-xl bg-light-surface border border-light-outline-variant shadow-[0_14px_40px_rgba(15,31,24,0.24)] p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
        {/* Encabezado tipo documento oficial */}
        <div className="flex items-start justify-between gap-3 border-b border-light-outline-variant pb-gutter-md">
          <div className="flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/sello-renova.jpg"
              alt="Sello RENOVA oficial"
              width={56}
              height={56}
              className="w-13 h-13 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-leaf-sage/70 shrink-0 shadow-xs"
            />
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-0.5 font-label text-[12px]">
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-light-primary"
                    aria-hidden="true"
                  />
                  <span>{info.badge}</span>
                </span>
                <span className="font-label text-[12px] text-light-secondary">
                  Fundación Reciclando Sonrisas · Programa RENOVA
                </span>
              </div>
              <h3
                id="simple-doc-receipt-title"
                className="font-headline text-headline-md text-light-primary"
              >
                {info.documentTitle}
              </h3>
              <p className="font-mono text-[12px] text-light-on-surface-variant">
                Comprobante #{receipt.id} · {formatFullDate(receipt.createdAt)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar documento"
            className="no-print w-9 h-9 rounded-full border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Explicación sencilla: ¿Qué pasó? */}
        <div className="rounded-lg bg-light-primary-container/35 border border-light-primary-container p-gutter-md flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 font-label text-label-sm font-semibold text-light-primary">
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>¿Qué se realizó en esta operación?</span>
          </span>
          <p className="font-body text-body-md text-light-on-surface">
            {info.whatHappened}
          </p>
        </div>

        {/* Fichas clave fáciles de leer */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
          <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-1">
            <span className="font-label text-[12px] text-light-on-surface-variant">
              Proyecto
            </span>
            <span className="font-title text-label-lg font-semibold text-light-on-surface">
              {receipt.projectTitle}
            </span>
            <span className="font-mono text-[12px] text-light-secondary">
              Código: {receipt.projectCode}
            </span>
          </div>

          <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-1">
            <span className="font-label text-[12px] text-light-on-surface-variant">
              Organización beneficiaria
            </span>
            <span className="font-title text-label-lg font-semibold text-light-on-surface">
              {receipt.recipientOrgName}
            </span>
            <span className="font-mono text-[12px] text-light-secondary">
              Sello: {receipt.recipientOrgCode}
            </span>
          </div>

          <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-1">
            <span className="font-label text-[12px] text-light-on-surface-variant">
              Monto de esta operación
            </span>
            {info.movesMoney ? (
              <>
                <span className="font-headline text-title-lg text-light-primary tabular-nums">
                  {formatCop(receipt.amountCop)} COP
                </span>
                <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                  Equivalente en custodia: {formatUsdc(receipt.amountUsdc)}
                </span>
              </>
            ) : (
              <>
                <span className="font-headline text-title-lg text-light-primary tabular-nums">
                  $0 COP
                </span>
                <span className="font-body text-[12px] text-light-on-surface-variant">
                  Sin transferencia de dinero en este paso
                </span>
              </>
            )}
          </div>

          <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-1">
            <span className="inline-flex items-center gap-1 font-label text-[12px] text-light-on-surface-variant">
              <Wallet className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
              <span>¿Dónde está el dinero ahora?</span>
            </span>
            <span className="font-body text-label-sm text-light-on-surface">
              {info.moneyLocation}
            </span>
          </div>
        </div>

        {/* Hito específico si aplica */}
        {receipt.milestoneTitle && (
          <div className="rounded-lg bg-light-surface border border-light-outline-variant p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-col">
              <span className="font-label text-[12px] text-light-on-surface-variant">
                Hito asociado
              </span>
              <span className="font-title text-label-lg font-semibold text-light-on-surface">
                {receipt.milestoneTitle}
              </span>
            </div>
            {receipt.milestoneIndex !== undefined && (
              <span className="rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-0.5 font-mono text-[12px]">
                Hito {receipt.milestoneIndex + 1}
              </span>
            )}
          </div>
        )}

        {/* Tabla de hitos acordados (cuando se creó el contrato) */}
        {receipt.milestonesSummary && receipt.milestonesSummary.length > 0 && (
          <div className="rounded-lg bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-2">
            <span className="font-label text-label-sm font-semibold text-light-primary">
              Plan de hitos definido en este contrato
            </span>
            <div className="divide-y divide-light-outline-variant">
              {receipt.milestonesSummary.map((ms) => (
                <div
                  key={ms.order}
                  className="py-2 flex flex-wrap items-center justify-between gap-2"
                >
                  <span className="font-body text-label-sm text-light-on-surface">
                    <strong className="font-mono text-light-primary">
                      Hito {ms.order}:
                    </strong>{" "}
                    {ms.title}
                  </span>
                  <span className="font-mono text-label-sm text-light-primary tabular-nums">
                    {formatCop(ms.amountCop)} COP ({formatUsdc(ms.amountUsdc)})
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Siguiente paso + seguridad */}
        <div className="rounded-lg bg-light-secondary-container/60 border border-light-primary-container p-3 flex flex-col gap-1.5">
          <div className="flex items-start gap-2">
            <ShieldCheck
              className="w-4 h-4 text-light-primary shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-sm font-semibold text-light-primary">
                ¿Qué sigue ahora?
              </span>
              <span className="font-body text-label-sm text-light-on-surface">
                {info.nextStep}
              </span>
            </div>
          </div>
          <p className="font-label text-[12px] text-light-on-surface-variant pl-6">
            {receipt.authorizedByPassword
              ? "Autorizado con contraseña operativa de Fundación Reciclando Sonrisas y firma electrónica en Varial Wallet. Ningún dato personal fue expuesto."
              : "Firmado de forma segura con Varial Wallet. Ningún dato personal fue expuesto."}
          </p>
        </div>

        {/* Detalles técnicos opcionales (plegados por defecto para no abrumar) */}
        <details className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-3">
          <summary className="flex items-center justify-between gap-2 cursor-pointer font-label text-label-sm text-light-on-surface-variant list-none">
            <span>Ver códigos técnicos de respaldo (opcional)</span>
            <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          </summary>

          <dl className="mt-3 flex flex-col gap-2 text-[12px]">
            {receipt.contractId && (
              <div className="flex items-center justify-between gap-2 rounded bg-light-surface border border-light-outline-variant p-2">
                <div className="min-w-0">
                  <dt className="font-label text-light-on-surface-variant">
                    Código del contrato de custodia
                  </dt>
                  <dd className="font-mono text-light-primary break-all">
                    {receipt.contractId}
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy("contract", receipt.contractId)}
                  className="no-print shrink-0 p-1.5 rounded border border-light-outline-variant hover:bg-light-secondary-container cursor-pointer"
                  aria-label="Copiar código de contrato"
                >
                  {copiedKey === "contract" ? (
                    <Check className="w-3.5 h-3.5 text-light-primary" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-light-on-surface-variant" />
                  )}
                </button>
              </div>
            )}

            {receipt.txHash && (
              <div className="flex items-center justify-between gap-2 rounded bg-light-surface border border-light-outline-variant p-2">
                <div className="min-w-0">
                  <dt className="font-label text-light-on-surface-variant">
                    Código único de transacción
                  </dt>
                  <dd className="font-mono text-light-primary break-all">
                    {receipt.txHash}
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy("tx", receipt.txHash!)}
                  className="no-print shrink-0 p-1.5 rounded border border-light-outline-variant hover:bg-light-secondary-container cursor-pointer"
                  aria-label="Copiar código de transacción"
                >
                  {copiedKey === "tx" ? (
                    <Check className="w-3.5 h-3.5 text-light-primary" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-light-on-surface-variant" />
                  )}
                </button>
              </div>
            )}

            {receipt.receiverAddress && (
              <div className="rounded bg-light-surface border border-light-outline-variant p-2">
                <dt className="font-label text-light-on-surface-variant">
                  Cuenta receptora de la micro-fundación
                </dt>
                <dd className="font-mono text-light-on-surface break-all">
                  {receipt.receiverAddress}
                </dd>
              </div>
            )}

            {receipt.evidenceHash && (
              <div className="rounded bg-light-surface border border-light-outline-variant p-2">
                <dt className="font-label text-light-on-surface-variant">
                  Huella digital de evidencia (SHA-256)
                </dt>
                <dd className="font-mono text-light-secondary break-all">
                  {receipt.evidenceHash}
                </dd>
              </div>
            )}

            <div className="no-print flex flex-wrap gap-2 pt-1">
              {receipt.contractId.startsWith("C") && (
                <a
                  href={stellarExpertContractUrl(receipt.contractId)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-label text-[12px] text-light-primary underline"
                >
                  <span>Abrir registro en explorador externo</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
              {receipt.txHash && (
                <a
                  href={stellarExpertTxUrl(receipt.txHash)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-label text-[12px] text-light-primary underline"
                >
                  <span>Ver transacción en explorador externo</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </dl>
        </details>

        {/* Acciones del documento */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant">
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-1.5 rounded-full border border-light-outline bg-light-surface text-light-primary px-4 py-2 font-label text-label-sm hover:bg-light-secondary-container cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Descargar resumen</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                printHtmlDocument(buildPrintableReceiptHtml(receipt, info))
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-sm hover:bg-light-secondary cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Imprimir / Guardar PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-light-outline-variant px-4 py-2 font-label text-label-sm text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
