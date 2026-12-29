import { NextRequest, NextResponse } from "next/server";

const ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;

const CHAINS = [
  { id: "eth", name: "Ethereum", symbol: "ETH", chainId: 1, rpc: "https://ethereum-rpc.publicnode.com", explorer: "https://etherscan.io", cgId: "ethereum" },
  { id: "base", name: "Base", symbol: "ETH", chainId: 8453, rpc: "https://mainnet.base.org", explorer: "https://basescan.org", cgId: "ethereum" },
  { id: "arb", name: "Arbitrum", symbol: "ETH", chainId: 42161, rpc: "https://arb1.arbitrum.io/rpc", explorer: "https://arbiscan.io", cgId: "ethereum" },
  { id: "opt", name: "Optimism", symbol: "ETH", chainId: 10, rpc: "https://mainnet.optimism.io", explorer: "https://optimistic.etherscan.io", cgId: "ethereum" },
  { id: "pol", name: "Polygon", symbol: "POL", chainId: 137, rpc: "https://polygon-bor-rpc.publicnode.com", explorer: "https://polygonscan.com", cgId: "matic-network" },
] as const;

async function rpcCall(rpcUrl: string, method: string, params: unknown[]) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  try {
    const res = await fetch(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: controller.signal,
      cache: "no-store",
    });
    const json = (await res.json()) as { result?: string };
    return json.result ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function weiHexToEth(hex: string | null): number {
  if (!hex || hex === "0x" || hex === "0x0") return 0;
  try {
    const wei = BigInt(hex);
    return Number(wei / 1_000_000_000_000_000_000n) + Number(wei % 1_000_000_000_000_000_000n) / 1e18;
  } catch {
    return 0;
  }
}

export async function GET(request: NextRequest) {
  const rawAddress = (request.nextUrl.searchParams.get("address") ?? "").trim();
  const mode = request.nextUrl.searchParams.get("mode") ?? "full";
  let address = rawAddress;
  let resolvedEns: string | null = null;

  if (rawAddress.toLowerCase().endsWith(".eth")) {
    try {
      const r = await fetch(`https://api.ensideas.com/ens/resolve/${encodeURIComponent(rawAddress)}`, { cache: "no-store" });
      if (r.ok) {
        const d = (await r.json()) as { address?: string; name?: string };
        if (d.address && ADDRESS_RE.test(d.address)) {
          address = d.address;
          resolvedEns = d.name ?? rawAddress;
        }
      }
    } catch {
      // ignore
    }
  }

  const valid = ADDRESS_RE.test(address);
  const chains = await Promise.all(
    CHAINS.map(async (c) => {
      const [blockHex, gasHex, balHex] = await Promise.all([
        rpcCall(c.rpc, "eth_blockNumber", []),
        rpcCall(c.rpc, "eth_gasPrice", []),
        valid ? rpcCall(c.rpc, "eth_getBalance", [address, "latest"]) : Promise.resolve(null),
      ]);
      const gwei = gasHex ? Number(BigInt(gasHex)) / 1e9 : 0;
      return {
        id: c.id,
        name: c.name,
        symbol: c.symbol,
        chainId: c.chainId,
        explorer: c.explorer,
        cgId: c.cgId,
        blockNumber: blockHex ? parseInt(blockHex, 16) : null,
        gasGwei: Number(gwei.toFixed(3)),
        balance: valid ? Number(weiHexToEth(balHex).toFixed(6)) : null,
        online: Boolean(blockHex),
      };
    }),
  );

  let transactions: Array<{
    hash: string;
    chain: string;
    explorer: string;
    method: string;
    from: string;
    to: string;
    valueEth: string;
    status: string;
    timestamp: string;
  }> = [];

  let walletNfts: Array<{
    name: string;
    collection: string;
    tokenId: string;
    contract: string;
    image: string | null;
    tokenType: string;
    chain: string;
  }> = [];

  if (valid && mode === "full") {
    const [txEth, txBase, nftEth] = await Promise.all([
      fetch(`https://eth.blockscout.com/api/v2/addresses/${address}/transactions`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch(`https://base.blockscout.com/api/v2/addresses/${address}/transactions`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch(`https://eth.blockscout.com/api/v2/addresses/${address}/nft?type=ERC-721,ERC-1155`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);

    const parseTx = (payload: { items?: Array<Record<string, unknown>> } | null, chainName: string, explorer: string) => {
      if (!payload?.items) return [];
      return payload.items.slice(0, 8).map((tx) => {
        let ethVal = "0.0000";
        try { ethVal = (Number(BigInt(String(tx.value ?? "0"))) / 1e18).toFixed(4); } catch { ethVal = "0.0000"; }
        return {
          hash: String(tx.hash ?? ""),
          chain: chainName,
          explorer,
          method: String(tx.method ?? "Transfer"),
          from: String((tx.from as { hash?: string } | undefined)?.hash ?? ""),
          to: String((tx.to as { hash?: string } | undefined)?.hash ?? ""),
          valueEth: ethVal,
          status: String(tx.status ?? "ok"),
          timestamp: String(tx.timestamp ?? ""),
        };
      });
    };

    transactions = [
      ...parseTx(txEth as { items?: Array<Record<string, unknown>> } | null, "Ethereum", "https://etherscan.io"),
      ...parseTx(txBase as { items?: Array<Record<string, unknown>> } | null, "Base", "https://basescan.org"),
    ].sort((a, b) => (b.timestamp || "").localeCompare(a.timestamp || "")).slice(0, 12);

    const nftItems = (nftEth as { items?: Array<Record<string, unknown>> } | null)?.items ?? [];
    walletNfts = nftItems.slice(0, 12).map((n) => {
      const tok = (n.token as { name?: string; address?: string; type?: string } | undefined) ?? {};
      const meta = (n.metadata as { name?: string; image?: string } | undefined) ?? {};
      const img = (n.image_url as string | null) || meta.image || null;
      return {
        name: meta.name || `${tok.name || "NFT"} #${String(n.id ?? "")}`,
        collection: tok.name || "Verified Contract",
        tokenId: String(n.id ?? ""),
        contract: tok.address || "",
        image: img && img.startsWith("http") ? img : null,
        tokenType: tok.type || "ERC-721",
        chain: "Ethereum",
      };
    });
  }

  return NextResponse.json({
    address: valid ? address : null,
    ens: resolvedEns,
    updatedAt: new Date().toISOString(),
    chains,
    transactions,
    walletNfts,
  });
}
