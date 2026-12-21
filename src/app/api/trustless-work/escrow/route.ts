import { NextResponse } from "next/server";
import {
  fetchHorizonTestnetAccount,
  getTrustlessWorkConfig,
  SOROBAN_CONTRACT_ID_REGEX,
  SorobanContractIdSchema,
  StellarPublicKeySchema,
  TrustlessWorkApiError,
  trustlessWorkFetch,
  USDC_TESTNET_TRUSTLINE,
} from "@/lib/trustlessWork";
import { dbRepository } from "@/lib/storage/repository";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const contractId = searchParams.get("contractId")?.trim() || "";
  const signer = searchParams.get("signer")?.trim() || "";
  const account = searchParams.get("account")?.trim() || "";

  const { apiKey, baseUrl } = getTrustlessWorkConfig();

  try {
    // 1. Consulta de saldo y trustline USDC en Horizon Testnet
    if (account) {
      const parsed = StellarPublicKeySchema.safeParse(account);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Cuenta Stellar inválida." },
          { status: 400 },
        );
      }
      const summary = await fetchHorizonTestnetAccount(parsed.data);
      return NextResponse.json({
        account: summary,
        usdcIssuer: USDC_TESTNET_TRUSTLINE.address,
      });
    }

    // 2. Consulta on-chain por Contract ID (siempre con validateOnChain=true)
    if (contractId) {
      const parsed = SorobanContractIdSchema.safeParse(contractId);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Contract ID inválido." },
          { status: 400 },
        );
      }
      const data = await trustlessWorkFetch<unknown>(
        `/helper/get-escrow-by-contract-ids?contractIds[]=${encodeURIComponent(
          parsed.data,
        )}&validateOnChain=true`,
      );
      return NextResponse.json({ escrows: data });
    }

    // 3. Consulta on-chain por firmante conectado
    if (signer) {
      const parsed = StellarPublicKeySchema.safeParse(signer);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Firmante inválido." },
          { status: 400 },
        );
      }
      const data = await trustlessWorkFetch<unknown>(
        `/helper/get-escrows-by-signer?signer=${encodeURIComponent(
          parsed.data,
        )}&validateOnChain=true`,
      );
      return NextResponse.json({ escrows: data });
    }

    // 4. Estado general de la configuración + contrato activo válido (56 chars iniciando por C)
    const db = await dbRepository.read();
    const activeCampaign = db.campaigns[0];
    const linkedOrg = activeCampaign
      ? db.organizations.find((o) => o.id === activeCampaign.organizationId)
      : db.organizations[0];
    const latestOrgWithWallet = [...db.organizations]
      .reverse()
      .find((o) => Boolean(o.stellarPublicKey));

    const validReceiptContracts = Array.from(
      new Set(
        db.receipts
          .map((r) => r.contractId?.trim() || "")
          .filter((id) => SOROBAN_CONTRACT_ID_REGEX.test(id)),
      ),
    );

    const campaignContractValid =
      activeCampaign?.escrowContractId &&
      SOROBAN_CONTRACT_ID_REGEX.test(activeCampaign.escrowContractId)
        ? activeCampaign.escrowContractId
        : null;

    const activeContractId =
      campaignContractValid || validReceiptContracts[0] || null;

    return NextResponse.json({
      configured: Boolean(apiKey),
      network: "TESTNET",
      baseUrl,
      usdcTrustline: USDC_TESTNET_TRUSTLINE,
      activeContractId,
      availableContracts: validReceiptContracts.slice(0, 8),
      activeReceivingWallet:
        activeCampaign?.receivingWalletAddress ||
        linkedOrg?.stellarPublicKey ||
        latestOrgWithWallet?.stellarPublicKey ||
        null,
      receiptsCount: db.receipts.length,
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
            : "Error al consultar el estado del escrow en Stellar Testnet.",
      },
      { status: 500 },
    );
  }
}
