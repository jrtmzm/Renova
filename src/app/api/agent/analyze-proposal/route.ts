import { NextResponse } from "next/server";
import {
  AGENT_UNAVAILABLE_MESSAGE,
  AgentConfigError,
  AgentUpstreamError,
  AnalyzeProposalRequestSchema,
  analyzeProjectProposal,
} from "@/lib/renovaAgent";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = AnalyzeProposalRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Revisa la descripción del proyecto antes de enviarla.",
      },
      { status: 400 },
    );
  }

  try {
    const { result, model } = await analyzeProjectProposal(parsed.data);
    return NextResponse.json({
      model,
      analysis: result,
    });
  } catch (err) {
    if (err instanceof AgentConfigError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
        },
        { status: 503 },
      );
    }

    if (err instanceof AgentUpstreamError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
        },
        { status: err.status >= 400 && err.status < 600 ? err.status : 503 },
      );
    }

    return NextResponse.json(
      {
        error: AGENT_UNAVAILABLE_MESSAGE,
        code: "AGENT_UNAVAILABLE",
      },
      { status: 503 },
    );
  }
}
