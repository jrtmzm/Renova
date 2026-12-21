import { NextResponse } from "next/server";
import { z } from "zod";
import { dbRepository } from "@/lib/storage/repository";
import { copToUsdc, formatCop, isStellarSecretKey } from "@/lib/privacy";
import {
  shortenStellarKey,
  SOROBAN_CONTRACT_ID_REGEX,
  STELLAR_TESTNET_HORIZON_URL,
  TrustlessWorkApiError,
  trustlessWorkFetch,
} from "@/lib/trustlessWork";
import type { EscrowReceipt, LedgerStatus, PrivateMessage } from "@/lib/types";

const SyncMetaSchema = z
  .object({
    action: z.enum([
      "verify",
      "deploy",
      "fund",
      "evidence",
      "approve",
      "release",
      "trustline",
    ]),
    campaignId: z.string().max(80).optional(),
    projectCode: z.string().max(80).optional(),
    recipientOrgCode: z.string().max(60).optional(),
    recipientOrgName: z.string().max(160).optional(),
    title: z.string().max(180).optional(),
    amountCop: z.number().nonnegative().optional(),
    amountUsdc: z.number().nonnegative().optional(),
    milestoneIndex: z.number().int().min(0).max(49).optional(),
    milestoneTitle: z.string().max(180).optional(),
    evidenceHash: z.string().max(200).optional(),
    contractId: z.string().max(80).optional(),
    receiverAddress: z.string().max(80).optional(),
    signerAddress: z.string().max(80).optional(),
    authorizedByPassword: z.boolean().optional(),
    milestonesSummary: z
      .array(
        z.object({
          order: z.number().int().min(1).max(50),
          title: z.string().max(240),
          amountUsdc: z.number().nonnegative(),
          amountCop: z.number().nonnegative(),
        }),
      )
      .max(50)
      .optional(),
  })
  .optional();

const SendTxSchema = z.object({
  signedXdr: z
    .string()
    .trim()
    .min(20, "Falta el XDR firmado por la wallet."),
  syncMeta: SyncMetaSchema,
});

function formatTodayLabel(): string {
  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
    .format(new Date())
    .replace(".", "");
}

