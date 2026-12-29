import { NextResponse } from "next/server";

const VERIFIED_IDS = [
  "cryptopunks",
  "bored-ape-yacht-club",
  "pudgy-penguins",
  "azuki",
  "milady-maker",
  "mutant-ape-yacht-club",
];

type CollectionRow = {
  id: string;
  name: string;
  symbol: string;
  contractAddress: string;
  chain: string;
  image: string;
  floorNative: number;
  nativeSymbol: string;
  floorUsd: number;
  volume24hUsd: number;
  marketCapUsd: number;
  owners: number;
  totalSupply: number;
  openseaUrl: string;
  blurUrl: string;
  etherscanUrl: string;
};

let cache: { updatedAt: string; collections: CollectionRow[] } | null = null;
let cacheTime = 0;

export async function GET() {
  if (cache && Date.now() - cacheTime < 180_000) {
    return NextResponse.json({ ...cache, cached: true });
  }
  const rows: CollectionRow[] = [];
  for (const id of VERIFIED_IDS) {
    try {
      const res = await fetch(`https://api.coingecko.com/api/v3/nfts/${id}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) continue;
      const d = (await res.json()) as {
        id: string;
        name: string;
        symbol?: string;
        contract_address?: string;
        asset_platform_id?: string;
        native_currency_symbol?: string;
        image?: { small?: string };
        floor_price?: { native_currency?: number; usd?: number };
        volume_24h?: { usd?: number };
        market_cap?: { usd?: number };
        number_of_unique_addresses?: number;
        total_supply?: number;
      };
      const contract = d.contract_address ?? "";
      rows.push({
        id: d.id,
        name: d.name,
        symbol: d.symbol ?? "",
        contractAddress: contract,
        chain: d.asset_platform_id === "ethereum" ? "Ethereum" : (d.asset_platform_id ?? "Ethereum"),
        image: d.image?.small ?? "",
        floorNative: Number(d.floor_price?.native_currency ?? 0),
        nativeSymbol: d.native_currency_symbol ?? "ETH",
        floorUsd: Number(d.floor_price?.usd ?? 0),
        volume24hUsd: Number(d.volume_24h?.usd ?? 0),
        marketCapUsd: Number(d.market_cap?.usd ?? 0),
        owners: Number(d.number_of_unique_addresses ?? 0),
        totalSupply: Number(d.total_supply ?? 0),
        openseaUrl: contract ? `https://opensea.io/assets/ethereum/${contract}` : `https://opensea.io/collection/${d.id}`,
        blurUrl: contract ? `https://blur.io/collection/${contract}` : "https://blur.io",
        etherscanUrl: contract ? `https://etherscan.io/address/${contract}` : "https://etherscan.io",
      });
    } catch {
      // skip
    }
  }
  if (rows.length > 0) {
    cache = { updatedAt: new Date().toISOString(), collections: rows };
    cacheTime = Date.now();
    return NextResponse.json({ ...cache, cached: false });
  }
  if (cache) return NextResponse.json({ ...cache, cached: true, stale: true });
  return NextResponse.json({ error: "Live NFT feed temporarily unavailable" }, { status: 502 });
}
