import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

/**
 * Server-side operational password protection for Fundación Reciclando Sonrisas.
 *
 * Security design:
 * - Stored exclusively in `data/security.json` (gitignored, never returned by any API).
 * - Uses Node.js `crypto.scryptSync` with a 16-byte random salt and `timingSafeEqual`
 *   so plaintext passwords never exist on disk and timing side-channels are prevented.
 * - Includes brute-force lockout (5 consecutive failed attempts -> 5-minute cooldown).
 */

const DEFAULT_SECURITY_PATH = path.join(
  process.env.RENOVA_DATA_DIR ||
    (process.env.VERCEL
      ? path.join("/tmp", "renova-data")
      : path.join(process.cwd(), "data")),
  "security.json",
);
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 5 * 60 * 1000;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

interface SecurityRecord {
  passwordHash: string;
  salt: string;
  createdAt: string;
  updatedAt: string;
  failedAttempts: number;
  lockedUntil: string | null;
}

export interface FoundationSecurityStatus {
  configured: boolean;
  updatedAt: string | null;
  locked: boolean;
  lockedUntil: string | null;
  remainingAttempts: number;
}

export interface VerifyPasswordResult {
  ok: boolean;
  reason?: "not_configured" | "locked" | "invalid" | "empty";
  message: string;
  lockedUntil?: string | null;
  remainingAttempts?: number;
}

function deriveKey(password: string, saltHex: string): Buffer {
  return scryptSync(password, Buffer.from(saltHex, "hex"), 64, {
    N: 16384,
    r: 8,
    p: 1,
  });
}

