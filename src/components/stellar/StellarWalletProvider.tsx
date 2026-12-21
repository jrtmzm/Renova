"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { STELLAR_TESTNET_PASSPHRASE } from "@/lib/trustlessWork";
import type { EscrowReceipt } from "@/lib/types";

export interface SyncTxMeta {
  action:
    | "verify"
    | "deploy"
    | "fund"
    | "evidence"
    | "approve"
    | "release"
    | "trustline";
  campaignId?: string;
  projectCode?: string;
  recipientOrgCode?: string;
  recipientOrgName?: string;
  title?: string;
  amountCop?: number;
  amountUsdc?: number;
  milestoneIndex?: number;
  milestoneTitle?: string;
  evidenceHash?: string;
  contractId?: string;
  receiverAddress?: string;
  signerAddress?: string;
  authorizedByPassword?: boolean;
  milestonesSummary?: Array<{
    order: number;
    title: string;
    amountUsdc: number;
    amountCop: number;
  }>;
}

export interface SendTxResponse {
  status?: string;
  message?: string;
  contractId?: string;
  txHash?: string;
  escrow?: Record<string, unknown>;
  receipt?: EscrowReceipt;
}

interface StellarWalletContextValue {
  address: string | null;
  network: string | null;
  isTestnet: boolean;
  isWalletAvailable: boolean;
  connecting: boolean;
  busyAction: string | null;
  accountExists: boolean;
  xlmBalance: string | null;
  usdcBalance: string | null;
  hasUsdcTrustline: boolean;
  walletError: string | null;
  connectWallet: () => Promise<string | null>;
  disconnectWallet: () => void;
  refreshAccount: (addr?: string) => Promise<void>;
  fundXlmFriendbot: () => Promise<void>;
  enableUsdcTrustline: () => Promise<void>;
  signAndSendXdr: (
    unsignedXdr: string,
    syncMeta?: SyncTxMeta,
  ) => Promise<SendTxResponse>;
  clearError: () => void;
}

const StellarWalletContext = createContext<StellarWalletContextValue | null>(
  null,
);

const STORAGE_KEY = "renova_stellar_wallet_addr_v1";

function detectIsTestnet(details: {
  network?: string;
  networkPassphrase?: string;
  networkUrl?: string;
}): boolean {
  const net = (details.network || "").toUpperCase();
  const pass = (details.networkPassphrase || "").toLowerCase();
  const url = (details.networkUrl || "").toLowerCase();
  if (
    net.includes("TEST") ||
    pass.includes("test sdf") ||
    url.includes("testnet")
  ) {
    return true;
  }
  if (!net && !pass && !url) return true;
  return false;
}

