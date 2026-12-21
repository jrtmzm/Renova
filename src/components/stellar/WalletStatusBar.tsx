"use client";

import {
  CheckCircle2,
  Coins,
  ExternalLink,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useStellarWallet } from "./StellarWalletProvider";
import {
  shortenStellarKey,
  stellarExpertAccountUrl,
} from "@/lib/trustlessWork";

export function WalletStatusBar({ compact = false }: { compact?: boolean }) {
  const {
    address,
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
  } = useStellarWallet();

  return (
    <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div className="w-9 h-9 rounded-full bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
            <Wallet className="w-4 h-4" aria-hidden="true" />
          </div>

          {address ? (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Varial Wallet conectada
                </span>
                <a
                  href={stellarExpertAccountUrl(address)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-label-lg text-light-primary hover:underline"
                >
                  <span>{shortenStellarKey(address, 6, 6)}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              {!compact && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-light-surface border border-light-outline-variant px-2.5 py-0.5 font-mono text-label-sm text-light-on-surface tabular-nums">
                    {xlmBalance ?? "0"} XLM
                  </span>
                  <span className="rounded-full bg-light-surface border border-light-outline-variant px-2.5 py-0.5 font-mono text-label-sm text-light-primary tabular-nums">
                    {usdcBalance ?? "0"} USDC
                  </span>
                  {hasUsdcTrustline ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-light-secondary-container text-light-primary px-2.5 py-0.5 font-label text-label-sm">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>USDC habilitado</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-light-surface-container border border-light-primary text-light-primary px-2.5 py-0.5 font-label text-label-sm">
                      <span>Falta habilitar USDC</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col">
              <span className="font-label text-label-lg text-light-on-surface">
                Cuenta Stellar · Trustless Work
              </span>
              <span className="font-body text-label-sm text-light-on-surface-variant">
                Conecta Varial Wallet para autorizar operaciones de custodia y
                desembolsos sin exponer tu llave privada.
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {address ? (
            <>
              {!accountExists && (
                <button
                  type="button"
                  onClick={() => void fundXlmFriendbot()}
                  disabled={busyAction !== null}
                  className="inline-flex items-center gap-1.5 rounded-full bg-light-secondary text-light-on-secondary px-3 py-1.5 font-label text-label-sm hover:bg-light-primary disabled:opacity-50 cursor-pointer"
                >
                  {busyAction === "friendbot" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Activar cuenta Stellar</span>
                </button>
              )}

              {accountExists && !hasUsdcTrustline && (
                <button
                  type="button"
                  onClick={() => void enableUsdcTrustline()}
                  disabled={busyAction !== null}
                  className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-3 py-1.5 font-label text-label-sm hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
                >
                  {busyAction === "trustline" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Habilitar activo USDC</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void refreshAccount()}
                title="Actualizar saldos"
                className="inline-flex items-center gap-1 rounded-full border border-light-outline-variant bg-light-surface text-light-on-surface-variant px-2.5 py-1.5 font-label text-label-sm hover:border-light-primary hover:text-light-primary cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Actualizar</span>
              </button>

              <button
                type="button"
                onClick={disconnectWallet}
                className="inline-flex items-center gap-1 rounded-full border border-light-outline text-light-on-surface-variant px-3 py-1.5 font-label text-label-sm hover:bg-light-surface-container cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Desconectar</span>
              </button>
            </>
          ) : (
            <>
              <a
                href="https://varialwallet.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-light-outline-variant bg-light-surface text-light-on-surface-variant px-3 py-1.5 font-label text-label-sm hover:border-light-primary hover:text-light-primary"
              >
                <span>Instalar Varial</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => void connectWallet()}
                disabled={connecting}
                className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-4 py-1.5 font-label text-label-sm hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
              >
                {connecting ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Wallet className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{connecting ? "Conectando..." : "Conectar Varial Wallet"}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {walletError && (
        <p
          role="alert"
          className="rounded-md bg-light-error-container text-light-on-error-container px-gutter-md py-2 font-label text-label-sm"
        >
          {walletError}
        </p>
      )}
    </div>
  );
}
