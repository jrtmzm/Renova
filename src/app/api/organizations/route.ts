import { NextResponse } from "next/server";
import { z } from "zod";
import { dbRepository } from "@/lib/storage/repository";
import { stripOrganizationPii } from "@/lib/privacy";
import { buildDefaultModules } from "@/lib/seed";
import { ProposedMilestoneSchema } from "@/lib/renovaAgent";
import type { Organization } from "@/lib/types";

const CreateOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "El nombre de la organización debe tener al menos 3 caracteres.")
    .max(120),
  contactEmail: z
    .string()
    .trim()
    .email("Ingresa un correo electrónico de contacto válido."),
  actionLine: z.string().trim().min(3).max(120),
  estimatedGoalCop: z.union([z.number(), z.string()]),
  initiativeSummary: z
    .string()
    .trim()
    .min(10, "Describe la iniciativa e hitos propuestos (mínimo 10 caracteres).")
    .max(2500),
  municipality: z.string().trim().max(80).optional(),
  proposedMilestones: z.array(ProposedMilestoneSchema).max(6).optional(),
});

function parseCopAmount(raw: number | string): number {
  if (typeof raw === "number") return Math.round(raw);
  const digits = raw.replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

function nextOrgCode(existingCount: number): string {
  const sequence = 14 + existingCount;
  return `RNV-2026-${String(sequence).padStart(3, "0")}`;
}

export async function GET() {
  const db = await dbRepository.read();
  return NextResponse.json({
    organizations: db.organizations.map(stripOrganizationPii),
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = CreateOrganizationSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message || "Revisa los campos del formulario.",
      },
      { status: 400 },
    );
  }

  const estimatedGoalCop = parseCopAmount(parsed.data.estimatedGoalCop);
  if (!Number.isFinite(estimatedGoalCop) || estimatedGoalCop < 50000) {
    return NextResponse.json(
      {
        error: "Ingresa una meta estimada válida en COP (mínimo $50.000).",
      },
      { status: 400 },
    );
  }

  const created = await dbRepository.update((db) => {
    const code = nextOrgCode(db.organizations.length);
    const org: Organization = {
      id: `org-${Date.now().toString(36)}`,
      code,
      name: parsed.data.name,
      // Stored strictly off-chain; never returned by GET or sent to Stellar.
      contactEmail: parsed.data.contactEmail,
      actionLine: parsed.data.actionLine,
      estimatedGoalCop,
      initiativeSummary: parsed.data.initiativeSummary,
      municipality: parsed.data.municipality || "Atlántico",
      stellarPublicKey: "",
      modules: buildDefaultModules([]),
      renovaSeal: {
        status: "PENDING",
        code: `#${code}`,
      },
      ...(parsed.data.proposedMilestones &&
      parsed.data.proposedMilestones.length > 0
        ? { proposedMilestones: parsed.data.proposedMilestones }
        : {}),
      createdAt: new Date().toISOString(),
    };
    db.organizations.push(org);
    return org;
  });

  return NextResponse.json(
    { organization: stripOrganizationPii(created) },
    { status: 201 },
  );
}
