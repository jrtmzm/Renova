"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  ExternalLink,
  FileCheck2,
  FileText,
  Loader2,
  Lock,
  RefreshCw,
  Rocket,
  Send,
  ShieldCheck,
} from "lucide-react";
import { useStellarWallet } from "./StellarWalletProvider";
import { WalletStatusBar } from "./WalletStatusBar";
import {
  FOUNDATION_SECURITY_EVENT,
  FoundationPasswordConfirmModal,
  FoundationSecurityBanner,
  type SecurityStatusResponse,
} from "./FoundationSecurityGate";
import { EscrowReceiptsList } from "./EscrowReceiptsList";
import { HumanReadableReceiptModal } from "./HumanReadableReceiptModal";
import type { EscrowReceipt } from "@/lib/types";
import {
  shortenStellarKey,
  SOROBAN_CONTRACT_ID_REGEX,
  STELLAR_PUBLIC_KEY_REGEX,
  stellarExpertContractUrl,
  stellarExpertTxUrl,
} from "@/lib/trustlessWork";
import {
  copToUsdc,
  formatCop,
  isStellarSecretKey,
  sha256Hex,
  usdcToCop,
} from "@/lib/privacy";

interface OnChainMilestone {
  description?: string;
  amount?: number;
  receiver?: string;
  status?: string;
  evidence?: string;
  flags?: {
    approved?: boolean;
    released?: boolean;
    disputed?: boolean;
    resolved?: boolean;
  };
}

interface OnChainEscrow {
  contractId?: string;
  engagementId?: string;
  title?: string;
  description?: string;
  balance?: number;
  milestones?: OnChainMilestone[];
}

interface ReceiverAccountCheck {
  address: string;
  exists: boolean;
  hasUsdcTrustline: boolean;
}

type PendingProtectedAction =
  | { type: "verify" }
  | { type: "deploy" }
  | { type: "fund" }
  | { type: "approve"; milestoneIndex: number; milestoneTitle: string }
  | {
      type: "release";
      milestoneIndex: number;
      amountUsdc: number;
      milestoneTitle: string;
      receiver?: string;
    };

interface TrustlessWorkEscrowPanelProps {
  mode: "fundacion" | "microfundacion";
  defaultTitle?: string;
  defaultEngagementId?: string;
  defaultGoalCop?: number;
  defaultReceiverAddress?: string;
  recipientOrgCode?: string;
  recipientOrgName?: string;
  showReceipts?: boolean;
  hideAccountHeader?: boolean;
  onContractDeployed?: (contractId: string) => void;
  onTransactionSuccess?: () => void;
}

