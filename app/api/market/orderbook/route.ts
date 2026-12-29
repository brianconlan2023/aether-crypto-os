import { NextRequest, NextResponse } from "next/server";

const PAIRS: Record<string, { binance: string; coinbase: string; kraken: string }> = {
  BTC: { binance: "BTCUSDT", coinbase: "BTC-USD", kraken: "XBTUSD" },
  ETH: { binance: "ETHUSDT", coinbase: "ETH-USD", kraken: "ETHUSD" },
  SOL: { binance: "SOLUSDT", coinbase: "SOL-USD", kraken: "SOLUSD" },
};

export async function GET(request: NextRequest) {
  const sym = (request.nextUrl.searchParams.get("symbol") ?? "BTC").toUpperCase();
  const cfg = PAIRS[sym] ?? PAIRS.BTC;

  const [cbRes, krRes, bnRes] = await Promise.all([
    fetch(`https://api.exchange.coinbase.com/products/${cfg.coinbase}/book?level=2`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetch(`https://api.kraken.com/0/public/Depth?pair=${cfg.kraken}&count=8`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetch(`https://api.binance.com/api/v3/ticker/bookTicker?symbol=${cfg.binance}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);

  const cb = cbRes as { bids?: Array<[string, string]>; asks?: Array<[string, string]> } | null;
  const krResult = (krRes as { result?: Record<string, { bids?: Array<[string, string]>; asks?: Array<[string, string]> }> } | null)?.result;
  const krKey = krResult ? Object.keys(krResult)[0] : "";
  const kr = krKey && krResult ? krResult[krKey] : null;
  const bn = bnRes as { bidPrice?: string; askPrice?: string } | null;

  const venues = [
    {
      venue: "Binance",
      online: Boolean(bn?.bidPrice),
      bid: bn?.bidPrice ? Number(bn.bidPrice) : null,
      ask: bn?.askPrice ? Number(bn.askPrice) : null,
    },
    {
      venue: "Coinbase Exchange",
      online: Boolean(cb?.bids?.[0]),
      bid: cb?.bids?.[0] ? Number(cb.bids[0][0]) : null,
      ask: cb?.asks?.[0] ? Number(cb.asks[0][0]) : null,
    },
    {
      venue: "Kraken",
      online: Boolean(kr?.bids?.[0]),
      bid: kr?.bids?.[0] ? Number(kr.bids[0][0]) : null,
      ask: kr?.asks?.[0] ? Number(kr.asks[0][0]) : null,
    },
  ];

  const validBids = venues.map((v) => v.bid).filter((x): x is number => x !== null);
  const validAsks = venues.map((v) => v.ask).filter((x): x is number => x !== null);
  const spreadDeltaUsd = validBids.length > 1 ? Number((Math.max(...validBids) - Math.min(...validAsks)).toFixed(2)) : 0;

  const bids = (cb?.bids ?? kr?.bids ?? []).slice(0, 8).map(([p, sz]) => ({ price: Number(p), size: Number(sz) }));
  const asks = (cb?.asks ?? kr?.asks ?? []).slice(0, 8).map(([p, sz]) => ({ price: Number(p), size: Number(sz) }));

  return NextResponse.json({
    symbol: sym,
    updatedAt: new Date().toISOString(),
    venues,
    spreadDeltaUsd,
    bids,
    asks,
  });
}
