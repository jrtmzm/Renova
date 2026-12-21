import { NextResponse } from "next/server";
import { z } from "zod";
import {
  configureFoundationPassword,
  getFoundationSecurityStatus,
  verifyFoundationPassword,
} from "@/lib/foundationAuth";

export const dynamic = "force-dynamic";

const SecurityActionSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("setup"),
    newPassword: z.string(),
    currentPassword: z.string().optional(),
  }),
  z.object({
    mode: z.literal("verify"),
    password: z.string(),
  }),
]);

export async function GET() {
  const status = await getFoundationSecurityStatus();
  return NextResponse.json(status);
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = SecurityActionSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Solicitud de seguridad inválida." },
      { status: 400 },
    );
  }

  if (parsed.data.mode === "setup") {
    const res = await configureFoundationPassword(
      parsed.data.newPassword,
      parsed.data.currentPassword,
    );
    return NextResponse.json(
      { ok: res.ok, message: res.message, status: res.status },
      { status: res.ok ? 200 : 400 },
    );
  }

  const check = await verifyFoundationPassword(parsed.data.password);
  const status = await getFoundationSecurityStatus();
  const httpStatus = check.ok
    ? 200
    : check.reason === "locked"
      ? 423
      : check.reason === "not_configured"
        ? 412
        : 401;

  return NextResponse.json(
    {
      ok: check.ok,
      reason: check.reason,
      message: check.message,
      status,
    },
    { status: httpStatus },
  );
}