export function validatePasswordStrength(password: string): string | null {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return `La contraseña operativa debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `La contraseña no puede superar ${MAX_PASSWORD_LENGTH} caracteres.`;
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return "La contraseña debe incluir al menos una letra y un número.";
  }
  if (/^S[A-Z2-7]{55}$/.test(password.trim())) {
    return "No uses tu llave secreta de Stellar como contraseña operativa.";
  }
  return null;
}

async function readRecord(
  filePath = DEFAULT_SECURITY_PATH,
): Promise<SecurityRecord | null> {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<SecurityRecord>;
    if (!parsed.passwordHash || !parsed.salt) return null;
    return {
      passwordHash: parsed.passwordHash,
      salt: parsed.salt,
      createdAt: parsed.createdAt || new Date().toISOString(),
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      failedAttempts: Number(parsed.failedAttempts || 0),
      lockedUntil: parsed.lockedUntil ?? null,
    };
  } catch {
    return null;
  }
}

async function writeRecord(
  record: SecurityRecord,
  filePath = DEFAULT_SECURITY_PATH,
): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(record, null, 2), "utf8");
  await fs.rename(tmpPath, filePath);
}

function isLocked(record: SecurityRecord): boolean {
  if (!record.lockedUntil) return false;
  return new Date(record.lockedUntil).getTime() > Date.now();
}

export async function getFoundationSecurityStatus(
  filePath = DEFAULT_SECURITY_PATH,
): Promise<FoundationSecurityStatus> {
  const record = await readRecord(filePath);
  if (!record) {
    const hasEnvPassword =
      filePath === DEFAULT_SECURITY_PATH &&
      Boolean(process.env.FOUNDATION_OPERATIONAL_PASSWORD?.trim());
    return {
      configured: hasEnvPassword,
      updatedAt: null,
      locked: false,
      lockedUntil: null,
      remainingAttempts: MAX_FAILED_ATTEMPTS,
    };
  }
  const locked = isLocked(record);
  const failed = locked ? MAX_FAILED_ATTEMPTS : record.failedAttempts;
  return {
    configured: true,
    updatedAt: record.updatedAt,
    locked,
    lockedUntil: locked ? record.lockedUntil : null,
    remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - failed),
  };
}

export async function configureFoundationPassword(
  newPassword: string,
  currentPassword?: string,
  filePath = DEFAULT_SECURITY_PATH,
): Promise<{ ok: boolean; message: string; status: FoundationSecurityStatus }> {
  const strengthError = validatePasswordStrength(newPassword);
  if (strengthError) {
    return {
      ok: false,
      message: strengthError,
      status: await getFoundationSecurityStatus(filePath),
    };
  }

  const existing = await readRecord(filePath);
  if (existing) {
    if (!currentPassword) {
      return {
        ok: false,
        message:
          "Ya existe una contraseña operativa configurada. Ingresa la contraseña actual para cambiarla.",
        status: await getFoundationSecurityStatus(filePath),
      };
    }
    const check = await verifyFoundationPassword(currentPassword, filePath);
    if (!check.ok) {
      return {
        ok: false,
        message: check.message,
        status: await getFoundationSecurityStatus(filePath),
      };
    }
  }

  const salt = randomBytes(16).toString("hex");
  const derived = deriveKey(newPassword, salt).toString("hex");
  const now = new Date().toISOString();

  await writeRecord(
    {
      passwordHash: derived,
      salt,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      failedAttempts: 0,
      lockedUntil: null,
    },
    filePath,
  );

  return {
    ok: true,
    message: existing
      ? "Contraseña operativa de consignaciones actualizada correctamente."
      : "Contraseña operativa de consignaciones creada y cifrada en el servidor.",
    status: await getFoundationSecurityStatus(filePath),
  };
}

export async function verifyFoundationPassword(
  candidatePassword: string | undefined,
  filePath = DEFAULT_SECURITY_PATH,
): Promise<VerifyPasswordResult> {
  const record = await readRecord(filePath);
  if (!record) {
    const envPassword =
      filePath === DEFAULT_SECURITY_PATH
        ? process.env.FOUNDATION_OPERATIONAL_PASSWORD?.trim()
        : undefined;
    if (envPassword) {
      if (!candidatePassword || !candidatePassword.trim()) {
        return {
          ok: false,
          reason: "empty",
          message:
            "Ingresa la contraseña operativa de Fundación para autorizar esta transacción.",
          remainingAttempts: MAX_FAILED_ATTEMPTS,
        };
      }
      const envSalt = "renova-env-static-salt-v1";
      const expectedEnv = scryptSync(envPassword, envSalt, 64);
      const actualEnv = scryptSync(candidatePassword, envSalt, 64);
      const matchesEnv =
        expectedEnv.length === actualEnv.length &&
        timingSafeEqual(expectedEnv, actualEnv);
      return matchesEnv
        ? {
            ok: true,
            message: "Autorización de Fundación verificada.",
            remainingAttempts: MAX_FAILED_ATTEMPTS,
          }
        : {
            ok: false,
            reason: "invalid",
            message: "Contraseña operativa incorrecta.",
            remainingAttempts: MAX_FAILED_ATTEMPTS,
          };
    }

    return {
      ok: false,
      reason: "not_configured",
      message:
        "Antes de autorizar consignaciones o desembolsos debes crear la contraseña operativa de Fundación Reciclando Sonrisas.",
      remainingAttempts: MAX_FAILED_ATTEMPTS,
    };
  }

  if (isLocked(record)) {
    return {
      ok: false,
      reason: "locked",
      message:
        "Demasiados intentos fallidos. Espera unos minutos antes de volver a intentar.",
      lockedUntil: record.lockedUntil,
      remainingAttempts: 0,
    };
  }

  if (!candidatePassword || !candidatePassword.trim()) {
    return {
      ok: false,
      reason: "empty",
      message:
        "Ingresa la contraseña operativa de Fundación para autorizar esta transacción.",
      remainingAttempts: Math.max(
        0,
        MAX_FAILED_ATTEMPTS - record.failedAttempts,
      ),
    };
  }

  const expectedBuf = Buffer.from(record.passwordHash, "hex");
  const actualBuf = deriveKey(candidatePassword, record.salt);

  const matches =
    expectedBuf.length === actualBuf.length &&
    timingSafeEqual(expectedBuf, actualBuf);

  if (!matches) {
    const nextFailed = record.failedAttempts + 1;
    const lockedUntil =
      nextFailed >= MAX_FAILED_ATTEMPTS
        ? new Date(Date.now() + LOCKOUT_DURATION_MS).toISOString()
        : null;
    await writeRecord(
      {
        ...record,
        failedAttempts: nextFailed >= MAX_FAILED_ATTEMPTS ? 0 : nextFailed,
        lockedUntil,
      },
      filePath,
    );

    const remaining = Math.max(0, MAX_FAILED_ATTEMPTS - nextFailed);
    return {
      ok: false,
      reason: lockedUntil ? "locked" : "invalid",
      message: lockedUntil
        ? "Contraseña incorrecta. Se bloqueó temporalmente por 5 minutos por seguridad."
        : `Contraseña operativa incorrecta. Te quedan ${remaining} intento${remaining === 1 ? "" : "s"}.`,
      lockedUntil,
      remainingAttempts: remaining,
    };
  }

  if (record.failedAttempts > 0 || record.lockedUntil) {
    await writeRecord(
      {
        ...record,
        failedAttempts: 0,
        lockedUntil: null,
      },
      filePath,
    );
  }

  return {
    ok: true,
    message: "Autorización de Fundación verificada.",
    remainingAttempts: MAX_FAILED_ATTEMPTS,
  };
}
