import { NextResponse } from "next/server";
import {
  Account,
  Asset,
  BASE_FEE,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import {
  SetTrustlineInputSchema,
  STELLAR_TESTNET_HORIZON_URL,
  STELLAR_TESTNET_PASSPHRASE,
  USDC_TESTNET_TRUSTLINE,
} from "@/lib/trustlessWork";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = SetTrustlineInputSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Ingresa una dirección pública Stellar válida para habilitar USDC.",
      },
      { status: 400 },
    );
  }

  const address = parsed.data.address;
  const horizonUrl = (
    process.env.NEXT_PUBLIC_HORIZON_URL || STELLAR_TESTNET_HORIZON_URL
  )
    .trim()
    .replace(/\/+$/, "");

  try {
    // Consultar la cuenta directamente en Horizon (sin depender de /helper/set-trustline)
    const accountRes = await fetch(`${horizonUrl}/accounts/${address}`, {
      cache: "no-store",
    });

    if (accountRes.status === 404) {
      return NextResponse.json(
        {
          error:
            "Tu cuenta Stellar aún no está activada en la red. Haz clic primero en «Activar cuenta Stellar» antes de habilitar el activo USDC.",
        },
        { status: 400 },
      );
    }

    if (!accountRes.ok) {
      return NextResponse.json(
        {
          error: `No se pudo consultar tu cuenta en Stellar Horizon (HTTP ${accountRes.status}).`,
        },
        { status: 502 },
      );
    }

    const accountJson = (await accountRes.json()) as {
      sequence?: string;
      balances?: Array<{
        asset_type: string;
        asset_code?: string;
        asset_issuer?: string;
      }>;
    };

    if (!accountJson.sequence) {
      return NextResponse.json(
        {
          error: "No se obtuvo el número de secuencia de la cuenta Stellar.",
        },
        { status: 502 },
      );
    }

    const alreadyHasUsdc = (accountJson.balances ?? []).some(
      (b) =>
        b.asset_code === USDC_TESTNET_TRUSTLINE.symbol &&
        b.asset_issuer === USDC_TESTNET_TRUSTLINE.address,
    );

    if (alreadyHasUsdc) {
      return NextResponse.json({
        alreadyEnabled: true,
        message: "El activo USDC ya se encuentra habilitado en esta cuenta.",
      });
    }

    const sourceAccount = new Account(address, accountJson.sequence);
    const usdcAsset = new Asset(
      USDC_TESTNET_TRUSTLINE.symbol,
      USDC_TESTNET_TRUSTLINE.address,
    );

    const tx = new TransactionBuilder(sourceAccount, {
      fee: String(Math.max(Number(BASE_FEE), 1000)),
      networkPassphrase: STELLAR_TESTNET_PASSPHRASE,
    })
      .addOperation(Operation.changeTrust({ asset: usdcAsset }))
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
            : "No se pudo construir la transacción para habilitar USDC.",
      },
      { status: 500 },
    );
  }
}
