"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";

export const FOUNDATION_SECURITY_EVENT = "renova:foundation-security-updated";

export interface SecurityStatusResponse {
  configured: boolean;
  updatedAt: string | null;
  locked: boolean;
  lockedUntil: string | null;
  remainingAttempts: number;
}

function broadcastSecurityStatus(nextStatus: SecurityStatusResponse) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<SecurityStatusResponse>(FOUNDATION_SECURITY_EVENT, {
      detail: nextStatus,
    }),
  );
}

interface FoundationSecurityBannerProps {
  onStatusChange?: (status: SecurityStatusResponse) => void;
}

export function FoundationSecurityBanner({
  onStatusChange,
}: FoundationSecurityBannerProps) {
  const [status, setStatus] = useState<SecurityStatusResponse | null>(null);
  const [showSetup, setShowSetup] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showChars, setShowChars] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "ok" | "err";
    text: string;
  } | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/fundacion/security", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as SecurityStatusResponse;
      setStatus(json);
      onStatusChange?.(json);
      broadcastSecurityStatus(json);
    } catch {
      // ignore
    }
  }, [onStatusChange]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (newPassword !== confirmPassword) {
      setFeedback({
        kind: "err",
        text: "La confirmación no coincide con la nueva contraseña.",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/fundacion/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "setup",
          newPassword,
          ...(status?.configured ? { currentPassword } : {}),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        status?: SecurityStatusResponse;
      };
      if (!res.ok || !json.ok) {
        throw new Error(
          json.message ||
            json.error ||
            "No se pudo guardar la contraseña operativa.",
        );
      }
      if (json.status) {
        setStatus(json.status);
        onStatusChange?.(json.status);
        broadcastSecurityStatus(json.status);
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowSetup(false);
      setFeedback({
        kind: "ok",
        text: json.message || "Contraseña operativa guardada correctamente.",
      });
    } catch (err) {
      setFeedback({
        kind: "err",
        text:
          err instanceof Error
            ? err.message
            : "Error al guardar la contraseña operativa.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={`rounded-lg border p-gutter-md flex flex-col gap-gutter-sm ${
        status?.configured
          ? "bg-light-surface-container-low border-light-primary-container"
          : "bg-light-surface-container border-light-primary"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex items-start gap-2.5 min-w-0">
          {status?.configured ? (
            <ShieldCheck
              className="w-5 h-5 text-light-primary shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : (
            <ShieldAlert
              className="w-5 h-5 text-light-primary shrink-0 mt-0.5"
              aria-hidden="true"
            />
          )}
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-lg text-light-primary">
              {status === null
                ? "Verificando contraseña operativa de consignaciones..."
                : status.configured
                  ? "Contraseña operativa de consignaciones activa (cifrada en servidor)"
                  : "Paso de seguridad requerido: crea tu contraseña operativa"}
            </span>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              {status?.configured
                ? "Se solicitará antes de desplegar escrows, consignar fondos o liberar pagos por hito. Protegida con scrypt + bloqueo por intentos."
                : "Antes de autorizar cualquier consignación o desembolso en Trustless Work, Fundación Reciclando Sonrisas debe crear una contraseña operativa."}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowSetup((prev) => !prev);
            setFeedback(null);
          }}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-label text-label-sm transition-colors cursor-pointer shrink-0 ${
            status?.configured
              ? "border border-light-outline bg-light-surface text-light-primary hover:bg-light-secondary-container"
              : "bg-light-primary text-light-on-primary hover:bg-light-secondary"
          }`}
        >
          <KeyRound className="w-4 h-4" aria-hidden="true" />
          <span>
            {showSetup
              ? "Ocultar formulario"
              : status?.configured
                ? "Cambiar contraseña"
                : "Crear contraseña operativa"}
          </span>
        </button>
      </div>

      {feedback && (
        <p
          role={feedback.kind === "err" ? "alert" : "status"}
          className={`rounded-md px-3 py-2 font-label text-label-sm flex items-center gap-1.5 ${
            feedback.kind === "ok"
              ? "bg-light-surface-container-high text-light-primary"
              : "bg-light-error-container text-light-on-error-container"
          }`}
        >
          {feedback.kind === "ok" && (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </p>
      )}

      {showSetup && (
        <form
          onSubmit={handleSavePassword}
          className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-sm">
            {status?.configured && (
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">
                  Contraseña actual
                </span>
                <input
                  type={showChars ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="rounded border border-light-outline bg-light-surface-container-low px-3 py-2 text-label-lg focus:border-light-primary focus:outline-none"
                />
              </label>
            )}
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Nueva contraseña (mín. 8 caracteres, letras y números)
              </span>
              <input
                type={showChars ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Ej. Sonrisas2026!"
                className="rounded border border-light-outline bg-light-surface-container-low px-3 py-2 text-label-lg focus:border-light-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Confirmar contraseña
              </span>
              <input
                type={showChars ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="rounded border border-light-outline bg-light-surface-container-low px-3 py-2 text-label-lg focus:border-light-primary focus:outline-none"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowChars((prev) => !prev)}
              className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant hover:text-light-primary cursor-pointer"
            >
              {showChars ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{showChars ? "Ocultar caracteres" : "Mostrar caracteres"}</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-5 py-2 font-label text-label-sm hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{saving ? "Guardando..." : "Guardar contraseña segura"}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

interface FoundationPasswordConfirmModalProps {
  open: boolean;
  actionTitle: string;
  actionSummary: string;
  submitting?: boolean;
  errorMessage?: string | null;
  onCancel: () => void;
  onConfirm: (password: string) => void;
}

export function FoundationPasswordConfirmModal({
  open,
  actionTitle,
  actionSummary,
  submitting = false,
  errorMessage,
  onCancel,
  onConfirm,
}: FoundationPasswordConfirmModalProps) {
  const [password, setPassword] = useState("");
  const [showChars, setShowChars] = useState(false);

  useEffect(() => {
    if (!open) {
      setPassword("");
      setShowChars(false);
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="foundation-auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onCancel();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/50 p-gutter-md"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm(password);
        }}
        className="w-full max-w-md rounded-xl bg-light-surface border border-light-outline-variant shadow-[0_12px_32px_rgba(15,31,24,0.2)] p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex items-start justify-between gap-2 border-b border-light-outline-variant pb-gutter-sm">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-light-primary-container flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-light-primary" aria-hidden="true" />
            </div>
            <div className="flex flex-col">
              <span className="font-label text-[11px] uppercase tracking-wide text-light-secondary">
                Doble verificación · Reciclando Sonrisas
              </span>
              <h3
                id="foundation-auth-modal-title"
                className="font-headline text-title-lg text-light-primary"
              >
                {actionTitle}
              </h3>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            aria-label="Cancelar autorización"
            className="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-3 font-body text-label-sm text-light-on-surface">
          {actionSummary}
        </p>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-sm text-light-on-surface">
            Contraseña operativa de Fundación
          </span>
          <div className="relative flex items-center">
            <input
              type={showChars ? "text" : "password"}
              required
              autoFocus
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ingresa tu contraseña operativa..."
              className="w-full rounded border border-light-outline bg-light-surface-container-low pl-3 pr-10 py-2.5 text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary-container"
            />
            <button
              type="button"
              onClick={() => setShowChars((prev) => !prev)}
              aria-label={showChars ? "Ocultar contraseña" : "Ver contraseña"}
              className="absolute right-2.5 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
            >
              {showChars ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <span className="font-body text-[12px] text-light-on-surface-variant">
            Se valida en el servidor antes de abrir Varial Wallet para firmar.
          </span>
        </label>

        {errorMessage && (
          <p
            role="alert"
            className="rounded-md bg-light-error-container text-light-on-error-container px-3 py-2 font-label text-label-sm"
          >
            {errorMessage}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="rounded-full border border-light-outline px-4 py-2 font-label text-label-sm text-light-primary hover:bg-light-surface-container cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting || !password.trim()}
            className="inline-flex items-center gap-1.5 rounded-full bg-light-primary text-light-on-primary px-5 py-2 font-label text-label-sm hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>{submitting ? "Verificando..." : "Autorizar y firmar"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
