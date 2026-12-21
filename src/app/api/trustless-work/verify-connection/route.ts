import { NextResponse } from "next/server";
import { z } from "zod";
import {
  Account,
  BASE_FEE,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { verifyFoundationPassword } from "@/lib/foundationAuth";
import {
  STELLAR_TESTNET_HORIZON_URL,
  STELLAR_TESTNET_PASSPHRASE,
  StellarPublicKeySchema,
} from "@/lib/trustlessWork";

export const dynamic = "force-dynamic";

const VerifyConnectionSchema = z.object({
  address: StellarPublicKeySchema,
  requireFoundationAuth: z.boolean().optional(),
  foundationPassword: z.string().optional(),
  projectCode: z.string().trim().max(40).optional(),
});

/**
 * Builds a real 0-USDC / 0-XLM-transfer Stellar `ManageData` transaction
 * so teams can verify Varial Wallet signing, Horizon broadcast, receipt
 * generation, Transparency ledger sync, and notifications without spending USDC.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = VerifyConnectionSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Ingresa una dirección pública Stellar válida.",
      },
      { status: 400 },
    );
  }

  if (parsed.data.requireFoundationAuth) {
    const authCheck = await verifyFoundationPassword(
      parsed.data.foundationPassword,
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
  }

  const address = parsed.data.address;
  const horizonUrl = (
    process.env.NEXT_PUBLIC_HORIZON_URL || STELLAR_TESTNET_HORIZON_URL
  )
    .trim()
    .replace(/\/+$/, "");

  try {
    const accountRes = await fetch(`${horizonUrl}/accounts/${address}`, {
      cache: "no-store",
    });

    if (accountRes.status === 404) {
      return NextResponse.json(
        {
          error:
            "Tu cuenta Stellar aún no está activada. Haz clic en «Activar cuenta Stellar» (asigna XLM para comisiones de red) y vuelve a intentarlo.",
        },
        { status: 400 },
      );
    }

    if (!accountRes.ok) {
      return NextResponse.json(
        {
          error: `No se pudo consultar la cuenta en Stellar Horizon (HTTP ${accountRes.status}).`,
        },
        { status: 502 },
      );
    }

    const accountJson = (await accountRes.json()) as { sequence?: string };
    if (!accountJson.sequence) {
      return NextResponse.json(
        { error: "No se obtuvo la secuencia de la cuenta Stellar." },
        { status: 502 },
      );
    }

    const sourceAccount = new Account(address, accountJson.sequence);
    const stamp = `${parsed.data.projectCode || "RENOVA"}:${Date.now().toString(36)}`.slice(
      0,
      60,
    );

    const tx = new TransactionBuilder(sourceAccount, {
      fee: String(Math.max(Number(BASE_FEE), 1000)),
      networkPassphrase: STELLAR_TESTNET_PASSPHRASE,
    })
      .addOperation(
        Operation.manageData({
          name: "renova_check",
          value: stamp,
        }),
      )
      .setTimeout(300)
      .build();

    return NextResponse.json({
      unsignedTransaction: tx.toXDR(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "No se pudo construir la transacción de verificación ($0).",
      },
      { status: 500 },
    );
  }
}
