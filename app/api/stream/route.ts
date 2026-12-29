export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT", "ARBUSDT", "OPUSDT", "LINKUSDT", "AAVEUSDT"];

async function fetchSnapshot() {
  try {
    const q = encodeURIComponent(JSON.stringify(SYMBOLS));
    const res = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbols=${q}`, { cache: "no-store" });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ symbol: string; lastPrice: string; priceChangePercent: string; quoteVolume: string }>;
    const map: Record<string, { price: number; change24h: number; volUsd: number }> = {};
    for (const r of rows) {
      map[r.symbol.replace("USDT", "")] = {
        price: Number(r.lastPrice),
        change24h: Number(r.priceChangePercent),
        volUsd: Number(r.quoteVolume),
      };
    }
    return { provider: "Binance Live Stream Relay", ts: Date.now(), tickers: map };
  } catch {
    return null;
  }
}

export async function GET() {
  const encoder = new TextEncoder();
  let timer: ReturnType<typeof setInterval> | null = null;
  let closed = false;

  const stream = new ReadableStream({
    async start(controller) {
      const push = async () => {
        if (closed) return;
        const snap = await fetchSnapshot();
        if (snap && !closed) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(snap)}\n\n`));
        }
      };
      await push();
      timer = setInterval(push, 2000);
    },
    cancel() {
      closed = true;
      if (timer) clearInterval(timer);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
