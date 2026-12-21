"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  CheckCheck,
  ExternalLink,
  Lock,
  MailOpen,
  ReceiptText,
  Send,
  X,
} from "lucide-react";
import type { PrivateMessage } from "@/lib/types";

interface MicroNotificationBellProps {
  orgCode: string;
  orgName: string;
  onOpenReceipts?: () => void;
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

export function MicroNotificationBell({
  orgCode,
  orgName,
  onOpenReceipts,
}: MicroNotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<PrivateMessage[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [replyBusy, setReplyBusy] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const fetchMessages = useCallback(async () => {
    if (!orgCode) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/messages?scope=micro&orgCode=${encodeURIComponent(orgCode)}`,
        { cache: "no-store" },
      );
      const json = (await res.json()) as {
        messages?: PrivateMessage[];
        unreadCount?: number;
      };
      if (res.ok && Array.isArray(json.messages)) {
        setMessages(json.messages);
        setUnreadCount(Number(json.unreadCount || 0));
      }
    } catch {
      // keep last known notifications
    } finally {
      setLoading(false);
    }
  }, [orgCode]);

  useEffect(() => {
    void fetchMessages();
    const timer = window.setInterval(() => {
      void fetchMessages();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [fetchMessages]);

  useEffect(() => {
    if (!open) return;
    void fetchMessages();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onClickOutside);
    };
  }, [open, fetchMessages]);

  const handleMarkRead = async (messageId?: string) => {
    try {
      await fetch("/api/messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orgCode,
          ...(messageId ? { messageId } : { markAll: true }),
        }),
      });
      await fetchMessages();
    } catch {
      // ignore
    }
  };

  const handleSendReply = async (parent: PrivateMessage) => {
    if (replyBody.trim().length < 5) {
      setReplyError("Escribe al menos 5 caracteres en tu respuesta.");
      return;
    }
    setReplyBusy(true);
    setReplyError(null);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientOrgCode: orgCode,
          recipientOrgName: orgName,
          projectCode: parent.projectCode,
          projectTitle: parent.projectTitle,
          senderRole: "MICROFUNDACION",
          senderName: orgName,
          subject: `Re: ${parent.subject}`,
          body: replyBody.trim(),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "No se pudo enviar la respuesta.");
      }
      setReplyBody("");
      setReplyingToId(null);
      await fetchMessages();
    } catch (err) {
      setReplyError(
        err instanceof Error ? err.message : "Error al enviar la respuesta.",
      );
    } finally {
      setReplyBusy(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Notificaciones privadas (${unreadCount} sin leer)`}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface text-light-primary hover:bg-light-secondary-container transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
      >
        <Bell className="w-4 h-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-light-error text-white font-mono text-[11px] font-bold flex items-center justify-center tabular-nums shadow-xs">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notificaciones y mensajes privados"
          className="fixed sm:absolute right-2 sm:right-0 top-[68px] sm:top-12 z-50 w-[calc(100vw-1rem)] sm:w-[420px] max-h-[80vh] flex flex-col rounded-xl bg-light-surface border border-light-outline-variant shadow-[0_12px_32px_rgba(15,31,24,0.18)] overflow-hidden"
        >
          <div className="p-gutter-md bg-light-surface-container-low border-b border-light-outline-variant flex items-start justify-between gap-2">
            <div className="flex flex-col gap-0.5 min-w-0">
              <div className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-light-primary shrink-0" aria-hidden="true" />
                <span className="font-title text-label-lg font-semibold text-light-primary truncate">
                  Mensajes privados · {orgName}
                </span>
              </div>
              <span className="font-body text-[12px] text-light-on-surface-variant">
                Canal exclusivo 1 a 1 ({orgCode}). Ninguna otra organización puede
                ver estos mensajes.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar notificaciones"
              className="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {unreadCount > 0 && (
            <div className="px-gutter-md py-2 bg-light-primary-container/50 border-b border-light-outline-variant flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-light-primary">
                {unreadCount} mensaje{unreadCount === 1 ? "" : "s"} sin leer
              </span>
              <button
                type="button"
                onClick={() => void handleMarkRead()}
                className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary underline hover:text-light-secondary cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Marcar todo leído</span>
              </button>
            </div>
          )}

          <div className="overflow-y-auto flex-1 divide-y divide-light-outline-variant">
            {loading && messages.length === 0 ? (
              <div className="p-gutter-lg text-center font-body text-label-sm text-light-on-surface-variant">
                Cargando mensajes privados...
              </div>
            ) : messages.length === 0 ? (
              <div className="p-gutter-xl text-center flex flex-col items-center gap-2">
                <MailOpen
                  className="w-8 h-8 text-light-outline"
                  aria-hidden="true"
                />
                <p className="font-label text-label-lg text-light-on-surface">
                  Sin mensajes privados aún
                </p>
                <p className="font-body text-label-sm text-light-on-surface-variant">
                  Cuando Fundación Reciclando Sonrisas envíe indicaciones sobre tu
                  proyecto aprobado o libere un pago Trustless Work, recibirás la
                  notificación aquí.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isUnread =
                  msg.senderRole === "FUNDACION" && !msg.readAt;
                const isFromFoundation = msg.senderRole === "FUNDACION";
                return (
                  <article
                    key={msg.id}
                    className={`p-gutter-md flex flex-col gap-2 transition-colors ${
                      isUnread
                        ? "bg-light-primary-container/30"
                        : "bg-light-surface"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {isUnread && (
                            <span
                              className="w-2 h-2 rounded-full bg-light-primary shrink-0"
                              aria-label="Sin leer"
                            />
                          )}
                          <span className="font-label text-[11px] uppercase tracking-wide text-light-secondary">
                            {isFromFoundation
                              ? msg.senderName
                              : "Tu respuesta"}
                          </span>
                          <span className="font-mono text-[11px] text-light-on-surface-variant">
                            · {formatDateTime(msg.createdAt)}
                          </span>
                        </div>
                        <h3 className="font-title text-label-lg font-semibold text-light-on-surface">
                          {msg.subject}
                        </h3>
                        <span className="font-label text-[12px] text-light-on-surface-variant truncate">
                          Proyecto: {msg.projectTitle}
                        </span>
                      </div>
                    </div>

                    <p className="font-body text-label-sm text-light-on-surface whitespace-pre-line">
                      {msg.body}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {isUnread && (
                        <button
                          type="button"
                          onClick={() => void handleMarkRead(msg.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-light-outline-variant bg-light-surface px-2.5 py-1 font-label text-[12px] text-light-primary hover:bg-light-secondary-container cursor-pointer"
                        >
                          <CheckCheck className="w-3 h-3" aria-hidden="true" />
                          <span>Marcar leído</span>
                        </button>
                      )}

                      {msg.relatedReceiptId && onOpenReceipts && (
                        <button
                          type="button"
                          onClick={() => {
                            void handleMarkRead(msg.id);
                            setOpen(false);
                            onOpenReceipts();
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-light-primary text-light-on-primary px-2.5 py-1 font-label text-[12px] hover:bg-light-secondary cursor-pointer"
                        >
                          <ReceiptText className="w-3 h-3" aria-hidden="true" />
                          <span>Ver comprobante</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </button>
                      )}

                      {isFromFoundation && (
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingToId((prev) =>
                              prev === msg.id ? null : msg.id,
                            );
                            setReplyError(null);
                          }}
                          className="inline-flex items-center gap-1 font-label text-[12px] text-light-secondary underline hover:text-light-primary cursor-pointer"
                        >
                          <span>Responder</span>
                        </button>
                      )}
                    </div>

                    {replyingToId === msg.id && (
                      <div className="mt-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-2.5 flex flex-col gap-2">
                        <textarea
                          rows={2}
                          value={replyBody}
                          onChange={(e) => setReplyBody(e.target.value)}
                          placeholder="Escribe una respuesta privada para Fundación Reciclando Sonrisas..."
                          className="w-full rounded border border-light-outline bg-light-surface px-2.5 py-1.5 font-body text-label-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                        />
                        {replyError && (
                          <span className="font-label text-[12px] text-light-error">
                            {replyError}
                          </span>
                        )}
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setReplyingToId(null)}
                            className="rounded-full border border-light-outline-variant px-3 py-1 font-label text-[12px] text-light-on-surface-variant cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            disabled={replyBusy}
                            onClick={() => void handleSendReply(msg)}
                            className="inline-flex items-center gap-1 rounded-full bg-light-primary text-light-on-primary px-3 py-1 font-label text-[12px] hover:bg-light-secondary disabled:opacity-50 cursor-pointer"
                          >
                            <Send className="w-3 h-3" aria-hidden="true" />
                            <span>{replyBusy ? "Enviando..." : "Enviar"}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
