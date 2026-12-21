import type { Organization, PublicOrganization } from "./types.ts";

/**
 * Edge-compatible privacy guard, hashing, and currency utilities.
 * Uses standard Web Crypto (`globalThis.crypto.subtle`) so it runs identically
 * on Node.js, browsers, and Cloudflare Workers ($0/month tier).
 */

const DEFAULT_COP_PER_USD = Number(process.env.NEXT_PUBLIC_COP_PER_USD || 4000);

const FORBIDDEN_PII_EXACT_KEYS = new Set([
  "rut",
  "nit",
  "kycreference",
  "legalstatusnote",
  "addressline",
]);

const FORBIDDEN_PII_SUBSTRINGS = [
  "email",
  "correo",
  "phone",
  "telefono",
  "celular",
  "cedula",
  "dni",
  "passport",
  "pasaporte",
  "childname",
  "beneficiaryname",
  "donorname",
  "donoralias",
  "fullname",
  "direccion",
];

const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const COLOMBIAN_ID_REGEX = /\b(CC|TI|CE|NIT|RUT|RC)\s*[:#-]?\s*\d{5,12}\b/i;
const PHONE_REGEX = /(?:\+57[\s-]?)?\b3\d{2}[\s-]?\d{3}[\s-]?\d{4}\b/;
const STELLAR_ADDRESS_REGEX = /^[GC][A-Z2-7]{55}$/;
const STELLAR_SECRET_KEY_REGEX = /\bS[A-Z2-7]{55}\b/;
const HEX_64_REGEX = /^(?:sha256:)?[a-f0-9]{64}$/i;

export function isStellarSecretKey(value: string): boolean {
  return STELLAR_SECRET_KEY_REGEX.test(value.trim());
}

function isForbiddenPiiKey(key: string): boolean {
  const normalized = key.replace(/[\s_-]/g, "").toLowerCase();
  if (FORBIDDEN_PII_EXACT_KEYS.has(normalized)) return true;
  return FORBIDDEN_PII_SUBSTRINGS.some((sub) => normalized.includes(sub));
}

export async function sha256Hex(input: string | Uint8Array): Promise<string> {
  const bytes =
    typeof input === "string" ? new TextEncoder().encode(input) : input;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", copy.buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function inspectValue(value: unknown, path: string): void {
  if (value === null || value === undefined) return;

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (STELLAR_SECRET_KEY_REGEX.test(trimmed)) {
      throw new Error(
        `Bloqueo crítico de seguridad: se detectó una llave secreta Stellar (S...) en "${path}". Nunca envíes ni guardes llaves privadas.`,
      );
    }
    if (STELLAR_ADDRESS_REGEX.test(trimmed) || HEX_64_REGEX.test(trimmed)) {
      return;
    }
    if (EMAIL_REGEX.test(trimmed)) {
      throw new Error(
        `Bloqueo de privacidad (cero PII on-chain): se detectó un correo en "${path}".`,
      );
    }
    if (COLOMBIAN_ID_REGEX.test(trimmed)) {
      throw new Error(
        `Bloqueo de privacidad (cero PII on-chain): se detectó un documento de identidad en "${path}".`,
      );
    }
    if (PHONE_REGEX.test(trimmed)) {
      throw new Error(
        `Bloqueo de privacidad (cero PII on-chain): se detectó un teléfono en "${path}".`,
      );
    }
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => inspectValue(item, `${path}[${index}]`));
    return;
  }

  if (typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (isForbiddenPiiKey(k)) {
        throw new Error(
          `Bloqueo de privacidad (cero PII on-chain): el campo "${path}.${k}" contiene datos personales.`,
        );
      }
      inspectValue(v, `${path}.${k}`);
    }
  }
}

export function assertNoPiiPayload(payload: unknown): void {
  inspectValue(payload, "payload");
}

export function stripOrganizationPii(org: Organization): PublicOrganization {
  const { contactEmail: _omitted, ...publicOrg } = org;
  void _omitted;
  return publicOrg;
}

export function getCopPerUsdRate(): number {
  return Number.isFinite(DEFAULT_COP_PER_USD) && DEFAULT_COP_PER_USD > 0
    ? DEFAULT_COP_PER_USD
    : 4000;
}

export function copToUsdc(amountCop: number, rate = getCopPerUsdRate()): number {
  if (!Number.isFinite(amountCop) || amountCop < 0) return 0;
  return Math.round((amountCop / rate) * 100) / 100;
}

export function usdcToCop(
  amountUsdc: number,
  rate = getCopPerUsdRate(),
): number {
  if (!Number.isFinite(amountUsdc) || amountUsdc < 0) return 0;
  return Math.round(amountUsdc * rate);
}

export function formatCop(amount: number): string {
  const formatted = new Intl.NumberFormat("es-CO", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `$${formatted}`;
}

export function formatUsdc(amount: number): string {
  return `${Number(amount).toFixed(2)} USDC`;
}

export function validateCampaignMilestones(
  goalCop: number,
  milestones: Array<{ amountCop: number }>,
): { valid: boolean; sum: number; diff: number } {
  const sum = milestones.reduce(
    (acc, m) => acc + Math.round(m.amountCop || 0),
    0,
  );
  const target = Math.round(goalCop || 0);
  const diff = target - sum;
  const allPositive =
    milestones.length > 0 && milestones.every((m) => m.amountCop > 0);
  return {
    valid: target > 0 && allPositive && diff === 0,
    sum,
    diff,
  };
}
