import { z } from "zod";
import { assertNoPiiPayload } from "./privacy.ts";

/**
 * Trustless Work V1 (production protocol) client & builders for Stellar Testnet.
 *
 * Enforced V1 rules (see .agents/skills/trustless-work-dev/SKILL.md & constitution.md):
 * - Auth header is ALWAYS `x-api-key` (never `Authorization: Bearer`) on every request.
 * - `amount` is ALWAYS a positive `number` (human-readable USDC, never a string or stroops).
 * - `milestoneIndex` is ALWAYS a `string` (e.g. `"0"`, `"1"`).
 * - Never include `status` or `approvedFlag` on milestones during deploy.
 * - `trustline.address` is ALWAYS the Stellar issuer public key (`G...`), never a Soroban contract (`C...`).
 * - Write operations return an unsigned XDR that MUST be signed non-custodially by the user's wallet
 *   (Varial / Freighter) and submitted via `/helper/send-transaction`.
 * - Every outgoing payload passes `assertNoPiiPayload` so zero personal data reaches Stellar.
 */

export const TRUSTLESS_WORK_TESTNET_BASE_URL =
  "https://dev.api.trustlesswork.com";

export const STELLAR_TESTNET_PASSPHRASE =
  "Test SDF Network ; September 2015";

export const STELLAR_TESTNET_HORIZON_URL =
  "https://horizon-testnet.stellar.org";

export const USDC_TESTNET_TRUSTLINE = {
  address: "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
  symbol: "USDC",
  decimals: 7,
} as const;

export const STELLAR_PUBLIC_KEY_REGEX = /^G[A-Z2-7]{55}$/;
export const SOROBAN_CONTRACT_ID_REGEX = /^C[A-Z2-7]{55}$/;

export function stellarExpertContractUrl(contractId: string): string {
  return `https://stellar.expert/explorer/testnet/contract/${encodeURIComponent(
    contractId,
  )}`;
}

export function stellarExpertTxUrl(txHash: string): string {
  return `https://stellar.expert/explorer/testnet/tx/${encodeURIComponent(
    txHash,
  )}`;
}

export function stellarExpertAccountUrl(address: string): string {
  return `https://stellar.expert/explorer/testnet/account/${encodeURIComponent(
    address,
  )}`;
}

export function shortenStellarKey(key: string, head = 6, tail = 5): string {
  if (!key || key.length <= head + tail + 3) return key;
  return `${key.slice(0, head)}...${key.slice(-tail)}`;
}

export const StellarPublicKeySchema = z
  .string()
  .trim()
  .regex(
    STELLAR_PUBLIC_KEY_REGEX,
    "Ingresa una llave pública Stellar válida (56 caracteres iniciando por G).",
  );

export const SorobanContractIdSchema = z
  .string()
  .trim()
  .regex(
    SOROBAN_CONTRACT_ID_REGEX,
    "Ingresa un Contract ID válido de Soroban (56 caracteres iniciando por C).",
  );

export const DeployMilestoneInputSchema = z.object({
  description: z.string().trim().min(3).max(240),
  amount: z.number().positive("El monto del hito debe ser mayor a 0 USDC."),
  receiver: StellarPublicKeySchema,
});

export const DeployMultiReleaseInputSchema = z.object({
  signer: StellarPublicKeySchema,
  engagementId: z.string().trim().min(2).max(80),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(800),
  roles: z.object({
    approver: StellarPublicKeySchema,
    serviceProvider: StellarPublicKeySchema,
    platformAddress: StellarPublicKeySchema,
    releaseSigner: StellarPublicKeySchema,
    disputeResolver: StellarPublicKeySchema,
  }),
  platformFee: z.number().min(0).max(99).default(0),
  milestones: z
    .array(DeployMilestoneInputSchema)
    .min(1, "El escrow debe tener al menos 1 hito.")
    .max(50),
});

export type DeployMultiReleaseInput = z.infer<
  typeof DeployMultiReleaseInputSchema
>;

export interface MultiReleaseDeployPayload {
  signer: string;
  engagementId: string;
  title: string;
  description: string;
  roles: {
    approver: string;
    serviceProvider: string;
    platformAddress: string;
    releaseSigner: string;
    disputeResolver: string;
  };
  platformFee: number;
  milestones: Array<{
    description: string;
    amount: number;
    receiver: string;
  }>;
  trustline: {
    address: string;
    symbol: string;
  };
}

export const FundEscrowInputSchema = z.object({
  contractId: SorobanContractIdSchema,
  signer: StellarPublicKeySchema,
  amount: z.number().positive("El monto a fondear debe ser mayor a 0 USDC."),
});

