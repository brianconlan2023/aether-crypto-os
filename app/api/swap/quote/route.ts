import { NextRequest, NextResponse } from "next/server";

const CHAIN_SLUGS: Record<string, string> = {
  eth: "ethereum",
  base: "base",
  arb: "arbitrum",
  opt: "optimism",
  pol: "polygon",
};

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const chainSlug = CHAIN_SLUGS[sp.get("chain") ?? "eth"];
  const tokenIn = sp.get("tokenIn") ?? "";
  const tokenOut = sp.get("tokenOut") ?? "";
  const amountIn = sp.get("amountIn") ?? "";

  if (!chainSlug || !tokenIn || !tokenOut || !amountIn) {
    return NextResponse.json({ error: "Missing swap parameters." }, { status: 400 });
  }

  try {
    const res = await fetch(
      `https://aggregator-api.kyberswap.com/${chainSlug}/api/v1/routes?tokenIn=${encodeURIComponent(tokenIn)}&tokenOut=${encodeURIComponent(tokenOut)}&amountIn=${encodeURIComponent(amountIn)}`,
      { headers: { Accept: "application/json", "x-client-id": "aether-crypto-os" }, cache: "no-store" },
    );
    const json = (await res.json()) as {
      message?: string;
      data?: {
        routeSummary?: {
          amountIn: string;
          amountInUsd: string;
          amountOut: string;
          amountOutUsd: string;
          gas: string;
          gasUsd: string;
          route?: Array<Array<{ exchange?: string }>>;
        };
        routerAddress?: string;
      };
    };

    if (!res.ok || !json.data?.routeSummary) {
      return NextResponse.json({ error: json.message ?? "No live DEX route available." }, { status: 502 });
    }
    const s = json.data.routeSummary;
    const exchanges = Array.from(
      new Set((s.route ?? []).flat().map((h) => h.exchange).filter((x): x is string => Boolean(x))),
    ).slice(0, 5);

    return NextResponse.json({
      source: "kyberswap-live-aggregator",
      chain: chainSlug,
      routerAddress: json.data.routerAddress ?? "",
      amountIn: s.amountIn,
      amountInUsd: Number(s.amountInUsd || 0),
      amountOut: s.amountOut,
      amountOutUsd: Number(s.amountOutUsd || 0),
      gasUnits: s.gas,
      gasUsd: Number(s.gasUsd || 0),
      exchanges,
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Swap aggregator unreachable" }, { status: 502 });
  }
}
