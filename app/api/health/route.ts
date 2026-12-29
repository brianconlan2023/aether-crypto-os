import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "aether-crypto-os",
    timestamp: new Date().toISOString(),
  });
}
