import { NextResponse } from "next/server";
import { z } from "zod";
import {
  configureFoundationPassword,
  FOUNDATION_AUTH_COOKIE_NAME,
  getFoundationAuthCookieOptions,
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

export async function GET(request: Request) {
  const cookieHeader = request.headers.get("cookie");
  const status = await getFoundationSecurityStatus(undefined, cookieHeader);
  return NextResponse.json(status);
}

export async function POST(request: Request) {
  const cookieHeader = request.headers.get("cookie");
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
      undefined,
      cookieHeader,
    );
    const response = NextResponse.json(
      { ok: res.ok, message: res.message, status: res.status },
      { status: res.ok ? 200 : 400 },
    );
    if (res.ok && res.cookieValue) {
      response.cookies.set(
        FOUNDATION_AUTH_COOKIE_NAME,
        res.cookieValue,
        getFoundationAuthCookieOptions(),
      );
    }
    return response;
  }

  const check = await verifyFoundationPassword(
    parsed.data.password,
    undefined,
    cookieHeader,
  );
  const status = await getFoundationSecurityStatus(undefined, cookieHeader);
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
