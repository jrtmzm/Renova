import { NextResponse } from "next/server";
import { dbRepository } from "@/lib/storage/repository";

export async function GET() {
  const db = await dbRepository.read();
  return NextResponse.json({
    campaigns: db.campaigns,
    ledger: db.ledger,
  });
}
