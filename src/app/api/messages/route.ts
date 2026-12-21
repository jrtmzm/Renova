import { NextResponse } from "next/server";
import { z } from "zod";
import { dbRepository } from "@/lib/storage/repository";
import { isStellarSecretKey } from "@/lib/privacy";
import type { PrivateMessage } from "@/lib/types";

export const dynamic = "force-dynamic";

function normalizeCode(code: string): string {
  return code.trim().replace(/^#/, "").toUpperCase();
}

const CreateMessageSchema = z.object({
  recipientOrgCode: z.string().trim().min(2).max(60),
  recipientOrgName: z.string().trim().min(2).max(160),
  projectCode: z.string().trim().min(2).max(80),
  projectTitle: z.string().trim().min(2).max(180),
  senderRole: z.enum(["FUNDACION", "MICROFUNDACION"]),
  senderName: z.string().trim().min(2).max(120),
  subject: z
    .string()
    .trim()
    .min(3, "El asunto debe tener al menos 3 caracteres.")
    .max(140),
  body: z
    .string()
    .trim()
    .min(5, "El mensaje debe tener al menos 5 caracteres.")
    .max(2000),
  projectApproved: z.boolean().optional(),
  relatedReceiptId: z.string().trim().max(80).optional(),
});

const MarkReadSchema = z.object({
  orgCode: z.string().trim().min(2).max(60),
  messageId: z.string().trim().max(80).optional(),
  markAll: z.boolean().optional(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope") || "micro";
  const rawOrgCode = searchParams.get("orgCode")?.trim() || "";
  const rawProjectCode = searchParams.get("projectCode")?.trim() || "";

  const db = await dbRepository.read();

  if (scope === "fundacion") {
    const filtered = db.messages.filter((m) => {
      if (rawOrgCode && normalizeCode(m.recipientOrgCode) !== normalizeCode(rawOrgCode)) {
        return false;
      }
      if (rawProjectCode && normalizeCode(m.projectCode) !== normalizeCode(rawProjectCode)) {
        return false;
      }
      return true;
    });
    return NextResponse.json({
      messages: filtered,
      total: filtered.length,
    });
  }

  // Strict 1-to-1 isolation for micro-foundations: MUST provide orgCode and only receives its own messages.
  if (!rawOrgCode) {
    return NextResponse.json(
      {
        error:
          "Se requiere el código de organización para consultar mensajes privados.",
      },
      { status: 400 },
    );
  }

  const targetCode = normalizeCode(rawOrgCode);
  const scopedMessages = db.messages.filter(
    (m) => normalizeCode(m.recipientOrgCode) === targetCode,
  );
  const unreadCount = scopedMessages.filter(
    (m) => m.senderRole === "FUNDACION" && !m.readAt,
  ).length;

  return NextResponse.json({
    orgCode: targetCode,
    messages: scopedMessages,
    unreadCount,
  });
}

export async function POST(request: Request) {
  const raw = await request.json().catch(() => null);
  const parsed = CreateMessageSchema.safeParse(raw);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Revisa los campos del mensaje privado.",
      },
      { status: 400 },
    );
  }

  if (
    isStellarSecretKey(parsed.data.body) ||
    isStellarSecretKey(parsed.data.subject)
  ) {
    return NextResponse.json(
      {
        error:
          "Bloqueo de seguridad: nunca compartas una llave secreta Stellar (S...) por mensajería.",
      },
      { status: 400 },
    );
  }

  if (
    parsed.data.senderRole === "FUNDACION" &&
    parsed.data.projectApproved === false
  ) {
    return NextResponse.json(
      {
        error:
          "Solo se pueden enviar mensajes operativos directos a proyectos aprobados o publicados.",
      },
      { status: 403 },
    );
  }

  const created = await dbRepository.update((db) => {
    const msg: PrivateMessage = {
      id: `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      recipientOrgCode: normalizeCode(parsed.data.recipientOrgCode),
      recipientOrgName: parsed.data.recipientOrgName,
      projectCode: normalizeCode(parsed.data.projectCode),
      projectTitle: parsed.data.projectTitle,
      senderRole: parsed.data.senderRole,
      senderName: parsed.data.senderName,
      subject: parsed.data.subject,
      body: parsed.data.body,
      ...(parsed.data.relatedReceiptId
        ? { relatedReceiptId: parsed.data.relatedReceiptId }
        : {}),
      createdAt: new Date().toISOString(),
    };
    db.messages.unshift(msg);
    return msg;
  });

  return NextResponse.json({ message: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const raw = await request.json().catch(() => null);
  const parsed = MarkReadSchema.safeParse(raw);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos para marcar mensajes como leídos." },
      { status: 400 },
    );
  }

  const targetCode = normalizeCode(parsed.data.orgCode);
  const now = new Date().toISOString();

  const updatedCount = await dbRepository.update((db) => {
    let count = 0;
    for (const msg of db.messages) {
      if (normalizeCode(msg.recipientOrgCode) !== targetCode) continue;
      if (parsed.data.markAll) {
        if (!msg.readAt && msg.senderRole === "FUNDACION") {
          msg.readAt = now;
          count += 1;
        }
      } else if (parsed.data.messageId && msg.id === parsed.data.messageId) {
        if (!msg.readAt) {
          msg.readAt = now;
          count += 1;
        }
      }
    }
    return count;
  });

  return NextResponse.json({ ok: true, updatedCount });
}