export function StellarWalletProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [address, setAddress] = useState<string | null>(null);
  const [network, setNetwork] = useState<string | null>(null);
  const [walletReportsTestnet, setWalletReportsTestnet] = useState(true);
  const [isWalletAvailable, setIsWalletAvailable] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [accountExists, setAccountExists] = useState(false);
  const [xlmBalance, setXlmBalance] = useState<string | null>(null);
  const [usdcBalance, setUsdcBalance] = useState<string | null>(null);
  const [hasUsdcTrustline, setHasUsdcTrustline] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);

  // If the account is confirmed on Stellar Horizon or wallet reports Testnet, treat as ready.
  const isTestnet = walletReportsTestnet || accountExists;

  const refreshAccount = useCallback(
    async (targetAddress?: string) => {
      const addr = targetAddress ?? address;
      if (!addr) return;
      try {
        const res = await fetch(
          `/api/trustless-work/escrow?account=${encodeURIComponent(addr)}`,
          { cache: "no-store" },
        );
        const json = (await res.json()) as {
          account?: {
            exists: boolean;
            xlmBalance: string;
            usdcBalance: string;
            hasUsdcTrustline: boolean;
          };
          error?: string;
        };
        if (res.ok && json.account) {
          setAccountExists(json.account.exists);
          setXlmBalance(json.account.xlmBalance);
          setUsdcBalance(json.account.usdcBalance);
          setHasUsdcTrustline(json.account.hasUsdcTrustline);
        }
      } catch {
        // Keep last known balances if Horizon temporarily fails
      }
    },
    [address],
  );

  // Detectar Varial Wallet al cargar y escuchar cambios de cuenta/red en vivo
  useEffect(() => {
    let mounted = true;
    let watcherStop: (() => void) | null = null;

    (async () => {
      try {
        const freighter = await import("@stellar/freighter-api");
        const connected = await freighter.isConnected();
        if (!mounted) return;
        setIsWalletAvailable(Boolean(connected.isConnected));

        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (connected.isConnected && saved) {
          const allowed = await freighter.isAllowed();
          if (allowed.isAllowed) {
            const [addrRes, netRes] = await Promise.all([
              freighter.getAddress(),
              freighter.getNetworkDetails(),
            ]);
            if (mounted && addrRes.address) {
              setAddress(addrRes.address);
              const detectedTestnet = detectIsTestnet(netRes);
              setWalletReportsTestnet(detectedTestnet);
              setNetwork(detectedTestnet ? "Stellar" : netRes.network || "Stellar");
              void refreshAccount(addrRes.address);
            }
          }
        }

        if (connected.isConnected && freighter.WatchWalletChanges) {
          const watcher = new freighter.WatchWalletChanges(4000);
          watcher.watch((changes) => {
            if (!mounted) return;
            if (changes.address) {
              setAddress(changes.address);
              window.localStorage.setItem(STORAGE_KEY, changes.address);
              void refreshAccount(changes.address);
            }
            if (changes.network || changes.networkPassphrase) {
              const detected = detectIsTestnet({
                network: changes.network,
                networkPassphrase: changes.networkPassphrase,
              });
              setWalletReportsTestnet(detected);
              setNetwork(detected ? "Stellar" : changes.network || "Stellar");
            }
          });
          watcherStop = () => watcher.stop();
        }
      } catch {
        if (mounted) setIsWalletAvailable(false);
      }
    })();

    return () => {
      mounted = false;
      watcherStop?.();
    };
  }, [refreshAccount]);

  const connectWallet = useCallback(async (): Promise<string | null> => {
    setConnecting(true);
    setWalletError(null);
    try {
      const freighter = await import("@stellar/freighter-api");
      const status = await freighter.isConnected();
      if (!status.isConnected) {
        setIsWalletAvailable(false);
        setWalletError(
          "No se detectó la extensión Varial Wallet en tu navegador. Instálala y recarga la página.",
        );
        return null;
      }

      setIsWalletAvailable(true);
      const access = await freighter.requestAccess();
      if (access.error) {
        throw new Error(
          typeof access.error === "string"
            ? access.error
            : access.error.message || "Acceso rechazado por la wallet.",
        );
      }
      if (!access.address) {
        throw new Error(
          "La wallet no devolvió una dirección Stellar. Verifica que tu cuenta esté desbloqueada.",
        );
      }

      const [netDetails, netBasic] = await Promise.all([
        freighter.getNetworkDetails(),
        freighter.getNetwork(),
      ]);

      const detectedTestnet =
        detectIsTestnet(netDetails) || detectIsTestnet(netBasic);

      setAddress(access.address);
      setWalletReportsTestnet(detectedTestnet);
      setNetwork(detectedTestnet ? "Stellar" : netDetails.network || "Stellar");
      window.localStorage.setItem(STORAGE_KEY, access.address);

      await refreshAccount(access.address);
      return access.address;
    } catch (err) {
      setWalletError(
        err instanceof Error
          ? err.message
          : "No se pudo conectar Varial Wallet.",
      );
      return null;
    } finally {
      setConnecting(false);
    }
  }, [refreshAccount]);

  const disconnectWallet = useCallback(() => {
    setAddress(null);
    setNetwork(null);
    setXlmBalance(null);
    setUsdcBalance(null);
    setHasUsdcTrustline(false);
    setAccountExists(false);
    setWalletError(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const signAndSendXdr = useCallback(
    async (
      unsignedXdr: string,
      syncMeta?: SyncTxMeta,
    ): Promise<SendTxResponse> => {
      const activeAddress = address ?? (await connectWallet());
      if (!activeAddress) {
        throw new Error("Conecta tu Varial Wallet para firmar la transacción.");
      }

      const freighter = await import("@stellar/freighter-api");

      // Pass explicit networkPassphrase so Varial Wallet signs on the configured Stellar network
      // even if its extension metadata temporarily reported a cached network label.
      const signed = await freighter.signTransaction(unsignedXdr, {
        networkPassphrase: STELLAR_TESTNET_PASSPHRASE,
        address: activeAddress,
      });

      if (signed.error) {
        throw new Error(
          typeof signed.error === "string"
            ? signed.error
            : signed.error.message || "La firma fue cancelada en Varial Wallet.",
        );
      }
      if (!signed.signedTxXdr) {
        throw new Error("Varial Wallet no devolvió la transacción firmada.");
      }

      const submitRes = await fetch("/api/trustless-work/send-transaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signedXdr: signed.signedTxXdr,
          ...(syncMeta ? { syncMeta } : {}),
        }),
      });

      const submitJson = (await submitRes.json()) as SendTxResponse & {
        error?: string;
      };

      if (!submitRes.ok || submitJson.status === "FAILED") {
        throw new Error(
          submitJson.error ||
            submitJson.message ||
            "La red Stellar rechazó la transacción.",
        );
      }

      await refreshAccount(activeAddress);
      return submitJson;
    },
    [address, connectWallet, refreshAccount],
  );

  const fundXlmFriendbot = useCallback(async () => {
    if (!address) return;
    setBusyAction("friendbot");
    setWalletError(null);
    try {
      const res = await fetch(
        `https://friendbot.stellar.org?addr=${encodeURIComponent(address)}`,
      );
      if (!res.ok) {
        const text = await res.text();
        if (!text.toLowerCase().includes("createaccountalreadyexist")) {
          throw new Error(
            "No se pudo activar la cuenta en Stellar (verifica si ya cuenta con balance XLM).",
          );
        }
      }
      await refreshAccount(address);
    } catch (err) {
      setWalletError(
        err instanceof Error
          ? err.message
          : "Error al activar la cuenta en Stellar.",
      );
    } finally {
      setBusyAction(null);
    }
  }, [address, refreshAccount]);

  const enableUsdcTrustline = useCallback(async () => {
    if (!address) return;
    setBusyAction("trustline");
    setWalletError(null);
    try {
      const res = await fetch("/api/trustless-work/trustline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address }),
      });
      const json = (await res.json()) as {
        unsignedTransaction?: string;
        alreadyEnabled?: boolean;
        error?: string;
      };
      if (res.ok && json.alreadyEnabled) {
        await refreshAccount(address);
        return;
      }
      if (!res.ok || !json.unsignedTransaction) {
        throw new Error(
          json.error || "No se pudo preparar la activación del activo USDC.",
        );
      }
      await signAndSendXdr(json.unsignedTransaction, { action: "trustline" });
    } catch (err) {
      setWalletError(
        err instanceof Error
          ? err.message
          : "No se pudo activar el activo USDC en tu wallet.",
      );
    } finally {
      setBusyAction(null);
    }
  }, [address, refreshAccount, signAndSendXdr]);

  return (
    <StellarWalletContext.Provider
      value={{
        address,
        network,
        isTestnet,
        isWalletAvailable,
        connecting,
        busyAction,
        accountExists,
        xlmBalance,
        usdcBalance,
        hasUsdcTrustline,
        walletError,
        connectWallet,
        disconnectWallet,
        refreshAccount,
        fundXlmFriendbot,
        enableUsdcTrustline,
        signAndSendXdr,
        clearError: () => setWalletError(null),
      }}
    >
      {children}
    </StellarWalletContext.Provider>
  );
}

export function useStellarWallet() {
  const ctx = useContext(StellarWalletContext);
  if (!ctx) {
    throw new Error(
      "useStellarWallet debe usarse dentro de StellarWalletProvider.",
    );
  }
  return ctx;
}