export const ChangeMilestoneStatusInputSchema = z.object({
  contractId: SorobanContractIdSchema,
  milestoneIndex: z.union([z.string(), z.number()]).transform((v) => String(v)),
  newStatus: z.string().trim().min(2).max(120),
  newEvidence: z.string().trim().min(4).max(400),
  serviceProvider: StellarPublicKeySchema,
});

export const ApproveMilestoneInputSchema = z.object({
  contractId: SorobanContractIdSchema,
  milestoneIndex: z.union([z.string(), z.number()]).transform((v) => String(v)),
  approver: StellarPublicKeySchema,
});

export const ReleaseMilestoneInputSchema = z.object({
  contractId: SorobanContractIdSchema,
  milestoneIndex: z.union([z.string(), z.number()]).transform((v) => String(v)),
  releaseSigner: StellarPublicKeySchema,
});

export const SetTrustlineInputSchema = z.object({
  address: StellarPublicKeySchema,
});

export function buildMultiReleaseDeployPayload(
  input: DeployMultiReleaseInput,
): MultiReleaseDeployPayload {
  const parsed = DeployMultiReleaseInputSchema.parse(input);

  const payload: MultiReleaseDeployPayload = {
    signer: parsed.signer,
    engagementId: parsed.engagementId,
    title: parsed.title,
    description: parsed.description,
    roles: {
      approver: parsed.roles.approver,
      serviceProvider: parsed.roles.serviceProvider,
      platformAddress: parsed.roles.platformAddress,
      releaseSigner: parsed.roles.releaseSigner,
      disputeResolver: parsed.roles.disputeResolver,
    },
    platformFee: Number(parsed.platformFee),
    // V1 rule: only description, amount (number), and receiver — never status or approvedFlag
    milestones: parsed.milestones.map((m) => ({
      description: m.description,
      amount: Number(m.amount),
      receiver: m.receiver,
    })),
    trustline: {
      address: USDC_TESTNET_TRUSTLINE.address,
      symbol: USDC_TESTNET_TRUSTLINE.symbol,
    },
  };

  assertNoPiiPayload(payload);
  return payload;
}

export function buildFundEscrowPayload(input: {
  contractId: string;
  signer: string;
  amount: number;
}) {
  const parsed = FundEscrowInputSchema.parse(input);
  const payload = {
    contractId: parsed.contractId,
    signer: parsed.signer,
    amount: Number(parsed.amount),
  };
  assertNoPiiPayload(payload);
  return payload;
}

export function buildChangeMilestoneStatusPayload(input: {
  contractId: string;
  milestoneIndex: string | number;
  newStatus: string;
  newEvidence: string;
  serviceProvider: string;
}) {
  const parsed = ChangeMilestoneStatusInputSchema.parse(input);
  const payload = {
    contractId: parsed.contractId,
    milestoneIndex: String(parsed.milestoneIndex),
    newStatus: parsed.newStatus,
    newEvidence: parsed.newEvidence,
    serviceProvider: parsed.serviceProvider,
  };
  assertNoPiiPayload(payload);
  return payload;
}

export function buildApproveMilestonePayload(input: {
  contractId: string;
  milestoneIndex: string | number;
  approver: string;
}) {
  const parsed = ApproveMilestoneInputSchema.parse(input);
  const payload = {
    contractId: parsed.contractId,
    milestoneIndex: String(parsed.milestoneIndex),
    approver: parsed.approver,
  };
  assertNoPiiPayload(payload);
  return payload;
}

export function buildReleaseMilestonePayload(input: {
  contractId: string;
  milestoneIndex: string | number;
  releaseSigner: string;
}) {
  const parsed = ReleaseMilestoneInputSchema.parse(input);
  const payload = {
    contractId: parsed.contractId,
    milestoneIndex: String(parsed.milestoneIndex),
    releaseSigner: parsed.releaseSigner,
  };
  assertNoPiiPayload(payload);
  return payload;
}

export function buildSetTrustlinePayload(input: { address: string }) {
  const parsed = SetTrustlineInputSchema.parse(input);
  return {
    address: parsed.address,
    assetAddress: USDC_TESTNET_TRUSTLINE.address,
  };
}

export class TrustlessWorkApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "TrustlessWorkApiError";
    this.status = status;
    this.details = details;
  }
}