export function TrustlessWorkEscrowPanel({
  mode,
  defaultTitle = "Tambores y sonido comunitario — Ritmo Verde",
  defaultEngagementId = "RENOVA-CAMP-001",
  defaultGoalCop = 1000000,
  defaultReceiverAddress = "",
  recipientOrgCode = "RNV-2026-084",
  recipientOrgName = "Colectivo EcoManglar",
  showReceipts = true,
  hideAccountHeader = false,
  onContractDeployed,
  onTransactionSuccess,
}: TrustlessWorkEscrowPanelProps) {
  const router = useRouter();
  const {
    address,
    accountExists,
    hasUsdcTrustline,
    usdcBalance,
    busyAction,
    fundXlmFriendbot,
    enableUsdcTrustline,
    signAndSendXdr,
  } = useStellarWallet();

  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);
  const [securityStatus, setSecurityStatus] =
    useState<SecurityStatusResponse | null>(null);
  const [contractId, setContractId] = useState("");
  const [availableContracts, setAvailableContracts] = useState<string[]>([]);
  const [onChainEscrow, setOnChainEscrow] = useState<OnChainEscrow | null>(
    null,
  );
  const [loadingEscrow, setLoadingEscrow] = useState(false);

  // Deploy form state
  const [deployPreset, setDeployPreset] = useState<"compact" | "project_goal">(
    "compact",
  );
  const [deployTitle, setDeployTitle] = useState(defaultTitle);
  const [deployEngagementId, setDeployEngagementId] =
    useState(defaultEngagementId);
  const [receiverAddress, setReceiverAddress] = useState(
    defaultReceiverAddress,
  );
  const [receiverCheck, setReceiverCheck] =
    useState<ReceiverAccountCheck | null>(null);
  const [checkingReceiver, setCheckingReceiver] = useState(false);
  const [fundAmountUsdc, setFundAmountUsdc] = useState("10");

  // Milestone evidence state
  const [evidenceInput, setEvidenceInput] = useState(
    "Soporte de entrega y factura verificada (sin datos personales)",
  );

  // Password confirmation modal state (Fundación mode)
  const [pendingAction, setPendingAction] =
    useState<PendingProtectedAction | null>(null);
  const [authModalError, setAuthModalError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Receipt refresh trigger & instant human-readable document viewer
  const [receiptRefreshKey, setReceiptRefreshKey] = useState(0);
  const [openReceiptDoc, setOpenReceiptDoc] = useState<EscrowReceipt | null>(
    null,
  );

  const [busyStep, setBusyStep] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    kind: "ok" | "err";
    text: string;
    txHash?: string;
    contractId?: string;
    receiptId?: string;
    receipt?: EscrowReceipt;
  } | null>(null);

  useEffect(() => {
    setDeployTitle(defaultTitle);
  }, [defaultTitle]);

  useEffect(() => {
    setDeployEngagementId(defaultEngagementId);
  }, [defaultEngagementId]);

  useEffect(() => {
    if (
      defaultReceiverAddress &&
      STELLAR_PUBLIC_KEY_REGEX.test(defaultReceiverAddress)
    ) {
      setReceiverAddress(defaultReceiverAddress);
    }
  }, [defaultReceiverAddress]);

  const effectiveReceiver = receiverAddress.trim() || address || "";

  // Verificar en vivo si la cuenta receptora tiene el activo USDC habilitado
  const checkReceiverAccount = useCallback(async (targetAddr: string) => {
    if (!STELLAR_PUBLIC_KEY_REGEX.test(targetAddr)) {
      setReceiverCheck(null);
      return;
    }
    setCheckingReceiver(true);
    try {
      const res = await fetch(
        `/api/trustless-work/escrow?account=${encodeURIComponent(targetAddr)}`,
        { cache: "no-store" },
      );
      const json = (await res.json()) as {
        account?: {
          exists: boolean;
          hasUsdcTrustline: boolean;
        };
      };
      if (res.ok && json.account) {
        setReceiverCheck({
          address: targetAddr,
          exists: json.account.exists,
          hasUsdcTrustline: json.account.hasUsdcTrustline,
        });
      }
    } catch {
      // ignore transient network check errors
    } finally {
      setCheckingReceiver(false);
    }
  }, []);

  useEffect(() => {
    if (!effectiveReceiver || !STELLAR_PUBLIC_KEY_REGEX.test(effectiveReceiver)) {
      setReceiverCheck(null);
      return;
    }
    void checkReceiverAccount(effectiveReceiver);
  }, [effectiveReceiver, hasUsdcTrustline, accountExists, checkReceiverAccount]);

  const fetchOnChainEscrow = useCallback(async (targetId: string) => {
    const clean = targetId.trim();
    if (!clean) return;
    if (!SOROBAN_CONTRACT_ID_REGEX.test(clean)) {
      setOnChainEscrow(null);
      setStatusMessage({
        kind: "err",
        text: "El código ingresado no es un Contract ID válido de Soroban (debe tener 56 caracteres e iniciar por C). Despliega un contrato arriba o selecciona uno existente.",
      });
      return;
    }
    setLoadingEscrow(true);
    setStatusMessage(null);
    try {
      const res = await fetch(
        `/api/trustless-work/escrow?contractId=${encodeURIComponent(clean)}`,
        { cache: "no-store" },
      );
      const json = (await res.json()) as {
        escrows?: OnChainEscrow | OnChainEscrow[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || "No se encontró el contrato.");
      }
      const list = Array.isArray(json.escrows)
        ? json.escrows
        : json.escrows
          ? [json.escrows]
          : [];
      const found = list[0] ?? null;
      setOnChainEscrow(found);
      if (found?.milestones && found.milestones.length > 0) {
        const total = found.milestones.reduce(
          (sum, m) => sum + Number(m.amount || 0),
          0,
        );
        if (total > 0) setFundAmountUsdc(String(total));
      }
    } catch (err) {
      setStatusMessage({
        kind: "err",
        text:
          err instanceof Error
            ? err.message
            : "No se pudo consultar el estado del contrato.",
      });
    } finally {
      setLoadingEscrow(false);
    }
  }, []);

  // Cargar configuración inicial + último contractId y cuenta receptora persistidos en db.json
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [escrowRes, secRes] = await Promise.all([
          fetch("/api/trustless-work/escrow", { cache: "no-store" }),
          mode === "fundacion"
            ? fetch("/api/fundacion/security", { cache: "no-store" })
            : Promise.resolve(null),
        ]);
        const json = (await escrowRes.json()) as {
          configured?: boolean;
          activeContractId?: string | null;
          availableContracts?: string[];
          activeReceivingWallet?: string | null;
        };
        if (!active) return;
        setApiConfigured(Boolean(json.configured));
        if (Array.isArray(json.availableContracts)) {
          setAvailableContracts(json.availableContracts);
        }
        if (json.activeReceivingWallet && !defaultReceiverAddress) {
          setReceiverAddress((prev) => prev || json.activeReceivingWallet || "");
        }
        if (
          json.activeContractId &&
          SOROBAN_CONTRACT_ID_REGEX.test(json.activeContractId)
        ) {
          setContractId(json.activeContractId);
          void fetchOnChainEscrow(json.activeContractId);
        }
        if (secRes && secRes.ok) {
          const secJson = (await secRes.json()) as SecurityStatusResponse;
          if (active) setSecurityStatus(secJson);
        }
      } catch {
        if (active) setApiConfigured(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchOnChainEscrow, defaultReceiverAddress, mode]);

  // Escuchar cambios de contraseña operativa desde cualquier FoundationSecurityBanner de la página
  useEffect(() => {
    if (mode !== "fundacion" || typeof window === "undefined") return;
    const handleSecurityUpdated = (event: Event) => {
      const detail = (event as CustomEvent<SecurityStatusResponse>).detail;
      if (detail) {
        setSecurityStatus(detail);
      }
    };
    window.addEventListener(FOUNDATION_SECURITY_EVENT, handleSecurityUpdated);
    return () => {
      window.removeEventListener(
        FOUNDATION_SECURITY_EVENT,
        handleSecurityUpdated,
      );
    };
  }, [mode]);

  const receiverIsSecret = isStellarSecretKey(receiverAddress);
  const receiverMissingUsdc =
    Boolean(receiverCheck) && !receiverCheck!.hasUsdcTrustline;
  const receiverIsConnectedWallet =
    Boolean(address) && effectiveReceiver === address;

  const requestProtectedAction = async (action: PendingProtectedAction) => {
    setStatusMessage(null);
    if (!address) {
      setStatusMessage({
        kind: "err",
        text: "Conecta primero tu Varial Wallet.",
      });
      return;
    }
    if (action.type === "deploy" && receiverIsSecret) {
      setStatusMessage({
        kind: "err",
        text: "¡Seguridad crítica! Pegaste una llave secreta (S...) en la cuenta receptora. Usa solo una dirección pública (G...).",
      });
      return;
    }
    if (
      (action.type === "deploy" || action.type === "fund") &&
      receiverMissingUsdc
    ) {
      setStatusMessage({
        kind: "err",
        text: receiverIsConnectedWallet
          ? "Tu cuenta aún no tiene habilitado el activo USDC. Haz clic en «Habilitar activo USDC» antes de continuar."
          : `La cuenta receptora (${shortenStellarKey(effectiveReceiver, 6, 5)}) aún no tiene habilitado el activo USDC. La micro-fundación debe activarlo desde su wallet antes de enviar fondos.`,
      });
      return;
    }
    if (mode === "fundacion") {
      let currentStatus = securityStatus;
      if (!currentStatus?.configured) {
        try {
          const secRes = await fetch("/api/fundacion/security", {
            cache: "no-store",
          });
          if (secRes.ok) {
            currentStatus = (await secRes.json()) as SecurityStatusResponse;
            setSecurityStatus(currentStatus);
          }
        } catch {
          // keep currentStatus
        }
      }
      if (currentStatus && !currentStatus.configured) {
        setStatusMessage({
          kind: "err",
          text: "Primero debes crear la contraseña operativa de Fundación en la sección de Cuenta antes de autorizar transacciones.",
        });
        return;
      }
    }
    setAuthModalError(null);
    setPendingAction(action);
  };

  const executeVerifyConnection = async (foundationPassword?: string) => {
    if (!address) return;
    setBusyStep("verify");
    setAuthSubmitting(true);
    setAuthModalError(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/trustless-work/verify-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address,
          requireFoundationAuth: mode === "fundacion",
          ...(foundationPassword ? { foundationPassword } : {}),
          projectCode: deployEngagementId.trim() || "RENOVA-CHECK",
        }),
      });
      const json = (await res.json()) as {
        unsignedTransaction?: string;
        error?: string;
      };
      if (!res.ok || !json.unsignedTransaction) {
        if (
          res.status === 401 ||
          res.status === 412 ||
          res.status === 423
        ) {
          setAuthModalError(json.error || "Contraseña operativa incorrecta.");
          return;
        }
        setPendingAction(null);
        throw new Error(
          json.error || "No se pudo preparar la transacción de verificación.",
        );
      }

      setPendingAction(null);
      const validContract = SOROBAN_CONTRACT_ID_REGEX.test(contractId.trim())
        ? contractId.trim()
        : undefined;
      const tx = await signAndSendXdr(json.unsignedTransaction, {
        action: "verify",
        projectCode: deployEngagementId.trim() || "RENOVA-CAMP-001",
        recipientOrgCode,
        recipientOrgName,
        title: deployTitle.trim(),
        amountUsdc: 0,
        amountCop: 0,
        ...(validContract ? { contractId: validContract } : {}),
        receiverAddress: effectiveReceiver || address,
        signerAddress: address,
        authorizedByPassword: mode === "fundacion",
      });

      setReceiptRefreshKey((k) => k + 1);
      onTransactionSuccess?.();
      if (tx.receipt) setOpenReceiptDoc(tx.receipt);
      setStatusMessage({
        kind: "ok",
        text: "Conexión y firma verificadas ($0 USDC). Se generó tu documento resumen de operación.",
        txHash: tx.txHash,
        receiptId: tx.receipt?.id,
        receipt: tx.receipt,
      });
      router.refresh();
    } catch (err) {
      setStatusMessage({
        kind: "err",
        text:
          err instanceof Error
            ? err.message
            : "Error al verificar la conexión en Stellar.",
      });
    } finally {
      setAuthSubmitting(false);
      setBusyStep(null);
    }
  };

  const executeDeployEscrow = async (foundationPassword: string) => {
    if (!address) return;
    setBusyStep("deploy");
    setAuthSubmitting(true);
    setAuthModalError(null);
    setStatusMessage(null);
    try {
      const targetReceiver = receiverAddress.trim() || address;
      const milestones =
        deployPreset === "compact"
          ? [
              {
                description: "Hito 1: Adquisicion de insumos principales (50%)",
                amount: 5,
                receiver: targetReceiver,
              },
              {
                description: "Hito 2: Equipamiento y ejecucion en campo (25%)",
                amount: 2.5,
                receiver: targetReceiver,
              },
              {
                description: "Hito 3: Jornada comunitaria de cierre (25%)",
                amount: 2.5,
                receiver: targetReceiver,
              },
            ]
          : [
              {
                description: "Hito 1: Adquisicion de insumos principales (50%)",
                amount: copToUsdc(Math.round(defaultGoalCop * 0.5)),
                receiver: targetReceiver,
              },
              {
                description: "Hito 2: Equipamiento y ejecucion en campo (25%)",
                amount: copToUsdc(Math.round(defaultGoalCop * 0.25)),
                receiver: targetReceiver,
              },
              {
                description: "Hito 3: Jornada comunitaria de cierre (25%)",
                amount: copToUsdc(Math.round(defaultGoalCop * 0.25)),
                receiver: targetReceiver,
              },
            ];

      const deployRes = await fetch("/api/trustless-work/deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          foundationPassword,
          signer: address,
          engagementId: deployEngagementId.trim() || "RENOVA-CAMP-001",
          title: deployTitle.trim(),
          description:
            "Escrow multi-hito RENOVA (Fundacion Reciclando Sonrisas). Cero PII on-chain.",
          roles: {
            approver: address,
            serviceProvider: targetReceiver,
            platformAddress: address,
            releaseSigner: address,
            disputeResolver: address,
          },
          platformFee: 0,
          milestones,
        }),
      });

      const deployJson = (await deployRes.json()) as {
        unsignedTransaction?: string;
        error?: string;
        authReason?: string;
      };

      if (!deployRes.ok || !deployJson.unsignedTransaction) {
        if (
          deployRes.status === 401 ||
          deployRes.status === 412 ||
          deployRes.status === 423
        ) {
          setAuthModalError(
            deployJson.error || "Contraseña operativa incorrecta.",
          );
          return;
        }
        setPendingAction(null);
        throw new Error(
          deployJson.error ||
            "Trustless Work no devolvió la transacción de despliegue.",
        );
      }

      setPendingAction(null);
      const totalUsdc = milestones.reduce((sum, m) => sum + m.amount, 0);

      const tx = await signAndSendXdr(deployJson.unsignedTransaction, {
        action: "deploy",
        projectCode: deployEngagementId.trim() || "RENOVA-CAMP-001",
        recipientOrgCode,
        recipientOrgName,
        title: deployTitle.trim(),
        amountUsdc: totalUsdc,
        amountCop:
          deployPreset === "compact" ? usdcToCop(totalUsdc) : defaultGoalCop,
        receiverAddress: targetReceiver,
        signerAddress: address,
        authorizedByPassword: true,
        milestonesSummary: milestones.map((m, idx) => ({
          order: idx + 1,
          title: m.description,
          amountUsdc: m.amount,
          amountCop: usdcToCop(m.amount),
        })),
      });

      const newContractId = tx.contractId || "";
      if (newContractId) {
        setContractId(newContractId);
        onContractDeployed?.(newContractId);
        await fetchOnChainEscrow(newContractId);
      }

      setReceiptRefreshKey((k) => k + 1);
      onTransactionSuccess?.();
      if (tx.receipt) setOpenReceiptDoc(tx.receipt);
      setStatusMessage({
        kind: "ok",
        text: newContractId
          ? `Contrato de custodia creado (${shortenStellarKey(newContractId, 6, 6)}). Se generó tu constancia sencilla.`
          : "Contrato de custodia creado correctamente.",
        contractId: newContractId || undefined,
        txHash: tx.txHash,
        receiptId: tx.receipt?.id,
        receipt: tx.receipt,
      });
      router.refresh();
    } catch (err) {
      setStatusMessage({
        kind: "err",
        text:
          err instanceof Error
            ? err.message
            : "Error al desplegar el contrato en Trustless Work.",
      });
    } finally {
      setAuthSubmitting(false);
      setBusyStep(null);
    }
  };

  const executeFundEscrow = async (foundationPassword: string) => {
    if (!address || !contractId.trim()) return;
    const numericUsdc = Number(fundAmountUsdc);
    if (!Number.isFinite(numericUsdc) || numericUsdc <= 0) {
      setPendingAction(null);
      setStatusMessage({
        kind: "err",
        text: "Ingresa un monto positivo en USDC para consignar.",
      });
      return;
    }

    setBusyStep("fund");
    setAuthSubmitting(true);
    setAuthModalError(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/trustless-work/fund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requireFoundationAuth: mode === "fundacion",
          foundationPassword,
          contractId: contractId.trim(),
          signer: address,
          amount: numericUsdc,
        }),
      });
      const json = (await res.json()) as {
        unsignedTransaction?: string;
        error?: string;
      };
      if (!res.ok || !json.unsignedTransaction) {
        if (res.status === 401 || res.status === 412 || res.status === 423) {
          setAuthModalError(json.error || "Contraseña operativa incorrecta.");
          return;
        }
        setPendingAction(null);
        throw new Error(
          json.error || "No se pudo construir la transacción de consignación.",
        );
      }

      setPendingAction(null);
      const tx = await signAndSendXdr(json.unsignedTransaction, {
        action: "fund",
        contractId: contractId.trim(),
        projectCode: deployEngagementId.trim() || "RENOVA-CAMP-001",
        recipientOrgCode,
        recipientOrgName,
        title: onChainEscrow?.title || deployTitle,
        amountUsdc: numericUsdc,
        amountCop: usdcToCop(numericUsdc),
        receiverAddress:
          onChainEscrow?.milestones?.[0]?.receiver ||
          receiverAddress.trim() ||
          undefined,
        signerAddress: address,
        authorizedByPassword: mode === "fundacion",
      });

      await fetchOnChainEscrow(contractId.trim());
      setReceiptRefreshKey((k) => k + 1);
      onTransactionSuccess?.();
      if (tx.receipt) setOpenReceiptDoc(tx.receipt);
      setStatusMessage({
        kind: "ok",
        text: `Consignación confirmada: ${numericUsdc} USDC resguardados en custodia. Comprobante compartido con la micro-fundación.`,
        contractId: contractId.trim(),
        txHash: tx.txHash,
        receiptId: tx.receipt?.id,
        receipt: tx.receipt,
      });
      router.refresh();
    } catch (err) {
      setStatusMessage({
        kind: "err",
        text:
          err instanceof Error
            ? err.message
            : "Error al consignar fondos en el escrow.",
      });
    } finally {
      setAuthSubmitting(false);
      setBusyStep(null);
    }
  };

  const handleSubmitEvidenceOnChain = async (milestoneIndex: number) => {
    if (!address || !contractId.trim()) return;
    setBusyStep(`evidence-${milestoneIndex}`);
    setStatusMessage(null);
    try {
      const digest = await sha256Hex(
        `${contractId.trim()}|hito:${milestoneIndex}|${evidenceInput.trim()}|${Date.now()}`,
      );
      const evidenceRef = `sha256:${digest.slice(0, 32)}`;

      const res = await fetch("/api/trustless-work/milestone-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contractId: contractId.trim(),
          milestoneIndex: String(milestoneIndex),
          newStatus: "Evidence Submitted",
          newEvidence: evidenceRef,
          serviceProvider: address,
        }),
      });
      const json = (await res.json()) as {
        unsignedTransaction?: string;
        error?: string;
      };
      if (!res.ok || !json.unsignedTransaction) {
        throw new Error(
          json.error || "No se pudo registrar la evidencia del hito.",
        );
      }

      const ms = onChainEscrow?.milestones?.[milestoneIndex];
      const tx = await signAndSendXdr(json.unsignedTransaction, {
        action: "evidence",
        contractId: contractId.trim(),
        projectCode: deployEngagementId.trim() || "RENOVA-CAMP-001",
        recipientOrgCode,
        recipientOrgName,
        milestoneIndex,
        milestoneTitle: ms?.description || `Hito ${milestoneIndex + 1}`,
        evidenceHash: evidenceRef,
        title: onChainEscrow?.title || deployTitle,
        amountUsdc: Number(ms?.amount || 0),
        amountCop: usdcToCop(Number(ms?.amount || 0)),
        receiverAddress: ms?.receiver || receiverAddress.trim() || undefined,
        signerAddress: address,
        authorizedByPassword: false,
      });

      await fetchOnChainEscrow(contractId.trim());
      setReceiptRefreshKey((k) => k + 1);
      onTransactionSuccess?.();
      if (tx.receipt) setOpenReceiptDoc(tx.receipt);
      setStatusMessage({
        kind: "ok",
        text: `Evidencia del Hito ${milestoneIndex + 1} registrada (${evidenceRef}).`,
        contractId: contractId.trim(),
        txHash: tx.txHash,
        receiptId: tx.receipt?.id,
        receipt: tx.receipt,
      });
      router.refresh();
    } catch (err) {
      setStatusMessage({
        kind: "err",
        text:
          err instanceof Error
            ? err.message
            : "Error al registrar evidencia en el contrato.",
      });
    } finally {
      setBusyStep(null);
    }
  };

  const executeApproveMilestone = async (
    milestoneIndex: number,
    milestoneTitle: string,
    foundationPassword: string,
  ) => {
    if (!address || !contractId.trim()) return;
    setBusyStep(`approve-${milestoneIndex}`);
    setAuthSubmitting(true);
    setAuthModalError(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/trustless-work/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          foundationPassword,
          contractId: contractId.trim(),
          milestoneIndex: String(milestoneIndex),
          approver: address,
        }),
      });
      const json = (await res.json()) as {
        unsignedTransaction?: string;
        error?: string;
      };
      if (!res.ok || !json.unsignedTransaction) {
        if (res.status === 401 || res.status === 412 || res.status === 423) {
          setAuthModalError(json.error || "Contraseña operativa incorrecta.");
          return;
        }
        setPendingAction(null);
        throw new Error(
          json.error || "No se pudo construir la aprobación del hito.",
        );
      }

      setPendingAction(null);
      const ms = onChainEscrow?.milestones?.[milestoneIndex];
      const tx = await signAndSendXdr(json.unsignedTransaction, {
        action: "approve",
        contractId: contractId.trim(),
        projectCode: deployEngagementId.trim() || "RENOVA-CAMP-001",
        recipientOrgCode,
        recipientOrgName,
        milestoneIndex,
        milestoneTitle,
        title: onChainEscrow?.title || deployTitle,
        amountUsdc: Number(ms?.amount || 0),
        amountCop: usdcToCop(Number(ms?.amount || 0)),
        receiverAddress: ms?.receiver || receiverAddress.trim() || undefined,
        signerAddress: address,
        authorizedByPassword: true,
      });

      await fetchOnChainEscrow(contractId.trim());
      setReceiptRefreshKey((k) => k + 1);
      onTransactionSuccess?.();
      if (tx.receipt) setOpenReceiptDoc(tx.receipt);
      setStatusMessage({
        kind: "ok",
        text: `Hito ${milestoneIndex + 1} aprobado. Listo para liberar el desembolso.`,
        contractId: contractId.trim(),
        txHash: tx.txHash,
        receiptId: tx.receipt?.id,
        receipt: tx.receipt,
      });
      router.refresh();
    } catch (err) {
      setStatusMessage({
        kind: "err",
        text:
          err instanceof Error ? err.message : "Error al aprobar el hito.",
      });
    } finally {
      setAuthSubmitting(false);
      setBusyStep(null);
    }
  };

  const executeReleaseMilestone = async (
    milestoneIndex: number,
    amountUsdc: number,
    milestoneTitle: string,
    receiver: string | undefined,
    foundationPassword: string,
  ) => {
    if (!address || !contractId.trim()) return;
    setBusyStep(`release-${milestoneIndex}`);
    setAuthSubmitting(true);
    setAuthModalError(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/trustless-work/release", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          foundationPassword,
          contractId: contractId.trim(),
          milestoneIndex: String(milestoneIndex),
          releaseSigner: address,
        }),
      });
      const json = (await res.json()) as {
        unsignedTransaction?: string;
        error?: string;
      };
      if (!res.ok || !json.unsignedTransaction) {
        if (res.status === 401 || res.status === 412 || res.status === 423) {
          setAuthModalError(json.error || "Contraseña operativa incorrecta.");
          return;
        }
        setPendingAction(null);
        throw new Error(
          json.error || "No se pudo construir la liberación del hito.",
        );
      }

      setPendingAction(null);
      const tx = await signAndSendXdr(json.unsignedTransaction, {
        action: "release",
        contractId: contractId.trim(),
        projectCode: deployEngagementId.trim() || "RENOVA-CAMP-001",
        recipientOrgCode,
        recipientOrgName,
        milestoneIndex,
        milestoneTitle,
        amountUsdc,
        amountCop: usdcToCop(amountUsdc),
        receiverAddress: receiver || receiverAddress.trim() || undefined,
        signerAddress: address,
        authorizedByPassword: true,
      });

      await fetchOnChainEscrow(contractId.trim());
      setReceiptRefreshKey((k) => k + 1);
      onTransactionSuccess?.();
      if (tx.receipt) setOpenReceiptDoc(tx.receipt);
      setStatusMessage({
        kind: "ok",
        text: `Desembolso del Hito ${milestoneIndex + 1} (${amountUsdc} USDC) liberado. Comprobante oficial disponible en Pagos, Micro-fundaciones y Transparencia.`,
        contractId: contractId.trim(),
        txHash: tx.txHash,
        receiptId: tx.receipt?.id,
        receipt: tx.receipt,
      });
      router.refresh();
    } catch (err) {
      setStatusMessage({
        kind: "err",
        text:
          err instanceof Error
            ? err.message
            : "Error al liberar fondos del hito.",
      });
    } finally {
      setAuthSubmitting(false);
      setBusyStep(null);
    }
  };

  const handleConfirmPassword = (password: string) => {
    if (!pendingAction) return;
    if (pendingAction.type === "verify") {
      void executeVerifyConnection(password);
    } else if (pendingAction.type === "deploy") {
      void executeDeployEscrow(password);
    } else if (pendingAction.type === "fund") {
      void executeFundEscrow(password);
    } else if (pendingAction.type === "approve") {
      void executeApproveMilestone(
        pendingAction.milestoneIndex,
        pendingAction.milestoneTitle,
        password,
      );
    } else if (pendingAction.type === "release") {
      void executeReleaseMilestone(
        pendingAction.milestoneIndex,
        pendingAction.amountUsdc,
        pendingAction.milestoneTitle,
        pendingAction.receiver,
        password,
      );
    }
  };

  const modalCopy = (() => {
    if (!pendingAction) return { title: "", summary: "" };
    if (pendingAction.type === "verify") {
      return {
        title: "Autorizar verificación de conexión ($0 USDC)",
        summary: `Se firmará una transacción sin movimiento de dinero ($0 USDC) en Stellar para comprobar la conexión con Varial Wallet y generar un comprobante real para «${deployTitle}».`,
      };
    }
    if (pendingAction.type === "deploy") {
      return {
        title: "Autorizar despliegue de custodia",
        summary: `Vas a desplegar el contrato Trustless Work para «${deployTitle}» con cuenta receptora ${shortenStellarKey(effectiveReceiver, 6, 5)}.`,
      };
    }
    if (pendingAction.type === "fund") {
      return {
        title: "Autorizar consignación al Escrow",
        summary: `Vas a consignar ${fundAmountUsdc} USDC (≈ ${formatCop(usdcToCop(Number(fundAmountUsdc) || 0))} COP) en el contrato ${shortenStellarKey(contractId.trim(), 6, 5)}.`,
      };
    }
    if (pendingAction.type === "approve") {
      return {
        title: `Autorizar aprobación · Hito ${pendingAction.milestoneIndex + 1}`,
        summary: `Vas a aprobar «${pendingAction.milestoneTitle}» en el contrato ${shortenStellarKey(contractId.trim(), 6, 5)}.`,
      };
    }
    return {
      title: `Autorizar desembolso · Hito ${pendingAction.milestoneIndex + 1}`,
      summary: `Vas a liberar ${pendingAction.amountUsdc} USDC (≈ ${formatCop(usdcToCop(pendingAction.amountUsdc))} COP) hacia ${shortenStellarKey(pendingAction.receiver || effectiveReceiver, 6, 5)}.`,
    };
  })();

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className="rounded-xl bg-light-surface border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-0.5 font-label text-label-sm">
                <ShieldCheck className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
                <span>Trustless Work · Custodia multi-hito</span>
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-label-sm ${
                  apiConfigured
                    ? "bg-light-secondary-container text-light-primary"
                    : "bg-light-surface-container text-light-on-surface-variant"
                }`}
              >
                {apiConfigured === null
                  ? "Verificando conexión..."
                  : apiConfigured
                    ? "Servicio activo"
                    : "Sin API Key"}
              </span>
            </div>
            <h2 className="font-headline text-headline-md text-light-primary">
              {mode === "fundacion"
                ? "Gestión de custodia y desembolsos (Trustless Work)"
                : "Registro verificable de evidencias en custodia"}
            </h2>
            <p className="font-body text-label-lg text-light-on-surface-variant max-w-3xl">
              {mode === "fundacion"
                ? "Despliega el contrato por hitos, consigna fondos en USDC y libera cada tramo con contraseña operativa de Fundación y firma en Varial Wallet."
                : "Vincula el Contract ID de tu proyecto, registra el hash SHA-256 de tus evidencias y consulta los comprobantes de pago."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (mode === "fundacion") {
                  requestProtectedAction({ type: "verify" });
                } else {
                  void executeVerifyConnection();
                }
              }}
              disabled={!address || busyStep !== null}
              className="inline-flex items-center gap-1.5 rounded-full border border-light-primary bg-light-surface text-light-primary px-3.5 py-1.5 font-label text-label-sm hover:bg-light-secondary-container disabled:opacity-50 cursor-pointer"
            >
              {busyStep === "verify" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>Verificar conexión ($0 USDC)</span>
            </button>

            {contractId && (
              <a
                href={stellarExpertContractUrl(contractId)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-light-primary text-light-primary px-4 py-1.5 font-mono text-label-sm hover:bg-light-secondary-container"
              >
                <span>Ver en Stellar Expert</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        {/* Seguridad operativa y Wallet (se pueden ocultar si la página padre ya los renderiza en la Sección 1) */}
        {!hideAccountHeader && mode === "fundacion" && (
          <FoundationSecurityBanner onStatusChange={setSecurityStatus} />
        )}
        {!hideAccountHeader && <WalletStatusBar />}

        {/* Alerta guiada si falta activar cuenta Stellar o el activo USDC */}
        {address && (!accountExists || !hasUsdcTrustline) && (
          <div
            role="status"
            className="rounded-lg bg-light-surface-container border border-light-primary p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
          >
            <div className="flex flex-col gap-0.5 max-w-2xl">
              <span className="font-label text-label-lg text-light-primary">
                {!accountExists
                  ? "Activa tu cuenta Stellar antes de operar"
                  : "Habilita el activo USDC en tu wallet"}
              </span>
              <span className="font-body text-label-sm text-light-on-surface-variant">
                {!accountExists
                  ? "Tu cuenta Stellar requiere activación inicial (XLM) para habilitar el activo USDC y operar contratos."
                  : "Las cuentas que consignan o reciben fondos en Trustless Work deben tener el activo USDC habilitado."}
              </span>
            </div>

            {!accountExists ? (
              <button
                type="button"
                onClick={() => void fundXlmFriendbot()}
                disabled={busyAction !== null}
                className="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-sm hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
              >
                {busyAction === "friendbot" ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Coins className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Activar cuenta Stellar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void enableUsdcTrustline()}
                disabled={busyAction !== null}
                className="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-4 py-2 font-label text-label-sm hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
              >
                {busyAction === "trustline" ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Habilitar activo USDC</span>
              </button>
            )}
          </div>
        )}

        {/* Ayuda si ya tiene USDC habilitado pero saldo 0 */}
        {address && hasUsdcTrustline && Number(usdcBalance || 0) === 0 && (
          <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-body text-label-sm text-light-on-surface-variant">
              El activo USDC está habilitado (saldo actual:{" "}
              <strong className="font-mono">0 USDC</strong>). Requiere saldo
              USDC disponible para consignar fondos al contrato.
            </span>
            <a
              href="https://faucet.circle.com/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-light-primary text-light-primary px-3 py-1 font-label text-label-sm hover:bg-light-secondary-container"
            >
              <span>Fondear USDC</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        )}

        {/* Mensajes de confirmación o error */}
        {statusMessage && (
          <div
            role={statusMessage.kind === "err" ? "alert" : "status"}
            className={`rounded-md p-gutter-md flex flex-wrap items-center justify-between gap-2 ${
              statusMessage.kind === "ok"
                ? "bg-light-surface-container-high border border-light-primary-container text-light-primary"
                : "bg-light-error-container text-light-on-error-container"
            }`}
          >
            <span className="font-label text-label-sm">
              {statusMessage.text}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {statusMessage.receipt && (
                <button
                  type="button"
                  onClick={() => setOpenReceiptDoc(statusMessage.receipt!)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-3.5 py-1 font-label text-label-sm hover:bg-light-secondary cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ver documento resumen</span>
                </button>
              )}
              {statusMessage.txHash && (
                <a
                  href={stellarExpertTxUrl(statusMessage.txHash)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-label-sm underline"
                >
                  <span>Respaldo técnico</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* Bloque 1 (Fundación): Desplegar nuevo contrato Multi-Release */}
        {mode === "fundacion" && (
          <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-title text-title-lg text-light-on-surface">
                1. Desplegar contrato de custodia multi-hito
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setDeployPreset("compact");
                    setFundAmountUsdc("10");
                  }}
                  className={`rounded-full px-3 py-1 font-label text-label-sm cursor-pointer ${
                    deployPreset === "compact"
                      ? "bg-light-primary text-light-on-primary"
                      : "bg-light-surface border border-light-outline-variant text-light-on-surface-variant"
                  }`}
                >
                  Tramo inicial (10 USDC: 5 + 2.5 + 2.5)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeployPreset("project_goal");
                    setFundAmountUsdc(String(copToUsdc(defaultGoalCop)));
                  }}
                  className={`rounded-full px-3 py-1 font-label text-label-sm cursor-pointer ${
                    deployPreset === "project_goal"
                      ? "bg-light-primary text-light-on-primary"
                      : "bg-light-surface border border-light-outline-variant text-light-on-surface-variant"
                  }`}
                >
                  Meta completa ({formatCop(defaultGoalCop)} ={" "}
                  {copToUsdc(defaultGoalCop)} USDC)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Nombre de la campaña (sin datos personales)
                </span>
                <input
                  type="text"
                  value={deployTitle}
                  onChange={(e) => setDeployTitle(e.target.value)}
                  className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 text-label-lg"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Código del proyecto
                </span>
                <input
                  type="text"
                  value={deployEngagementId}
                  onChange={(e) => setDeployEngagementId(e.target.value)}
                  className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-label-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Cuenta receptora micro-fundación (G...)
                </span>
                <input
                  type="text"
                  value={receiverAddress}
                  onChange={(e) => setReceiverAddress(e.target.value)}
                  placeholder={address || "G... (Dirección pública Stellar)"}
                  className={`rounded border bg-light-surface px-3 py-2 font-mono text-label-sm ${
                    receiverIsSecret || receiverMissingUsdc
                      ? "border-light-error"
                      : "border-light-outline-variant"
                  }`}
                />
              </label>
            </div>

            {receiverIsSecret && (
              <p
                role="alert"
                className="inline-flex items-center gap-1.5 rounded bg-light-error-container text-light-on-error-container px-3 py-2 font-label text-label-sm"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Pegaste una llave secreta (S...). Bórrala y usa únicamente la
                  dirección pública Stellar (G...) de la micro-fundación.
                </span>
              </p>
            )}

            {/* Verificación en vivo de USDC en la cuenta receptora */}
            {!receiverIsSecret && receiverCheck && (
              <div
                className={`rounded-md px-3 py-2 flex flex-wrap items-center justify-between gap-2 font-label text-label-sm ${
                  receiverCheck.hasUsdcTrustline
                    ? "bg-light-secondary-container/70 text-light-primary border border-light-primary-container"
                    : "bg-light-error-container text-light-on-error-container"
                }`}
              >
                <div className="flex items-center gap-2">
                  {receiverCheck.hasUsdcTrustline ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {receiverCheck.hasUsdcTrustline
                      ? `Cuenta receptora verificada (${shortenStellarKey(receiverCheck.address, 6, 5)}): activo USDC habilitado.`
                      : !receiverCheck.exists
                        ? `La cuenta receptora (${shortenStellarKey(receiverCheck.address, 6, 5)}) aún no está activada en Stellar ni tiene USDC habilitado.`
                        : `La cuenta receptora (${shortenStellarKey(receiverCheck.address, 6, 5)}) aún no tiene el activo USDC habilitado. Debes habilitarlo antes de enviar fondos.`}
                  </span>
                </div>

                {!receiverCheck.hasUsdcTrustline &&
                  receiverIsConnectedWallet && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        void (receiverCheck.exists
                          ? enableUsdcTrustline()
                          : fundXlmFriendbot())
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-3 py-1 font-label text-[12px] hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
                    >
                      <span>
                        {receiverCheck.exists
                          ? "Habilitar USDC ahora"
                          : "Activar cuenta ahora"}
                      </span>
                    </button>
                  )}

                {!receiverCheck.hasUsdcTrustline &&
                  !receiverIsConnectedWallet && (
                    <button
                      type="button"
                      disabled={checkingReceiver}
                      onClick={() => void checkReceiverAccount(effectiveReceiver)}
                      className="inline-flex items-center gap-1 rounded-full border border-current px-3 py-1 font-label text-[12px] cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${checkingReceiver ? "animate-spin" : ""}`}
                        aria-hidden="true"
                      />
                      <span>Reverificar</span>
                    </button>
                  )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-body text-label-sm text-light-on-surface-variant">
                Activo: <code className="font-mono">USDC</code> · Comisión
                plataforma: 0% · Protegido con contraseña operativa
              </span>
              <button
                type="button"
                onClick={() => requestProtectedAction({ type: "deploy" })}
                disabled={!address || busyStep !== null || receiverIsSecret}
                className="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-5 py-2 font-label text-label-sm hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
              >
                {busyStep === "deploy" ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Rocket className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {busyStep === "deploy"
                    ? "Firmando despliegue..."
                    : "Desplegar contrato de custodia"}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Bloque 2: Consultar y operar sobre el Contract ID activo */}
        <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-end justify-between gap-gutter-sm">
            <label className="flex-1 min-w-[260px] flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Contract ID del Escrow (56 caracteres iniciando por C)
              </span>
              <input
                type="text"
                value={contractId}
                onChange={(e) => setContractId(e.target.value)}
                placeholder="Pega un Contract ID (C...) o selecciona uno disponible abajo"
                className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 font-mono text-label-sm"
              />
            </label>
            <button
              type="button"
              onClick={() => void fetchOnChainEscrow(contractId)}
              disabled={!contractId.trim() || loadingEscrow}
              className="inline-flex items-center gap-1.5 rounded-full border border-light-primary bg-light-surface text-light-primary px-4 py-2 font-label text-label-sm hover:bg-light-secondary-container disabled:opacity-50 cursor-pointer"
            >
              {loadingEscrow ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
              )}
              <span>Verificar estado</span>
            </button>
          </div>

          {availableContracts.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-label text-[12px] text-light-on-surface-variant">
                Contratos desplegados disponibles:
              </span>
              {availableContracts.map((cid) => (
                <button
                  key={cid}
                  type="button"
                  onClick={() => {
                    setContractId(cid);
                    void fetchOnChainEscrow(cid);
                  }}
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] border cursor-pointer transition-colors ${
                    contractId.trim() === cid
                      ? "bg-light-primary text-light-on-primary border-light-primary"
                      : "bg-light-surface border-light-outline-variant text-light-primary hover:bg-light-secondary-container"
                  }`}
                >
                  {shortenStellarKey(cid, 5, 5)}
                </button>
              ))}
            </div>
          )}

          {/* Fondeo en USDC (Fundación) */}
          {mode === "fundacion" && contractId.trim() && (
            <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-sm flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-label text-label-sm text-light-on-surface">
                  2. Consignar fondos en custodia (USDC):
                </span>
                <input
                  type="number"
                  min={0.1}
                  step="0.5"
                  value={fundAmountUsdc}
                  onChange={(e) => setFundAmountUsdc(e.target.value)}
                  className="w-28 rounded border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1 font-mono text-label-sm text-right"
                />
                <span className="font-mono text-label-sm text-light-on-surface-variant">
                  USDC
                </span>
              </div>
              <button
                type="button"
                onClick={() => requestProtectedAction({ type: "fund" })}
                disabled={!address || busyStep !== null}
                className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-4 py-1.5 font-label text-label-sm hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
              >
                {busyStep === "fund" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Consignar {fundAmountUsdc} USDC</span>
              </button>
            </div>
          )}

          {/* Nota de evidencia para micro-fundación */}
          {contractId.trim() && (
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Descripción de evidencia (se convierte en hash SHA-256 anónimo
                antes de registrarse)
              </span>
              <input
                type="text"
                value={evidenceInput}
                onChange={(e) => setEvidenceInput(e.target.value)}
                className="rounded border border-light-outline-variant bg-light-surface px-3 py-1.5 text-label-sm"
              />
            </label>
          )}

          {/* Lista de hitos reales leídos con validateOnChain=true */}
          {onChainEscrow && onChainEscrow.milestones && (
            <div className="flex flex-col gap-2.5 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label text-label-lg text-light-primary">
                  Hitos del contrato · {onChainEscrow.title || "Escrow RENOVA"}
                </span>
                <span className="rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-0.5 font-mono text-label-sm">
                  Saldo en custodia: {onChainEscrow.balance ?? 0} USDC
                </span>
              </div>

              {onChainEscrow.milestones.map((ms, idx) => {
                const approved = Boolean(ms.flags?.approved);
                const released = Boolean(ms.flags?.released);
                const amountNum = Number(ms.amount || 0);
                const msTitle = ms.description || `Hito ${idx + 1}`;

                return (
                  <div
                    key={idx}
                    className="rounded-md bg-light-surface border border-light-outline-variant p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex flex-col gap-0.5 max-w-xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-light-surface-container px-2.5 py-0.5 font-mono text-label-sm text-light-primary">
                          Hito {idx + 1} · {amountNum} USDC
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                            released
                              ? "bg-light-primary-container text-light-on-primary-container"
                              : approved
                                ? "bg-light-secondary-container text-light-primary"
                                : "bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant"
                          }`}
                        >
                          {released
                            ? "Desembolsado"
                            : approved
                              ? "Aprobado (listo para desembolsar)"
                              : ms.status || "Pendiente"}
                        </span>
                      </div>
                      <span className="font-body text-label-lg text-light-on-surface">
                        {msTitle}
                      </span>
                      {ms.receiver && (
                        <span className="font-mono text-[12px] text-light-on-surface-variant">
                          Receptor: {shortenStellarKey(ms.receiver, 6, 5)}
                        </span>
                      )}
                      {ms.evidence && (
                        <span className="font-mono text-label-sm text-light-secondary break-all">
                          Evidencia registrada: {ms.evidence}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!released && !approved && (
                        <button
                          type="button"
                          onClick={() => void handleSubmitEvidenceOnChain(idx)}
                          disabled={!address || busyStep !== null}
                          className="inline-flex items-center gap-1 rounded-full border border-light-outline text-light-primary px-3 py-1.5 font-label text-label-sm hover:bg-light-secondary-container disabled:opacity-50 cursor-pointer"
                        >
                          {busyStep === `evidence-${idx}` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Send className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>Registrar evidencia</span>
                        </button>
                      )}

                      {mode === "fundacion" && !approved && !released && (
                        <button
                          type="button"
                          onClick={() =>
                            requestProtectedAction({
                              type: "approve",
                              milestoneIndex: idx,
                              milestoneTitle: msTitle,
                            })
                          }
                          disabled={!address || busyStep !== null}
                          className="inline-flex items-center gap-1 rounded-full bg-light-secondary text-light-on-secondary px-3 py-1.5 font-label text-label-sm hover:bg-light-primary disabled:opacity-50 cursor-pointer"
                        >
                          {busyStep === `approve-${idx}` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>Aprobar hito</span>
                        </button>
                      )}

                      {mode === "fundacion" && approved && !released && (
                        <button
                          type="button"
                          onClick={() =>
                            requestProtectedAction({
                              type: "release",
                              milestoneIndex: idx,
                              amountUsdc: amountNum,
                              milestoneTitle: msTitle,
                              receiver: ms.receiver,
                            })
                          }
                          disabled={!address || busyStep !== null}
                          className="inline-flex items-center gap-1 rounded-full bg-light-primary text-light-on-primary px-3.5 py-1.5 font-label text-label-sm hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
                        >
                          {busyStep === `release-${idx}` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>Liberar {amountNum} USDC</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {showReceipts && (
        <EscrowReceiptsList
          title={
            mode === "fundacion"
              ? "Comprobantes de pagos y operaciones"
              : "Comprobantes oficiales de pagos recibidos"
          }
          subtitle={
            mode === "fundacion"
              ? "Cada despliegue, consignación y liberación genera un comprobante oficial imprimible en PDF que también se comparte automáticamente con la micro-fundación."
              : "Ingresa tu Sello RENOVA, tu Contract ID (C...) o tu cuenta receptora Stellar (G...) para consultar, ver el documento sencillo e imprimir en PDF los comprobantes de tus pagos."
          }
          orgCode={mode === "microfundacion" ? recipientOrgCode : undefined}
          projectCode={
            mode === "microfundacion" ? defaultEngagementId : undefined
          }
          allowLookup={mode === "microfundacion"}
          refreshKey={receiptRefreshKey}
        />
      )}

      {mode === "fundacion" && (
        <FoundationPasswordConfirmModal
          open={pendingAction !== null}
          actionTitle={modalCopy.title}
          actionSummary={modalCopy.summary}
          submitting={authSubmitting}
          errorMessage={authModalError}
          onCancel={() => {
            setPendingAction(null);
            setAuthModalError(null);
          }}
          onConfirm={handleConfirmPassword}
        />
      )}
      <HumanReadableReceiptModal
        receipt={openReceiptDoc}
        onClose={() => setOpenReceiptDoc(null)}
      />
    </div>
  );
}