function normalizeCode(code: string): string {
  return code.trim().replace(/^#/, "").toUpperCase();
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = SendTxSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Envía una transacción XDR firmada válida.",
      },
      { status: 400 },
    );
  }

  if (
    parsed.data.syncMeta?.receiverAddress &&
    isStellarSecretKey(parsed.data.syncMeta.receiverAddress)
  ) {
    return NextResponse.json(
      {
        error:
          "Bloqueo crítico de seguridad: nunca envíes una llave secreta (S...).",
      },
      { status: 400 },
    );
  }

  try {
    // Transacciones clásicas de Stellar (ChangeTrust o verificación $0 ManageData) se envían directo a Horizon
    const isDirectHorizonTx =
      parsed.data.syncMeta?.action === "trustline" ||
      parsed.data.syncMeta?.action === "verify";

    let result: {
      status?: string;
      message?: string;
      contractId?: string;
      txHash?: string;
      hash?: string;
      escrow?: Record<string, unknown>;
    };

    if (isDirectHorizonTx) {
      const horizonUrl = (
        process.env.NEXT_PUBLIC_HORIZON_URL || STELLAR_TESTNET_HORIZON_URL
      )
        .trim()
        .replace(/\/+$/, "");

      const horizonRes = await fetch(`${horizonUrl}/transactions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ tx: parsed.data.signedXdr }).toString(),
        cache: "no-store",
      });

      const horizonJson = (await horizonRes.json().catch(() => null)) as {
        hash?: string;
        title?: string;
        detail?: string;
        extras?: {
          result_codes?: {
            transaction?: string;
            operations?: string[];
          };
        };
      } | null;

      if (!horizonRes.ok) {
        const opCode = horizonJson?.extras?.result_codes?.operations?.[0];
        const txCode = horizonJson?.extras?.result_codes?.transaction;
        const friendly =
          opCode === "op_low_reserve"
            ? "Tu cuenta no tiene suficiente XLM de reserva mínima (0.5 XLM adicionales) para esta operación."
            : txCode === "tx_bad_auth"
              ? "Firma inválida o red incorrecta en Varial Wallet. Verifica que tu cuenta esté seleccionada."
              : horizonJson?.detail ||
                horizonJson?.title ||
                `Stellar Horizon rechazó la transacción (HTTP ${horizonRes.status}).`;

        return NextResponse.json(
          { error: friendly, details: horizonJson?.extras },
          { status: 400 },
        );
      }

      if (parsed.data.syncMeta?.action === "trustline") {
        return NextResponse.json({
          status: "SUCCESS",
          message: "Activo USDC habilitado correctamente en tu wallet Stellar.",
          ...(horizonJson?.hash ? { txHash: horizonJson.hash } : {}),
        });
      }

      result = {
        status: "SUCCESS",
        message: "Verificación de conexión ($0 USDC) confirmada en Stellar.",
        ...(horizonJson?.hash ? { txHash: horizonJson.hash } : {}),
      };
    } else {
      result = await trustlessWorkFetch<{
        status?: string;
        message?: string;
        contractId?: string;
        txHash?: string;
        hash?: string;
        escrow?: Record<string, unknown>;
      }>("/helper/send-transaction", {
        method: "POST",
        body: { signedXdr: parsed.data.signedXdr },
      });
    }

    const rawContractId =
      result.contractId || parsed.data.syncMeta?.contractId || undefined;
    const contractId =
      rawContractId && SOROBAN_CONTRACT_ID_REGEX.test(rawContractId.trim())
        ? rawContractId.trim()
        : undefined;
    const txHash = result.txHash || result.hash || undefined;

    let createdReceipt: EscrowReceipt | undefined;

    // Sincronizar automáticamente db.json: campaña, libro de transparencia, comprobante Trustless Work y notificación privada
    const meta = parsed.data.syncMeta;
    if (meta && meta.action !== "trustline" && result.status !== "FAILED") {
      const receiptAction = meta.action;
      createdReceipt = await dbRepository.update((db) => {
        const campaign =
          (meta.campaignId
            ? db.campaigns.find((c) => c.id === meta.campaignId)
            : undefined) ?? db.campaigns[0];

        const linkedOrg = campaign
          ? db.organizations.find((o) => o.id === campaign.organizationId)
          : db.organizations[0];

        if (campaign) {
          if (contractId) {
            campaign.escrowContractId = contractId;
          }
          if (meta.receiverAddress) {
            campaign.receivingWalletAddress = meta.receiverAddress;
          }
        }

        if (!campaign) {
          // keep fallback
        }

        const displayHash = txHash
          ? shortenStellarKey(txHash, 6, 6)
          : contractId
            ? shortenStellarKey(contractId, 6, 6)
            : "Stellar";

        const projectTitle = meta.title || campaign?.title || "Proyecto RENOVA";
        const projectCode = normalizeCode(
          meta.projectCode || campaign?.code || "CAMP-001",
        );
        const recipientOrgCode = normalizeCode(
          meta.recipientOrgCode ||
            linkedOrg?.code ||
            campaign?.sealCode ||
            "RNV-2026-084",
        );
        const recipientOrgName =
          meta.recipientOrgName ||
          linkedOrg?.name ||
          "Micro-fundación verificada";

        let movement = "";
        let status: LedgerStatus = "En escrow";
        const amountCop = meta.amountCop ?? 0;
        const amountUsdc =
          meta.amountUsdc !== undefined
            ? meta.amountUsdc
            : copToUsdc(amountCop);
        const msIdx = meta.milestoneIndex;
        const msObj =
          msIdx !== undefined && campaign
            ? campaign.milestones[msIdx]
            : undefined;
        const milestoneTitle =
          meta.milestoneTitle ||
          msObj?.title ||
          (msIdx !== undefined ? `Hito ${msIdx + 1}` : undefined);

        if (meta.action === "verify") {
          movement = `Verificación de conexión ($0) · ${projectTitle}`;
          status = "Liberado";
        } else if (meta.action === "deploy") {
          if (campaign) campaign.status = "ESCROW_DEPLOYED";
          movement = `Escrow desplegado · ${projectTitle}`;
          status = "En escrow";
        } else if (meta.action === "fund") {
          if (campaign) {
            campaign.raisedCop = Math.min(
              campaign.goalCop,
              campaign.raisedCop + amountCop,
            );
            campaign.status = "IN_EXECUTION";
          }
          movement = `Fondeo en custodia Stellar · ${projectTitle}`;
          status = "En escrow";
        } else if (meta.action === "evidence") {
          if (msObj) {
            msObj.status = "EVIDENCE_SUBMITTED";
            if (meta.evidenceHash) msObj.evidenceHash = meta.evidenceHash;
            if (txHash) msObj.txHash = txHash;
          }
          movement = `Evidencia on-chain · Hito ${(msIdx ?? 0) + 1} (${projectTitle})`;
          status = "En revisión";
        } else if (meta.action === "approve") {
          if (msObj) {
            msObj.status = "APPROVED";
            if (txHash) msObj.txHash = txHash;
          }
          movement = `Hito ${(msIdx ?? 0) + 1} aprobado en Stellar · ${projectTitle}`;
          status = "En revisión";
        } else if (meta.action === "release") {
          const releasedAmt = amountCop || msObj?.amountCop || 0;
          if (msObj) {
            msObj.status = "RELEASED";
            if (txHash) msObj.txHash = txHash;
          }
          if (campaign) {
            campaign.releasedCop = Math.min(
              campaign.goalCop,
              campaign.releasedCop + releasedAmt,
            );
          }
          movement = `Liberación aprobada en Stellar · Hito ${(msIdx ?? 0) + 1}`;
          status = "Liberado";
        }

        const nowIso = new Date().toISOString();
        const receiptId = `rcp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

        const existingValidContract =
          campaign?.escrowContractId &&
          SOROBAN_CONTRACT_ID_REGEX.test(campaign.escrowContractId)
            ? campaign.escrowContractId
            : "";

        const receipt: EscrowReceipt = {
          id: receiptId,
          action: receiptAction,
          campaignId: campaign?.id || "camp-ritmo-verde",
          projectCode,
          projectTitle,
          recipientOrgCode,
          recipientOrgName,
          contractId: contractId || existingValidContract,
          ...(txHash ? { txHash } : {}),
          ...(msIdx !== undefined ? { milestoneIndex: msIdx } : {}),
          ...(milestoneTitle ? { milestoneTitle } : {}),
          amountUsdc: Number(amountUsdc.toFixed(2)),
          amountCop: Math.round(amountCop),
          ...(meta.signerAddress ? { signerAddress: meta.signerAddress } : {}),
          ...(meta.receiverAddress || campaign?.receivingWalletAddress
            ? {
                receiverAddress:
                  meta.receiverAddress || campaign?.receivingWalletAddress,
              }
            : {}),
          ...(meta.evidenceHash ? { evidenceHash: meta.evidenceHash } : {}),
          ...(meta.milestonesSummary && meta.milestonesSummary.length > 0
            ? { milestonesSummary: meta.milestonesSummary }
            : {}),
          network: "TESTNET",
          status: "CONFIRMED",
          authorizedByPassword: Boolean(meta.authorizedByPassword),
          createdAt: nowIso,
        };

        db.receipts.unshift(receipt);

        if (movement) {
          db.ledger.unshift({
            id: `led-tw-${Date.now().toString(36)}`,
            campaignId: campaign?.id || "camp-ritmo-verde",
            dateLabel: formatTodayLabel(),
            movement,
            amountCop,
            status,
            hash: meta.evidenceHash || displayHash,
            ...(txHash ? { txHash } : {}),
            receiptId,
            createdAt: nowIso,
          });
        }

        // Notificación privada automática a la micro-fundación cuando se verifica, despliega, fondea o libera un pago
        if (
          meta.action === "verify" ||
          meta.action === "release" ||
          meta.action === "fund" ||
          meta.action === "deploy"
        ) {
          const subjectMap = {
            verify: `Verificación de conexión Stellar ($0) · ${projectTitle}`,
            deploy: `Escrow Trustless Work desplegado · ${projectTitle}`,
            fund: `Nuevo fondeo en custodia · ${formatCop(amountCop)} COP`,
            release: `¡Pago liberado! ${milestoneTitle || `Hito ${(msIdx ?? 0) + 1}`} (${formatCop(amountCop)} COP)`,
          } as const;

          const bodyMap = {
            verify: `Se confirmó una transacción de verificación ($0 USDC) firmada en Stellar${txHash ? ` (Tx ${shortenStellarKey(txHash, 6, 6)})` : ""}. El comprobante ya está registrado y visible en Mis proyectos.`,
            deploy: `Fundación Reciclando Sonrisas desplegó el contrato de custodia (${shortenStellarKey(receipt.contractId, 6, 6)}). Ya puedes consultar el comprobante oficial en Mis proyectos.`,
            fund: `Se consignaron ${receipt.amountUsdc} USDC (${formatCop(amountCop)} COP) en el contrato de custodia ${shortenStellarKey(receipt.contractId, 6, 6)}. El comprobante verificable ya está disponible en tu sección de Mis proyectos.`,
            release: `Se aprobaron las evidencias y se liberaron ${receipt.amountUsdc} USDC (${formatCop(amountCop)} COP) hacia tu cuenta receptora${receipt.receiverAddress ? ` (${shortenStellarKey(receipt.receiverAddress, 6, 5)})` : ""}. Puedes abrir y descargar el comprobante Trustless Work en Mis proyectos.`,
          } as const;

          const autoMsg: PrivateMessage = {
            id: `msg-tw-${Date.now().toString(36)}`,
            recipientOrgCode,
            recipientOrgName,
            projectCode,
            projectTitle,
            senderRole: "FUNDACION",
            senderName: "Fundación Reciclando Sonrisas · Tesorería",
            subject: subjectMap[meta.action],
            body: bodyMap[meta.action],
            relatedReceiptId: receiptId,
            createdAt: nowIso,
          };
          db.messages.unshift(autoMsg);
        }

        return receipt;
      });
    }

    return NextResponse.json({
      ...result,
      ...(contractId ? { contractId } : {}),
      ...(txHash ? { txHash } : {}),
      ...(createdReceipt ? { receipt: createdReceipt } : {}),
    });
  } catch (err) {
    if (err instanceof TrustlessWorkApiError) {
      return NextResponse.json(
        { error: err.message, details: err.details },
        { status: err.status },
      );
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Error al enviar la transacción firmada a Stellar.",
      },
      { status: 500 },
    );
  }
}