export function getTrustlessWorkConfig() {
  const baseUrl = (
    process.env.NEXT_PUBLIC_TRUSTLESS_WORK_API_URL ||
    TRUSTLESS_WORK_TESTNET_BASE_URL
  )
    .trim()
    .replace(/\/+$/, "");

  // Security: NEVER read NEXT_PUBLIC_TRUSTLESS_WORK_API_KEY; API keys must remain strictly server-only.
  const apiKey = (process.env.TRUSTLESS_WORK_API_KEY || "").trim();

  return { baseUrl, apiKey };
}

export async function trustlessWorkFetch<T = Record<string, unknown>>(
  path: string,
  options?: {
    method?: "GET" | "POST" | "PUT";
    body?: unknown;
    fetchImpl?: typeof fetch;
  },
): Promise<T> {
  const { baseUrl, apiKey } = getTrustlessWorkConfig();

  if (!apiKey) {
    throw new TrustlessWorkApiError(
      "Falta configurar TRUSTLESS_WORK_API_KEY en .env.local.",
      503,
    );
  }

  const fetchFn = options?.fetchImpl ?? fetch;
  const url = `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;

  const response = await fetchFn(url, {
    method: options?.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    ...(options?.body !== undefined
      ? { body: JSON.stringify(options.body) }
      : {}),
    cache: "no-store",
  });

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text };
    }
  }

  if (!response.ok) {
    const apiMsg =
      parsed &&
      typeof parsed === "object" &&
      "message" in parsed &&
      typeof (parsed as { message: unknown }).message === "string"
        ? (parsed as { message: string }).message
        : Array.isArray(
              parsed && typeof parsed === "object" && "message" in parsed
                ? (parsed as { message: unknown }).message
                : null,
            )
          ? ((parsed as { message: string[] }).message || []).join(" · ")
          : undefined;

    if (response.status === 401) {
      throw new TrustlessWorkApiError(
        "API Key de Trustless Work inválida o no autorizada (HTTP 401).",
        401,
        parsed,
      );
    }
    if (response.status === 429) {
      throw new TrustlessWorkApiError(
        "Se superó el límite de solicitudes de Trustless Work (50 req/min). Intenta de nuevo en unos segundos.",
        429,
        parsed,
      );
    }

    if (
      apiMsg &&
      apiMsg.toLowerCase().includes("does not have the required asset")
    ) {
      throw new TrustlessWorkApiError(
        "La cuenta receptora (rol 'receiver') no tiene habilitado el activo USDC en su wallet Stellar. Activa el activo USDC en esa cuenta antes de continuar.",
        response.status,
        parsed,
      );
    }

    throw new TrustlessWorkApiError(
      apiMsg || `Error de Trustless Work (HTTP ${response.status}).`,
      response.status,
      parsed,
    );
  }

  return parsed as T;
}

export interface HorizonAccountSummary {
  exists: boolean;
  address: string;
  xlmBalance: string;
  usdcBalance: string;
  hasUsdcTrustline: boolean;
}

export async function fetchHorizonTestnetAccount(
  address: string,
  fetchImpl: typeof fetch = fetch,
): Promise<HorizonAccountSummary> {
  const parsed = StellarPublicKeySchema.parse(address);
  const horizonUrl = (
    process.env.NEXT_PUBLIC_HORIZON_URL || STELLAR_TESTNET_HORIZON_URL
  )
    .trim()
    .replace(/\/+$/, "");

  const res = await fetchImpl(`${horizonUrl}/accounts/${parsed}`, {
    cache: "no-store",
  });

  if (res.status === 404) {
    return {
      exists: false,
      address: parsed,
      xlmBalance: "0",
      usdcBalance: "0",
      hasUsdcTrustline: false,
    };
  }

  if (!res.ok) {
    throw new TrustlessWorkApiError(
      `No se pudo consultar la cuenta en Horizon Testnet (HTTP ${res.status}).`,
      res.status,
    );
  }

  const data = (await res.json()) as {
    balances?: Array<{
      asset_type: string;
      asset_code?: string;
      asset_issuer?: string;
      balance: string;
    }>;
  };

  const balances = data.balances ?? [];
  const xlm = balances.find((b) => b.asset_type === "native");
  const usdc = balances.find(
    (b) =>
      b.asset_code === USDC_TESTNET_TRUSTLINE.symbol &&
      b.asset_issuer === USDC_TESTNET_TRUSTLINE.address,
  );

  return {
    exists: true,
    address: parsed,
    xlmBalance: xlm ? Number(xlm.balance).toFixed(2) : "0",
    usdcBalance: usdc ? Number(usdc.balance).toFixed(2) : "0",
    hasUsdcTrustline: Boolean(usdc),
  };
}
