"use client";

import { ArrowRight, ArrowUpRight, Fuel, Layers, ShieldCheck, Wallet } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

type PriceMap = Record<string, { usd: number; usd_24h_change?: number }>;
type ChainRow = { id: string; name: string; blockNumber: number | null; gasGwei: number; online: boolean };
type SwapQuote = { amountOut: string; amountOutUsd: number; gasUsd: number; exchanges: string[] };

const fmtUsd = (n: number) => `$${n.toLocaleString(undefined, { maximumFractionDigits: n < 1 ? 4 : 2 })}`;

export default function AetherLandingPage() {
  const [ds, setDs] = useState<"terminal" | "kraken" | "coinbase">("kraken");
  const [prices, setPrices] = useState<PriceMap>({});
  const [chains, setChains] = useState<ChainRow[]>([]);
  const [ethAmt, setEthAmt] = useState<string>("1");
  const [quote, setQuote] = useState<SwapQuote | null>(null);
  const [quoting, setQuoting] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-ds", ds);
  }, [ds]);

  useEffect(() => {
    fetch("/api/market/prices")
      .then((r) => r.json())
      .then((d: { prices?: PriceMap }) => { if (d.prices) setPrices(d.prices); })
      .catch(() => {});
    fetch("/api/rpc/portfolio?mode=chains")
      .then((r) => r.json())
      .then((d: { chains?: ChainRow[] }) => { if (d.chains) setChains(d.chains); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const val = Number(ethAmt);
    if (!Number.isFinite(val) || val <= 0) return;
    const wei = BigInt(Math.round(val * 1e6)) * 1_000_000_000_000n;
    setQuoting(true);
    fetch(`/api/swap/quote?chain=eth&tokenIn=0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE&tokenOut=0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48&amountIn=${wei.toString()}`)
      .then((r) => r.json())
      .then((d: SwapQuote) => { if (d.amountOut) setQuote(d); })
      .catch(() => {})
      .finally(() => setQuoting(false));
  }, [ethAmt]);

  const usdcOut = quote ? Number(BigInt(quote.amountOut)) / 1e6 : null;

  return (
    <div>
      {/* Live Market Ticker Strip */}
      <div className="ticker-strip">
        <div className="lp-wrap ticker-inner mono">
          <span>
            BTC <strong>{prices.bitcoin ? fmtUsd(prices.bitcoin.usd) : "..."}</strong>{" "}
            <span className={(prices.bitcoin?.usd_24h_change ?? 0) >= 0 ? "pos" : "neg"}>
              {prices.bitcoin?.usd_24h_change !== undefined ? `${prices.bitcoin.usd_24h_change >= 0 ? "+" : ""}${prices.bitcoin.usd_24h_change.toFixed(2)}%` : ""}
            </span>
          </span>
          <span>
            ETH <strong>{prices.ethereum ? fmtUsd(prices.ethereum.usd) : "..."}</strong>{" "}
            <span className={(prices.ethereum?.usd_24h_change ?? 0) >= 0 ? "pos" : "neg"}>
              {prices.ethereum?.usd_24h_change !== undefined ? `${prices.ethereum.usd_24h_change >= 0 ? "+" : ""}${prices.ethereum.usd_24h_change.toFixed(2)}%` : ""}
            </span>
          </span>
          <span>
            SOL <strong>{prices.solana ? fmtUsd(prices.solana.usd) : "..."}</strong>
          </span>
          <span>
            BNB <strong>{prices.binancecoin ? fmtUsd(prices.binancecoin.usd) : "..."}</strong>
          </span>
          <span className="muted">
            ETH Gas: <strong style={{ color: "var(--accent)" }}>{chains[0] ? `${chains[0].gasGwei.toFixed(2)} Gwei` : "..."}</strong>
          </span>
        </div>
      </div>

      {/* Hero Section */}
      <header className="lp-hero">
        <div className="lp-wrap">
          <nav className="lp-nav">
            <Link href="/" className="brand-row">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.8" />
                <path d="M8.5 15.5L15.5 8.5M10 8.5h5.5V14" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Aether Crypto OS</span>
            </Link>

            <div className="row" style={{ flexWrap: "wrap" }}>
              <button type="button" className={`btn btn-sm ${ds === "kraken" ? "btn-primary" : ""}`} onClick={() => setDs("kraken")}>Kraken System</button>
              <button type="button" className={`btn btn-sm ${ds === "terminal" ? "btn-primary" : ""}`} onClick={() => setDs("terminal")}>Trading Terminal</button>
              <button type="button" className={`btn btn-sm ${ds === "coinbase" ? "btn-primary" : ""}`} onClick={() => setDs("coinbase")}>Coinbase Light</button>
              <Link href="/app" className="btn btn-primary">
                Launch Wallet OS <ArrowRight size={15} />
              </Link>
            </div>
          </nav>

          <div className="lp-grid">
            <div>
              <h1 className="lp-h1">Bitcoin, multi-wallet custody, and live NFT markets in one OS.</h1>
              <p className="lp-sub">
                Connect up to 20 external wallets via EIP-6963 (Trust Wallet, MetaMask, Phantom, Coinbase, Rabby), stream 5-chain JSON-RPC balances, and quote real KyberSwap DEX liquidity.
              </p>
              <div className="row" style={{ flexWrap: "wrap" }}>
                <Link href="/app" className="btn btn-primary" style={{ padding: "13px 24px", fontSize: 15 }}>
                  Open Multi-Window Wallet OS <ArrowUpRight size={16} />
                </Link>
                <Link href="/app?tab=nfts" className="btn" style={{ padding: "13px 22px", fontSize: 15 }}>
                  Inspect Verified NFT Floor
                </Link>
              </div>
            </div>

            {/* Live Real KyberSwap Calculator Widget */}
            <section className="card" style={{ padding: 24 }}>
              <div className="card-title">
                <span>Live On-Chain DEX Quote (KyberSwap)</span>
                <span className="badge">Ethereum Mainnet</span>
              </div>
              <div className="field">
                <label htmlFor="lpEthAmt">Sell ETH</label>
                <input
                  id="lpEthAmt"
                  className="input mono"
                  type="number"
                  step="0.25"
                  min="0.05"
                  value={ethAmt}
                  onChange={(e) => setEthAmt(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Live Aggregated Output (USDC)</label>
                <input
                  className="input mono"
                  readOnly
                  value={quoting ? "Fetching live DEX liquidity..." : usdcOut ? `${usdcOut.toLocaleString(undefined, { maximumFractionDigits: 2 })} USDC` : "Loading..."}
                />
              </div>
              <div className="row" style={{ justifyContent: "space-between", fontSize: 13 }}>
                <span className="muted">Live Gas Estimate</span>
                <strong className="mono">{quote ? `$${quote.gasUsd.toFixed(2)}` : "..."}</strong>
              </div>
              <div className="row" style={{ justifyContent: "space-between", fontSize: 13 }}>
                <span className="muted">Liquidity Routers</span>
                <span className="mono">{quote?.exchanges?.join(", ") || "KyberSwap Router"}</span>
              </div>
              <Link href="/app?tab=swap" className="btn btn-primary" style={{ width: "100%" }}>
                Open Full 5-Chain Swap &amp; Send Terminal <ArrowRight size={15} />
              </Link>
            </section>
          </div>
        </div>
      </header>

      {/* Core Modules Section */}
      <section className="lp-section">
        <div className="lp-wrap">
          <div className="grid-3">
            <article className="card">
              <Wallet size={22} style={{ color: "var(--accent)" }} />
              <h2 className="display" style={{ margin: 0, fontSize: 20 }}>20 External Wallet Providers</h2>
              <p className="muted" style={{ margin: 0 }}>
                Real EIP-6963 browser extension discovery for Trust Wallet, MetaMask, Phantom, Coinbase, Rabby, Rainbow, OKX, Ledger, and Safe plus real 5-chain address inspection.
              </p>
              <Link href="/app?tab=wallets" className="btn btn-sm" style={{ alignSelf: "flex-start" }}>
                Open Wallets Window <ArrowRight size={13} />
              </Link>
            </article>

            <article className="card">
              <Layers size={22} style={{ color: "var(--accent)" }} />
              <h2 className="display" style={{ margin: 0, fontSize: 20 }}>Verified NFT Market &amp; Holdings</h2>
              <p className="muted" style={{ margin: 0 }}>
                Real live blue-chip floor prices from CoinGecko paired with Blockscout v2 ERC-721/1155 wallet inventory and direct OpenSea, Blur, and Etherscan contract links.
              </p>
              <Link href="/app?tab=nfts" className="btn btn-sm" style={{ alignSelf: "flex-start" }}>
                Open NFT Market <ArrowRight size={13} />
              </Link>
            </article>

            <article className="card">
              <ShieldCheck size={22} style={{ color: "var(--accent)" }} />
              <h2 className="display" style={{ margin: 0, fontSize: 20 }}>3 Built-In Exchange Design Systems</h2>
              <p className="muted" style={{ margin: 0 }}>
                Switch live between your curated Kraken Pro, Trading Terminal, and Coinbase Institutional token systems from DeskSanctum with zero page reload.
              </p>
              <Link href="/app?tab=settings" className="btn btn-sm" style={{ alignSelf: "flex-start" }}>
                Inspect Live RPC Nodes <Fuel size={13} />
              </Link>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
