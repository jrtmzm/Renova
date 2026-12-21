import { NextResponse } from "next/server";
import { dbRepository } from "@/lib/storage/repository";

export const dynamic = "force-dynamic";

function normalizeCode(code: string): string {
  return code.trim().replace(/^#/, "").toUpperCase();
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orgCode = searchParams.get("orgCode")?.trim() || "";
  const projectCode = searchParams.get("projectCode")?.trim() || "";
  const contractId = searchParams.get("contractId")?.trim() || "";
  const receiverAddress = searchParams.get("receiverAddress")?.trim() || "";

  const db = await dbRepository.read();

  const receipts = db.receipts.filter((r) => {
    if (contractId && r.contractId !== contractId) {
      return false;
    }
    if (
      receiverAddress &&
      r.receiverAddress !== receiverAddress &&
      r.signerAddress !== receiverAddress
    ) {
      return false;
    }
    if (orgCode && projectCode) {
      return (
        normalizeCode(r.recipientOrgCode) === normalizeCode(orgCode) ||
        normalizeCode(r.projectCode) === normalizeCode(projectCode)
      );
    }
    if (orgCode) {
      return normalizeCode(r.recipientOrgCode) === normalizeCode(orgCode);
    }
    if (projectCode) {
      return normalizeCode(r.projectCode) === normalizeCode(projectCode);
    }
    return true;
  });

  return NextResponse.json({
    receipts,
    total: receipts.length,
  });
}
