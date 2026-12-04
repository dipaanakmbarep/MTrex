import { NextResponse } from "next/server";
import { isGasConfigured } from "@/lib/gas-client";

export async function GET() {
  return NextResponse.json({
    ok: true,
    gasConfigured: isGasConfigured(),
    timestamp: new Date().toISOString(),
  });
}
