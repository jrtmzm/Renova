import { NextResponse } from "next/server";
import {
  buildChangeMilestoneStatusPayload,
  ChangeMilestoneStatusInputSchema,
  TrustlessWorkApiError,
  trustlessWorkFetch,
} from "@/lib/trustlessWork";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = ChangeMilestoneStatusInputSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Revisa los campos de evidencia y hito (sin datos personales).",
      },
      { status: 400 },
    );
  }

  try {
    const payload = buildChangeMilestoneStatusPayload(parsed.data);
    const data = await trustlessWorkFetch<{ unsignedTransaction: string }>(
      "/escrow/multi-release/change-milestone-status",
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
            : "Error inesperado al actualizar el estado del hito.",
      },
      { status: 400 },
    );
  }
}
