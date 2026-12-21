"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Lock,
  MessageSquareLock,
  Send,
  X,
} from "lucide-react";
import type { PrivateMessage } from "@/lib/types";

export interface ApprovedMessageRecipient {
  orgCode: string;
  orgName: string;
  projectCode: string;
  projectTitle: string;
  approved: boolean;
}

interface FoundationMessageComposerProps {
  recipients: ApprovedMessageRecipient[];
  initialRecipient?: ApprovedMessageRecipient | null;
  onClose?: () => void;
  embedded?: boolean;
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-CO", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function FoundationMessageComposer({
  recipients,
  initialRecipient,
  onClose,
  embedded = false,
}: FoundationMessageComposerProps) {
  const [selectedCode, setSelectedCode] = useState(
    initialRecipient?.orgCode || recipients[0]?.orgCode || "",
  );
  const selected =
    recipients.find((r) => r.orgCode === selectedCode) ??
    initialRecipient ??
    recipients[0] ??
    null;

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [thread, setThread] = useState<PrivateMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "ok" | "err";
    text: string;
  } | null>(null);

  const loadThread = useCallback(async (orgCode: string) => {
    if (!orgCode) return;
    try {
      const res = await fetch(
        `/api/messages?scope=fundacion&orgCode=${encodeURIComponent(orgCode)}`,
        { cache: "no-store" },
      );
      const json = (await res.json()) as { messages?: PrivateMessage[] };
      if (res.ok && Array.isArray(json.messages)) {
        setThread(json.messages);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (initialRecipient?.orgCode) {
      setSelectedCode(initialRecipient.orgCode);
    }
  }, [initialRecipient]);

  useEffect(() => {
    if (selected?.orgCode) {
      void loadThread(selected.orgCode);
    }
  }, [selected?.orgCode, loadThread]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;

    setSending(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientOrgCode: selected.orgCode,
          recipientOrgName: selected.orgName,
          projectCode: selected.projectCode,
          projectTitle: selected.projectTitle,
          senderRole: "FUNDACION",
          senderName: "Fundación Reciclando Sonrisas",
          subject: subject.trim(),
          body: body.trim(),
          projectApproved: selected.approved,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "No se pudo enviar el mensaje privado.");
      }
      setSubject("");
      setBody("");
      setFeedback({
        kind: "ok",
        text: `Mensaje privado enviado exclusivamente a ${selected.orgName} (${selected.orgCode}). Se activó su campanita de notificaciones.`,
      });
      await loadThread(selected.orgCode);
    } catch (err) {
      setFeedback({
        kind: "err",
        text:
          err instanceof Error
            ? err.message
            : "Error al enviar el mensaje privado.",
      });
    } finally {
      setSending(false);
    }
  };

  if (recipients.length === 0) {
    return (
      <div className="rounded-xl bg-light-surface-container-low border border-light-outline-variant p-gutter-lg text-center font-body text-body-md text-light-on-surface-variant">
        Aún no hay proyectos aprobados disponibles para mensajería directa.
      </div>
    );
  }

  const content = (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex items-start justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-sm">
        <div className="flex flex-col gap-1">
          <span className="inline-flex self-start items-center gap-1.5 rounded-full bg-light-primary-container text-light-on-primary-container px-3 py-0.5 font-label text-label-sm">
            <MessageSquareLock className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
            <span>Canal privado 1 a 1 · Solo micro-fundación destinataria</span>
          </span>
          <h2 className="font-headline text-headline-md text-light-primary">
            Mensajería directa con proyectos aprobados
          </h2>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar mensajería privada"
            className="w-9 h-9 rounded-full border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 flex flex-col gap-gutter-md"
        >
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">
              Proyecto aprobado y micro-fundación destinataria (visibilidad exclusiva)
            </span>
            <select
              value={selected?.orgCode ?? ""}
              onChange={(e) => {
                setSelectedCode(e.target.value);
                setFeedback(null);
              }}
              className="rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
            >
              {recipients.map((r) => (
                <option key={`${r.orgCode}-${r.projectCode}`} value={r.orgCode}>
                  {r.orgName} ({r.orgCode}) — {r.projectTitle}
                </option>
              ))}
            </select>
          </label>

          {selected && (
            <div className="rounded-md bg-light-secondary-container/70 border border-light-primary-container px-3 py-2 flex items-center gap-2 font-label text-label-sm text-light-primary">
              <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Destinatario único: <strong>{selected.orgName}</strong> (
                <span className="font-mono">{selected.orgCode}</span>). Ningún
                otro proyecto ni la vista pública podrán leer este mensaje.
              </span>
            </div>
          )}

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">
              Asunto
            </span>
            <input
              type="text"
              required
              minLength={3}
              maxLength={140}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Ej. Confirmación de cuenta receptora y cronograma Hito 1"
              className="rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">
              Mensaje privado
            </span>
            <textarea
              rows={4}
              required
              minLength={5}
              maxLength={2000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Escribe indicaciones de ejecución, verificación de cuenta Stellar o próximos pasos de desembolso..."
              className="rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
            />
          </label>

          {feedback && (
            <div
              role={feedback.kind === "err" ? "alert" : "status"}
              className={`rounded-md p-3 font-label text-label-sm flex items-center gap-2 ${
                feedback.kind === "ok"
                  ? "bg-light-surface-container-high text-light-primary"
                  : "bg-light-error-container text-light-on-error-container"
              }`}
            >
              {feedback.kind === "ok" && (
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sending || !selected}
              className="inline-flex items-center gap-2 rounded-full bg-light-primary text-light-on-primary px-gutter-lg py-2.5 font-label text-label-sm hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>
                {sending ? "Enviando mensaje..." : "Enviar mensaje privado"}
              </span>
            </button>
          </div>
        </form>

        <div className="lg:col-span-5 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm max-h-[380px] overflow-y-auto">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-light-outline-variant">
            <span className="font-label text-label-sm text-light-primary">
              Historial privado ({thread.length})
            </span>
            {selected && (
              <span className="font-mono text-[11px] text-light-on-surface-variant">
                {selected.orgCode}
              </span>
            )}
          </div>

          {thread.length === 0 ? (
            <p className="font-body text-label-sm text-light-on-surface-variant py-6 text-center">
              Sin mensajes enviados todavía a esta micro-fundación.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {thread.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-md p-2.5 border flex flex-col gap-1 ${
                    msg.senderRole === "FUNDACION"
                      ? "bg-light-surface border-light-primary-container"
                      : "bg-light-surface-container border-light-outline-variant"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-[11px] text-light-secondary">
                      {msg.senderName}
                    </span>
                    <span className="font-mono text-[11px] text-light-on-surface-variant">
                      {formatDateTime(msg.createdAt)}
                    </span>
                  </div>
                  <p className="font-title text-label-sm font-semibold text-light-on-surface">
                    {msg.subject}
                  </p>
                  <p className="font-body text-[12px] text-light-on-surface-variant whitespace-pre-line">
                    {msg.body}
                  </p>
                  {msg.senderRole === "FUNDACION" && (
                    <span className="font-label text-[11px] text-light-on-surface-variant">
                      {msg.readAt ? "✓ Leído por la micro-fundación" : "• Enviado (pendiente de lectura)"}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (embedded) {
    return (
      <section className="rounded-xl bg-light-surface border border-light-outline-variant p-gutter-lg">
        {content}
      </section>
    );
  }

  return content;
}
