import { NextResponse } from "next/server";

type PriceMap = Record<string, { usd: number; usd_24h_change?: number }>;
let cachedData: { updatedAt: string; prices: PriceMap } | null = null;
let cachedAt = 0;

const COINS = [
  "bitcoin",
  "ethereum",
  "solana",
  "binancecoin",
  "arbitrum",
  "optimism",
  "matic-network",
  "usd-coin",
  "chainlink",
  "uniswap",
  "aave",
];

export async function GET() {
  if (cachedData && Date.now() - cachedAt < 30_000) {
    return NextResponse.json({ ...cachedData, cached: true });
  }
  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${COINS.join(",")}&vs_currencies=usd&include_24hr_change=true`,
      { headers: { Accept: "application/json" }, cache: "no-store" },
    );
    if (!res.ok) {
      if (cachedData) return NextResponse.json({ ...cachedData, cached: true, stale: true });
      return NextResponse.json({ error: `CoinGecko HTTP ${res.status}` }, { status: 502 });
    }
    const prices = (await res.json()) as PriceMap;
    cachedData = { updatedAt: new Date().toISOString(), prices };
    cachedAt = Date.now();
    return NextResponse.json({ ...cachedData, cached: false });
  } catch (err) {
    if (cachedData) return NextResponse.json({ ...cachedData, cached: true, stale: true });
    return NextResponse.json({ error: err instanceof Error ? err.message : "Live prices unavailable" }, { status: 502 });
  }
}
