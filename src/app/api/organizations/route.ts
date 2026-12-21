import { NextResponse } from "next/server";
import { z } from "zod";
import { dbRepository } from "@/lib/storage/repository";
import { isStellarSecretKey, stripOrganizationPii } from "@/lib/privacy";
import { buildDefaultModules } from "@/lib/seed";
import { ProposedMilestoneSchema } from "@/lib/renovaAgent";
import { STELLAR_PUBLIC_KEY_REGEX } from "@/lib/trustlessWork";
import type { Organization } from "@/lib/types";

const StellarReceivingAddressSchema = z
  .string()
  .trim()
  .refine((val) => !isStellarSecretKey(val), {
    message:
      "¡Seguridad crítica! Pegaste una llave secreta (S...). Nunca compartas tu llave privada; usa solo tu dirección pública Stellar (G...).",
  })
  .refine((val) => val === "" || STELLAR_PUBLIC_KEY_REGEX.test(val), {
    message:
      "La cuenta receptora debe ser una dirección pública Stellar válida (56 caracteres iniciando por G).",
  });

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
  stellarPublicKey: StellarReceivingAddressSchema.optional(),
  proposedMilestones: z.array(ProposedMilestoneSchema).max(6).optional(),
});

const UpdateWalletSchema = z.object({
  organizationId: z.string().trim().min(2).max(80).optional(),
  orgCode: z.string().trim().min(2).max(60).optional(),
  stellarPublicKey: z
    .string()
    .trim()
    .refine((val) => !isStellarSecretKey(val), {
      message:
        "¡Seguridad crítica! Pegaste una llave secreta (S...). Ingresa únicamente tu dirección pública Stellar (G...).",
    })
    .refine((val) => STELLAR_PUBLIC_KEY_REGEX.test(val), {
      message:
        "Ingresa una dirección pública Stellar válida (56 caracteres iniciando por G).",
    }),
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
      stellarPublicKey: parsed.data.stellarPublicKey || "",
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

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = UpdateWalletSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Dirección pública Stellar inválida.",
      },
      { status: 400 },
    );
  }

  const updated = await dbRepository.update((db) => {
    const cleanCode = parsed.data.orgCode?.replace(/^#/, "").toUpperCase();
    const org =
      db.organizations.find(
        (o) =>
          (parsed.data.organizationId && o.id === parsed.data.organizationId) ||
          (cleanCode && o.code.replace(/^#/, "").toUpperCase() === cleanCode),
      ) ?? db.organizations[0];

    if (!org) return null;
    org.stellarPublicKey = parsed.data.stellarPublicKey;

    const linkedCampaign = db.campaigns.find((c) => c.organizationId === org.id);
    if (linkedCampaign) {
      linkedCampaign.receivingWalletAddress = parsed.data.stellarPublicKey;
    }
    return org;
  });

  if (!updated) {
    return NextResponse.json(
      { error: "Organización no encontrada." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    organization: stripOrganizationPii(updated),
  });
}
