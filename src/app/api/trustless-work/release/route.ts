import { NextResponse } from "next/server";
import { verifyFoundationPassword } from "@/lib/foundationAuth";
import {
  buildReleaseMilestonePayload,
  ReleaseMilestoneInputSchema,
  TrustlessWorkApiError,
  trustlessWorkFetch,
} from "@/lib/trustlessWork";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | (Record<string, unknown> & { foundationPassword?: string })
    | null;

  const authCheck = await verifyFoundationPassword(
    body?.foundationPassword,
    undefined,
    request.headers.get("cookie"),
  );
  if (!authCheck.ok) {
    const status =
      authCheck.reason === "locked"
        ? 423
        : authCheck.reason === "not_configured"
          ? 412
          : 401;
    return NextResponse.json(
      { error: authCheck.message, authReason: authCheck.reason },
      { status },
    );
  }

  const parsed = ReleaseMilestoneInputSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Revisa el Contract ID, índice de hito y firmante de liberación.",
      },
      { status: 400 },
    );
  }

  try {
    const payload = buildReleaseMilestonePayload(parsed.data);
    const data = await trustlessWorkFetch<{ unsignedTransaction: string }>(
      "/escrow/multi-release/release-milestone-funds",
      {
        method: "POST",
        body: payload,
      },
    );

    return NextResponse.json({
      unsignedTransaction: data.unsignedTransaction,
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
            : "Error inesperado al construir la liberación de fondos.",
      },
      { status: 400 },
    );
  }
}
