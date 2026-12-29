"use client";

import {
  Activity,
  ArrowLeftRight,
  CheckCircle2,
  Copy,
  ExternalLink,
  Fuel,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

type TabId = "overview" | "wallets" | "swap" | "nfts" | "activity" | "settings";
type DesignSystemId = "terminal" | "kraken" | "coinbase";

type PriceMap = Record<string, { usd: number; usd_24h_change?: number }>;
type ChainInfo = { id: string; name: string; symbol: string; chainId: number; explorer: string; cgId: string; blockNumber: number | null; gasGwei: number; balance: number | null; online: boolean };
type TxRow = { hash: string; chain: string; explorer: string; method: string; from: string; to: string; valueEth: string; status: string; timestamp: string };
type WalletNft = { name: string; collection: string; tokenId: string; contract: string; image: string | null; tokenType: string; chain: string };
type NftCollection = { id: string; name: string; symbol: string; contractAddress: string; chain: string; image: string; floorNative: number; nativeSymbol: string; floorUsd: number; volume24hUsd: number; marketCapUsd: number; owners: number; totalSupply: number; openseaUrl: string; blurUrl: string; etherscanUrl: string };
type SwapQuote = { source: string; chain: string; routerAddress: string; amountIn: string; amountInUsd: number; amountOut: string; amountOutUsd: number; gasUnits: string; gasUsd: number; exchanges: string[] };
type WatchedWallet = { address: string; label: string; provider: string; connected: boolean };
type Eip1193Provider = { request: (args: { method: string; params?: unknown[] }) => Promise<unknown>; isTrust?: boolean; isMetaMask?: boolean; isCoinbaseWallet?: boolean; isRabby?: boolean };
type Eip6963Detail = { info: { uuid: string; name: string; rdns: string }; provider: Eip1193Provider };

const TWENTY_WALLETS = [
  { id: "trust", name: "Trust Wallet", url: "https://trustwallet.com/download", family: "EVM + Multi-Chain" },
  { id: "metamask", name: "MetaMask", url: "https://metamask.io/download/", family: "EVM" },
  { id: "coinbase", name: "Coinbase Wallet", url: "https://www.coinbase.com/wallet", family: "EVM + Base" },
  { id: "phantom", name: "Phantom", url: "https://phantom.app/download", family: "Solana + EVM" },
  { id: "rabby", name: "Rabby Wallet", url: "https://rabby.io/", family: "EVM Security" },
  { id: "rainbow", name: "Rainbow", url: "https://rainbow.me/", family: "EVM" },
  { id: "okx", name: "OKX Wallet", url: "https://www.okx.com/web3", family: "Multi-Chain" },
  { id: "brave", name: "Brave Wallet", url: "https://brave.com/wallet/", family: "Built-in EVM" },
  { id: "ledger", name: "Ledger Live", url: "https://www.ledger.com/ledger-live", family: "Hardware" },
  { id: "safe", name: "Safe Multisig", url: "https://app.safe.global/", family: "Treasury Multisig" },
  { id: "exodus", name: "Exodus", url: "https://www.exodus.com/", family: "Multi-Chain" },
  { id: "bitget", name: "Bitget Wallet", url: "https://web3.bitget.com/", family: "Multi-Chain" },
  { id: "zerion", name: "Zerion", url: "https://zerion.io/", family: "DeFi Portfolio" },
  { id: "uniswap", name: "Uniswap Wallet", url: "https://wallet.uniswap.org/", family: "EVM DeFi" },
  { id: "argent", name: "Argent", url: "https://www.argent.xyz/", family: "Smart Account" },
  { id: "backpack", name: "Backpack", url: "https://backpack.app/", family: "Solana + EVM" },
  { id: "solflare", name: "Solflare", url: "https://solflare.com/", family: "Solana" },
  { id: "binance", name: "Binance Web3", url: "https://www.binance.com/en/web3wallet", family: "Multi-Chain" },
  { id: "keplr", name: "Keplr", url: "https://www.keplr.app/", family: "Cosmos + EVM" },
  { id: "walletconnect", name: "WalletConnect QR", url: "https://walletconnect.com/", family: "Mobile Bridge" },
] as const;

const SWAP_TOKENS: Record<string, Array<{ symbol: string; address: string; decimals: number }>> = {
  eth: [
    { symbol: "ETH", address: "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE", decimals: 18 },
    { symbol: "USDC", address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
    { symbol: "USDT", address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    { symbol: "WBTC", address: "0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599", decimals: 8 },
    { symbol: "LINK", address: "0x514910771AF9Ca656af840dff83E8264EcF986CA", decimals: 18 },
  ],
  base: [
    { symbol: "ETH", address: "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE", decimals: 18 },
    { symbol: "USDC", address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    { symbol: "cbBTC", address: "0xcbB7C0000aB88B473b1f5aFd9ef808440eed33Bf", decimals: 8 },
  ],
  arb: [
    { symbol: "ETH", address: "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE", decimals: 18 },
    { symbol: "USDC", address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
    { symbol: "ARB", address: "0x912CE59144191C1204E64559FE8253a0e49E6548", decimals: 18 },
  ],
  opt: [
    { symbol: "ETH", address: "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE", decimals: 18 },
    { symbol: "USDC", address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
    { symbol: "OP", address: "0x4200000000000000000000000000000000000042", decimals: 18 },
  ],
  pol: [
    { symbol: "POL", address: "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE", decimals: 18 },
    { symbol: "USDC", address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
  ],
};

const MARKET_ROWS = [
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin" },
  { id: "ethereum", symbol: "ETH", name: "Ethereum" },
  { id: "solana", symbol: "SOL", name: "Solana" },
  { id: "binancecoin", symbol: "BNB", name: "BNB" },
  { id: "arbitrum", symbol: "ARB", name: "Arbitrum" },
  { id: "optimism", symbol: "OP", name: "Optimism" },
  { id: "chainlink", symbol: "LINK", name: "Chainlink" },
  { id: "aave", symbol: "AAVE", name: "Aave" },
];

const shortAddr = (a: string) => (a && a.length > 12 ? `${a.slice(0, 6)}...${a.slice(-4)}` : a);
const fmtUsd = (n: number) =>
  n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : n >= 1000 ? `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : `$${n.toFixed(n < 1 ? 4 : 2)}`;

function toBaseUnits(amountStr: string, decimals: number): string {
  const num = Number(amountStr);
  if (!Number.isFinite(num) || num <= 0) return "0";
  const [w, f = ""] = amountStr.split(".");
  return `${w || "0"}${(f + "0".repeat(decimals)).slice(0, decimals)}`.replace(/^0+/, "") || "0";
}

function fromBaseUnits(raw: string, decimals: number): number {
  try {
    const val = BigInt(raw);
    const d = 10n ** BigInt(decimals);
    return Number(val / d) + Number(val % d) / 10 ** decimals;
  } catch {
    return 0;
  }
}

function WalletOSWorkspace() {
  const sp = useSearchParams();
  const initialTab = (sp.get("tab") as TabId) || "overview";
  const [tab, setTab] = useState<TabId>(["overview", "wallets", "swap", "nfts", "activity", "settings"].includes(initialTab) ? initialTab : "overview");
  const [ds, setDs] = useState<DesignSystemId>("kraken");
  const [toast, setToast] = useState<string>("");

  const [prices, setPrices] = useState<PriceMap>({});
  const [pricesUpdated, setPricesUpdated] = useState<string>("");
  const [chains, setChains] = useState<ChainInfo[]>([]);
  const [txs, setTxs] = useState<TxRow[]>([]);
  const [walletNfts, setWalletNfts] = useState<WalletNft[]>([]);
  const [nftCollections, setNftCollections] = useState<NftCollection[]>([]);
  const [nftSubTab, setNftSubTab] = useState<"market" | "wallet">("market");
  const [selectedCollection, setSelectedCollection] = useState<NftCollection | null>(null);

  const [discoveredProviders, setDiscoveredProviders] = useState<Eip6963Detail[]>([]);
  const [activeProvider, setActiveProvider] = useState<Eip1193Provider | null>(null);
  const [wallets, setWallets] = useState<WatchedWallet[]>([]);
  const [activeAddress, setActiveAddress] = useState<string>("");
  const [searchAddr, setSearchAddr] = useState<string>("");
  const [portfolioLoading, setPortfolioLoading] = useState<boolean>(false);
  const [walletModalOpen, setWalletModalOpen] = useState<boolean>(false);
  const [newWatchAddr, setNewWatchAddr] = useState<string>("");
  const [newWatchLabel, setNewWatchLabel] = useState<string>("");

  const [swapChain, setSwapChain] = useState<string>("eth");
  const [swapInIdx, setSwapInIdx] = useState<number>(0);
  const [swapOutIdx, setSwapOutIdx] = useState<number>(1);
  const [swapAmt, setSwapAmt] = useState<string>("1");
  const [swapQuote, setSwapQuote] = useState<SwapQuote | null>(null);
  const [swapError, setSwapError] = useState<string>("");
  const [swapLoading, setSwapLoading] = useState<boolean>(false);
  const [sendTo, setSendTo] = useState<string>("");
  const [sendAmt, setSendAmt] = useState<string>("0.01");
  const [txSearch, setTxSearch] = useState<string>("");

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? "" : c)), 4000);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-ds", ds);
  }, [ds]);

  useEffect(() => {
    const onAnnounce = (ev: Event) => {
      const detail = (ev as CustomEvent<Eip6963Detail>).detail;
      if (!detail?.info?.uuid) return;
      setDiscoveredProviders((prev) => (prev.some((p) => p.info.uuid === detail.info.uuid) ? prev : [...prev, detail]));
    };
    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    return () => window.removeEventListener("eip6963:announceProvider", onAnnounce);
  }, []);

  const loadPrices = useCallback(async () => {
    try {
      const r = await fetch("/api/market/prices", { cache: "no-store" });
      if (!r.ok) return;
      const d = (await r.json()) as { prices?: PriceMap; updatedAt?: string };
      if (d.prices) setPrices(d.prices);
      if (d.updatedAt) setPricesUpdated(d.updatedAt);
    } catch {}
  }, []);

  const loadPortfolio = useCallback(async (addr: string) => {
    setPortfolioLoading(true);
    try {
      const qs = addr ? `?address=${encodeURIComponent(addr)}&mode=full` : "?mode=chains";
      const r = await fetch(`/api/rpc/portfolio${qs}`, { cache: "no-store" });
      const d = (await r.json()) as { address?: string | null; ens?: string | null; chains?: ChainInfo[]; transactions?: TxRow[]; walletNfts?: WalletNft[] };
      if (d.chains) setChains(d.chains);
      if (d.transactions) setTxs(d.transactions);
      if (d.walletNfts) setWalletNfts(d.walletNfts);
      if (d.address) {
        setActiveAddress(d.address);
        setWallets((prev) =>
          prev.some((w) => w.address.toLowerCase() === d.address!.toLowerCase())
            ? prev
            : [{ address: d.address!, label: d.ens || shortAddr(d.address!), provider: "Watched RPC", connected: false }, ...prev].slice(0, 20),
        );
      }
    } finally {
      setPortfolioLoading(false);
    }
  }, []);

  const loadNfts = useCallback(async () => {
    try {
      const r = await fetch("/api/nft/markets", { cache: "no-store" });
      if (!r.ok) return;
      const d = (await r.json()) as { collections?: NftCollection[] };
      if (d.collections) setNftCollections(d.collections);
    } catch {}
  }, []);

  useEffect(() => {
    loadPrices();
    loadPortfolio("");
    loadNfts();
    const iv = setInterval(loadPrices, 30_000);
    return () => clearInterval(iv);
  }, [loadPrices, loadPortfolio, loadNfts]);

  const fetchSwapQuote = useCallback(async () => {
    const tokens = SWAP_TOKENS[swapChain] ?? SWAP_TOKENS.eth;
    const tIn = tokens[swapInIdx] ?? tokens[0];
    const tOut = tokens[swapOutIdx] ?? tokens[1];
    if (!tIn || !tOut || tIn.address === tOut.address) { setSwapError("Select two different tokens."); setSwapQuote(null); return; }
    const baseIn = toBaseUnits(swapAmt, tIn.decimals);
    if (baseIn === "0") { setSwapError("Enter amount > 0."); return; }
    setSwapLoading(true);
    setSwapError("");
    try {
      const r = await fetch(`/api/swap/quote?chain=${swapChain}&tokenIn=${encodeURIComponent(tIn.address)}&tokenOut=${encodeURIComponent(tOut.address)}&amountIn=${encodeURIComponent(baseIn)}`, { cache: "no-store" });
      const d = (await r.json()) as SwapQuote & { error?: string };
      if (!r.ok || d.error) { setSwapError(d.error ?? "No DEX route returned."); setSwapQuote(null); }
      else setSwapQuote(d);
    } catch { setSwapError("Swap aggregator unreachable."); }
    finally { setSwapLoading(false); }
  }, [swapChain, swapInIdx, swapOutIdx, swapAmt]);

  useEffect(() => {
    if (tab === "swap") fetchSwapQuote();
  }, [tab, fetchSwapQuote]);

  async function connectRealWallet(w: (typeof TWENTY_WALLETS)[number]) {
    const win = window as Window & { ethereum?: Eip1193Provider; trustwallet?: Eip1193Provider; solana?: { isPhantom?: boolean; connect: () => Promise<{ publicKey: { toString: () => string } }> } };
    if (w.id === "phantom" && win.solana?.isPhantom) {
      try {
        const resp = await win.solana.connect();
        const pk = resp.publicKey.toString();
        setWallets((prev) => [{ address: pk, label: "Phantom (Solana)", provider: "Phantom", connected: true }, ...prev].slice(0, 20));
        setWalletModalOpen(false);
        notify(`Connected Phantom: ${shortAddr(pk)}`);
        return;
      } catch { notify("Phantom request cancelled."); return; }
    }
    const match6963 = discoveredProviders.find((p) => p.info.rdns.toLowerCase().includes(w.id) || p.info.name.toLowerCase().includes(w.id));
    const provider = match6963?.provider || (w.id === "trust" && (win.trustwallet || (win.ethereum?.isTrust ? win.ethereum : undefined))) || (w.id === "metamask" && win.ethereum?.isMetaMask ? win.ethereum : undefined) || (discoveredProviders.length === 0 ? win.ethereum : undefined);
    if (!provider) {
      notify(`${w.name} extension not detected in this browser. Install it or inspect any 0x address in Watch Mode.`);
      window.open(w.url, "_blank", "noopener,noreferrer");
      return;
    }
    try {
      const accounts = (await provider.request({ method: "eth_requestAccounts" })) as string[];
      if (!accounts?.[0]) return;
      setActiveProvider(provider);
      setActiveAddress(accounts[0]);
      setWallets((prev) => [{ address: accounts[0], label: `${w.name} (${shortAddr(accounts[0])})`, provider: w.name, connected: true }, ...prev.filter((x) => x.address.toLowerCase() !== accounts[0].toLowerCase())].slice(0, 20));
      setWalletModalOpen(false);
      notify(`Connected ${w.name}: ${shortAddr(accounts[0])}`);
      loadPortfolio(accounts[0]);
    } catch { notify("Wallet connection cancelled."); }
  }

  async function sendRealTx() {
    if (!activeProvider || !activeAddress) { setWalletModalOpen(true); notify("Connect Trust Wallet or MetaMask to sign real transactions."); return; }
    if (!/^0x[a-fA-F0-9]{40}$/.test(sendTo.trim())) { notify("Enter a valid 0x recipient address."); return; }
    const wei = BigInt(toBaseUnits(sendAmt, 18));
    if (wei <= 0n) { notify("Enter an amount > 0."); return; }
    try {
      const hash = (await activeProvider.request({ method: "eth_sendTransaction", params: [{ from: activeAddress, to: sendTo.trim(), value: `0x${wei.toString(16)}` }] })) as string;
      notify(`Transaction broadcast: ${shortAddr(hash)}`);
      loadPortfolio(activeAddress);
    } catch (e) { notify(e instanceof Error ? e.message : "Transaction cancelled."); }
  }

  function addWatched() {
    const cleaned = newWatchAddr.trim();
    if (!cleaned || wallets.length >= 20) return;
    if (!/^0x[a-fA-F0-9]{40}$/.test(cleaned) && !cleaned.toLowerCase().endsWith(".eth")) { notify("Enter a valid 0x address or .eth name."); return; }
    if (newWatchLabel.trim() && /^0x[a-fA-F0-9]{40}$/.test(cleaned)) {
      setWallets((prev) => [{ address: cleaned, label: newWatchLabel.trim(), provider: "Watched RPC", connected: false }, ...prev.filter((x) => x.address.toLowerCase() !== cleaned.toLowerCase())].slice(0, 20));
    }
    setNewWatchAddr("");
    setNewWatchLabel("");
    loadPortfolio(cleaned);
  }

  const totalUsd = useMemo(() => chains.reduce((s, c) => (c.balance === null ? s : s + c.balance * (prices[c.cgId]?.usd ?? 0)), 0), [chains, prices]);
  const filteredTxs = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return q ? txs.filter((t) => t.hash.toLowerCase().includes(q) || t.method.toLowerCase().includes(q) || t.chain.toLowerCase().includes(q)) : txs;
  }, [txs, txSearch]);

  const activeTokens = SWAP_TOKENS[swapChain] ?? SWAP_TOKENS.eth;
  const outToken = activeTokens[swapOutIdx] ?? activeTokens[1];

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link href="/" className="brand-row">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="M8.5 15.5L15.5 8.5M10 8.5h5.5V14" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Aether Crypto OS</span>
        </Link>

        <div>
          <div className="nav-section-label">Workspace Windows</div>
          <nav className="nav-list">
            <button type="button" className={`nav-item ${tab === "overview" ? "active" : ""}`} onClick={() => setTab("overview")}><span className="nav-left"><LayoutDashboard size={16} /> Overview</span></button>
            <button type="button" className={`nav-item ${tab === "wallets" ? "active" : ""}`} onClick={() => setTab("wallets")}><span className="nav-left"><Wallet size={16} /> Wallets</span><span className="badge">{wallets.length}/20</span></button>
            <button type="button" className={`nav-item ${tab === "swap" ? "active" : ""}`} onClick={() => setTab("swap")}><span className="nav-left"><ArrowLeftRight size={16} /> Swap &amp; Send</span></button>
            <button type="button" className={`nav-item ${tab === "nfts" ? "active" : ""}`} onClick={() => setTab("nfts")}><span className="nav-left"><ImageIcon size={16} /> NFT Market</span></button>
            <button type="button" className={`nav-item ${tab === "activity" ? "active" : ""}`} onClick={() => setTab("activity")}><span className="nav-left"><Activity size={16} /> On-Chain Activity</span></button>
            <button type="button" className={`nav-item ${tab === "settings" ? "active" : ""}`} onClick={() => setTab("settings")}><span className="nav-left"><Settings size={16} /> Design System &amp; Nodes</span></button>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="row" style={{ justifyContent: "space-between" }}><span>BTC Live</span><strong className="mono">{prices.bitcoin ? fmtUsd(prices.bitcoin.usd) : "..."}</strong></div>
          <div className="row" style={{ justifyContent: "space-between" }}><span>ETH Live</span><strong className="mono">{prices.ethereum ? fmtUsd(prices.ethereum.usd) : "..."}</strong></div>
          <div className="row" style={{ justifyContent: "space-between" }}><span>ETH Gas</span><strong className="mono" style={{ color: "var(--accent)" }}>{chains[0] ? `${chains[0].gasGwei.toFixed(2)} Gwei` : "..."}</strong></div>
          <Link href="/" className="btn btn-sm" style={{ marginTop: 6 }}><Home size={13} /> Back to Landing Page</Link>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <form className="search-bar" onSubmit={(e) => { e.preventDefault(); if (searchAddr.trim()) { loadPortfolio(searchAddr.trim()); setTab("wallets"); } }}>
            <Search size={15} className="muted" />
            <input value={searchAddr} onChange={(e) => setSearchAddr(e.target.value)} placeholder="Inspect any real 0x wallet or ENS (e.g. vitalik.eth)..." />
            <button type="submit" className="btn btn-sm">Inspect</button>
          </form>
          <div className="row" style={{ flexWrap: "wrap" }}>
            <select className="select" style={{ width: 158, padding: "7px 10px" }} value={ds} onChange={(e) => setDs(e.target.value as DesignSystemId)} aria-label="Switch Design System">
              <option value="kraken">Kraken Pro System</option>
              <option value="terminal">Trading Terminal</option>
              <option value="coinbase">Coinbase Light</option>
            </select>
            <button type="button" className="btn btn-sm" onClick={() => { loadPrices(); loadPortfolio(activeAddress); notify("Refreshed live feeds."); }}><RefreshCw size={14} /></button>
            <button type="button" className="btn btn-primary" onClick={() => setWalletModalOpen(true)}><Wallet size={15} /> {activeAddress ? shortAddr(activeAddress) : "Connect (20 Wallets)"}</button>
          </div>
        </header>

        <main className="workspace">
          {tab === "overview" && (
            <>
              <div className="page-head">
                <div>
                  <h1 className="page-title">Multi-Chain Exchange &amp; Custody OS</h1>
                  <p className="page-sub">Live CoinGecko market rates, 5-chain JSON-RPC blocks &amp; gas, and KyberSwap DEX routing. {pricesUpdated ? `Synced ${new Date(pricesUpdated).toLocaleTimeString()}.` : ""}</p>
                </div>
                <div className="row">
                  <button type="button" className="btn" onClick={() => { loadPortfolio("0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045"); notify("Fetching real balances for vitalik.eth..."); }}>Inspect vitalik.eth</button>
                  <button type="button" className="btn btn-primary" onClick={() => setTab("swap")}>Open Live Swap</button>
                </div>
              </div>
              <div className="grid-4">
                <div className="card"><span className="muted">Active Wallet Native Value</span><div className="stat-val mono">{activeAddress ? fmtUsd(totalUsd) : "No Wallet Loaded"}</div><span className="muted mono" style={{ fontSize: 12 }}>{activeAddress ? shortAddr(activeAddress) : "Connect or watch any 0x address"}</span></div>
                <div className="card"><span className="muted">Bitcoin Live Spot</span><div className="stat-val mono">{prices.bitcoin ? fmtUsd(prices.bitcoin.usd) : "..."}</div><span className={(prices.bitcoin?.usd_24h_change ?? 0) >= 0 ? "pos mono" : "neg mono"}>{prices.bitcoin?.usd_24h_change !== undefined ? `${prices.bitcoin.usd_24h_change >= 0 ? "+" : ""}${prices.bitcoin.usd_24h_change.toFixed(2)}% (24h)` : "Live"}</span></div>
                <div className="card"><span className="muted">Ethereum Live Spot</span><div className="stat-val mono">{prices.ethereum ? fmtUsd(prices.ethereum.usd) : "..."}</div><span className={(prices.ethereum?.usd_24h_change ?? 0) >= 0 ? "pos mono" : "neg mono"}>{prices.ethereum?.usd_24h_change !== undefined ? `${prices.ethereum.usd_24h_change >= 0 ? "+" : ""}${prices.ethereum.usd_24h_change.toFixed(2)}% (24h)` : "Live"}</span></div>
                <div className="card"><span className="muted">Live RPC Networks</span><div className="stat-val mono">{chains.filter((c) => c.online).length}/{chains.length || 5} Online</div><span className="muted mono" style={{ fontSize: 12 }}>{chains[0]?.blockNumber ? `ETH #${chains[0].blockNumber.toLocaleString()}` : "Syncing..."}</span></div>
              </div>
              <div className="grid-2">
                <section className="card">
                  <h2 className="card-title"><span>Live Crypto Market Rates</span><button type="button" className="btn btn-sm" onClick={() => setTab("swap")}>Swap</button></h2>
                  <div className="table-wrap"><table><thead><tr><th>Asset</th><th>Price (USD)</th><th>24h</th></tr></thead><tbody>
                    {MARKET_ROWS.map((m) => {
                      const p = prices[m.id]; const chg = p?.usd_24h_change ?? 0;
                      return <tr key={m.id}><td><strong>{m.symbol}</strong> <span className="muted">{m.name}</span></td><td className="mono">{p ? fmtUsd(p.usd) : "..."}</td><td className={`mono ${chg >= 0 ? "pos" : "neg"}`}>{p ? `${chg >= 0 ? "+" : ""}${chg.toFixed(2)}%` : "..."}</td></tr>;
                    })}
                  </tbody></table></div>
                </section>
                <section className="card">
                  <h2 className="card-title"><span>5-Chain Live RPC &amp; Gas</span><Fuel size={15} className="muted" /></h2>
                  <div className="table-wrap"><table><thead><tr><th>Chain</th><th>Block</th><th>Gas</th><th>Balance</th></tr></thead><tbody>
                    {chains.map((c) => (
                      <tr key={c.id}><td><strong>{c.name}</strong></td><td className="mono muted">{c.blockNumber ? `#${c.blockNumber.toLocaleString()}` : "Offline"}</td><td className="mono">{c.gasGwei.toFixed(2)} Gwei</td><td className="mono">{c.balance !== null ? `${c.balance.toFixed(4)} ${c.symbol}` : "—"}</td></tr>
                    ))}
                  </tbody></table></div>
                </section>
              </div>
            </>
          )}

          {tab === "wallets" && (
            <>
              <div className="page-head">
                <div><h1 className="page-title">Multi-Wallet Manager ({wallets.length} / 20 Wallets)</h1><p className="page-sub">Connect real EIP-6963 extensions (Trust Wallet, MetaMask, Phantom, Coinbase, Rabby) or monitor up to 20 real on-chain addresses.</p></div>
                <button type="button" className="btn btn-primary" onClick={() => setWalletModalOpen(true)}><Plus size={15} /> Connect Browser Wallet</button>
              </div>
              <div className="grid-2">
                <section className="card">
                  <h2 className="card-title">Add External 0x / ENS Wallet</h2>
                  <div className="field"><label>0x Address or .eth ENS</label><input className="input mono" value={newWatchAddr} onChange={(e) => setNewWatchAddr(e.target.value)} placeholder="0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045" /></div>
                  <div className="field"><label>Label</label><input className="input" value={newWatchLabel} onChange={(e) => setNewWatchLabel(e.target.value)} placeholder="Trust Wallet Vault" /></div>
                  <div className="row">
                    <button type="button" className="btn btn-primary" onClick={addWatched} disabled={portfolioLoading}>{portfolioLoading ? "Querying RPC..." : "Add & Fetch Live Balances"}</button>
                    <button type="button" className="btn" onClick={() => { setNewWatchAddr("0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045"); setNewWatchLabel("Vitalik Public"); }}>Fill Public Address</button>
                  </div>
                </section>
                <section className="card">
                  <h2 className="card-title"><span>Detected Browser Extensions (EIP-6963)</span><span className="badge">{discoveredProviders.length} Active</span></h2>
                  {discoveredProviders.length === 0 ? <p className="muted" style={{ margin: 0 }}>Open <span className="mono">http://127.0.0.1:3012/app</span> in Chrome/Brave with Trust Wallet or MetaMask enabled for live browser signing.</p> : (
                    <div className="nav-list">{discoveredProviders.map((dp) => <button key={dp.info.uuid} type="button" className="wallet-btn" onClick={async () => { try { const a = (await dp.provider.request({ method: "eth_requestAccounts" })) as string[]; if (a?.[0]) { setActiveProvider(dp.provider); setActiveAddress(a[0]); loadPortfolio(a[0]); } } catch {} }}><strong>{dp.info.name}</strong><span className="pos">Connect</span></button>)}</div>
                  )}
                </section>
              </div>
              <section className="card">
                <h2 className="card-title">Tracked Wallets ({wallets.length}/20)</h2>
                {wallets.length === 0 ? <p className="muted" style={{ margin: 0 }}>No wallets added yet.</p> : (
                  <div className="table-wrap"><table><thead><tr><th>Label</th><th>Address</th><th>Source</th><th>Actions</th></tr></thead><tbody>
                    {wallets.map((w) => (
                      <tr key={w.address}><td><strong>{w.label}</strong></td><td className="mono">{w.address}</td><td><span className="badge">{w.provider}</span></td><td><div className="row"><button type="button" className="btn btn-sm" onClick={() => loadPortfolio(w.address)}>Inspect</button><button type="button" className="btn btn-sm" onClick={() => { navigator.clipboard?.writeText(w.address); notify("Copied."); }}><Copy size={13} /></button><button type="button" className="btn btn-sm" onClick={() => setWallets((p) => p.filter((x) => x.address !== w.address))}><Trash2 size={13} /></button></div></td></tr>
                    ))}
                  </tbody></table></div>
                )}
              </section>
            </>
          )}

          {tab === "swap" && (
            <>
              <div className="page-head"><div><h1 className="page-title">Live DEX Swap &amp; Direct Transfer</h1><p className="page-sub">Real KyberSwap Aggregator quotes across 5 chains + real EIP-1193 wallet transfers.</p></div></div>
              <div className="grid-2">
                <section className="card">
                  <h2 className="card-title"><span>KyberSwap Live Quote</span><select className="select" style={{ width: 140, padding: "6px 10px" }} value={swapChain} onChange={(e) => { setSwapChain(e.target.value); setSwapInIdx(0); setSwapOutIdx(1); }}><option value="eth">Ethereum</option><option value="base">Base</option><option value="arb">Arbitrum</option><option value="opt">Optimism</option><option value="pol">Polygon</option></select></h2>
                  <div className="field"><label>Sell</label><div className="row"><input className="input mono" type="number" step="0.1" min="0.001" value={swapAmt} onChange={(e) => setSwapAmt(e.target.value)} /><select className="select" style={{ width: 120 }} value={swapInIdx} onChange={(e) => setSwapInIdx(Number(e.target.value))}>{activeTokens.map((t, i) => <option key={t.symbol} value={i}>{t.symbol}</option>)}</select></div></div>
                  <div className="field"><label>Receive</label><div className="row"><input className="input mono" readOnly value={swapLoading ? "Quoting..." : swapQuote ? `${fromBaseUnits(swapQuote.amountOut, outToken.decimals).toLocaleString(undefined, { maximumFractionDigits: 6 })} ${outToken.symbol}` : "—"} /><select className="select" style={{ width: 120 }} value={swapOutIdx} onChange={(e) => setSwapOutIdx(Number(e.target.value))}>{activeTokens.map((t, i) => <option key={t.symbol} value={i}>{t.symbol}</option>)}</select></div></div>
                  {swapError && <div className="neg">{swapError}</div>}
                  {swapQuote && <div className="card" style={{ padding: 12, background: "var(--bg-input)" }}><div className="row" style={{ justifyContent: "space-between" }}><span className="muted">Output USD</span><strong className="mono">{fmtUsd(swapQuote.amountOutUsd)}</strong></div><div className="row" style={{ justifyContent: "space-between" }}><span className="muted">Gas</span><strong className="mono">${swapQuote.gasUsd.toFixed(2)}</strong></div><div className="row" style={{ justifyContent: "space-between" }}><span className="muted">Routers</span><span className="mono" style={{ fontSize: 12 }}>{swapQuote.exchanges.join(", ") || "KyberSwap"}</span></div></div>}
                  <div className="row"><button type="button" className="btn btn-primary" onClick={fetchSwapQuote} disabled={swapLoading}>Refresh Quote</button><a href={`https://kyberswap.com/swap/${swapQuote?.chain || "ethereum"}`} target="_blank" rel="noopener noreferrer" className="btn">Execute on KyberSwap <ExternalLink size={13} /></a></div>
                </section>
                <section className="card">
                  <h2 className="card-title"><span>Direct Wallet Send (EIP-1193)</span><Send size={15} className="muted" /></h2>
                  <div className="field"><label>Recipient 0x Address</label><input className="input mono" value={sendTo} onChange={(e) => setSendTo(e.target.value)} placeholder="0x..." /></div>
                  <div className="field"><label>Amount (Native ETH / POL)</label><input className="input mono" type="number" step="0.005" min="0.0001" value={sendAmt} onChange={(e) => setSendAmt(e.target.value)} /></div>
                  <button type="button" className="btn btn-primary" onClick={sendRealTx}><Send size={14} /> {activeProvider ? "Sign & Broadcast" : "Connect Wallet to Send"}</button>
                </section>
              </div>
            </>
          )}

          {tab === "nfts" && (
            <>
              <div className="page-head">
                <div><h1 className="page-title">Verified On-Chain NFT Market &amp; Holdings</h1><p className="page-sub">Live verified Ethereum blue-chip collections from CoinGecko + real ERC-721/1155 holdings via Blockscout.</p></div>
                <div className="row">
                  <button type="button" className={`btn ${nftSubTab === "market" ? "btn-primary" : ""}`} onClick={() => setNftSubTab("market")}>Verified Market ({nftCollections.length})</button>
                  <button type="button" className={`btn ${nftSubTab === "wallet" ? "btn-primary" : ""}`} onClick={() => setNftSubTab("wallet")}>Wallet Holdings ({walletNfts.length})</button>
                </div>
              </div>
              {nftSubTab === "market" ? (
                <div className="grid-3">
                  {nftCollections.map((c) => (
                    <article key={c.id} className="nft-card">
                      <div className="nft-thumb-wrap">{c.image ? <img src={c.image} alt={c.name} className="nft-thumb" /> : <div className="nft-thumb" />}<div><strong>{c.name}</strong><div className="muted mono" style={{ fontSize: 12 }}>{c.chain} · {c.symbol}</div></div></div>
                      <div className="nft-body">
                        <div className="row" style={{ justifyContent: "space-between" }}><span className="muted">Floor</span><strong className="mono">{c.floorNative.toFixed(2)} {c.nativeSymbol} ({fmtUsd(c.floorUsd)})</strong></div>
                        <div className="row" style={{ justifyContent: "space-between" }}><span className="muted">24h Volume</span><span className="mono">{fmtUsd(c.volume24hUsd)}</span></div>
                        <div className="row" style={{ justifyContent: "space-between" }}><span className="muted">Owners</span><span className="mono">{c.owners.toLocaleString()}</span></div>
                        <div className="row" style={{ marginTop: 6 }}><button type="button" className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => setSelectedCollection(c)}>Contract</button><a href={c.openseaUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm" style={{ flex: 1 }}>OpenSea <ExternalLink size={12} /></a></div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <section className="card">
                  <h2 className="card-title"><span>Real ERC-721 / 1155 Holdings ({activeAddress ? shortAddr(activeAddress) : "No Wallet"})</span>{!activeAddress && <button type="button" className="btn btn-sm btn-primary" onClick={() => loadPortfolio("0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045")}>Inspect vitalik.eth</button>}</h2>
                  {walletNfts.length === 0 ? <p className="muted" style={{ margin: 0 }}>Connect or inspect a wallet address to list real on-chain NFTs.</p> : (
                    <div className="grid-3">{walletNfts.map((n, i) => <div key={i} className="card" style={{ padding: 14 }}><strong>{n.name}</strong><span className="muted">{n.collection}</span><span className="mono muted" style={{ fontSize: 12 }}>#{n.tokenId}</span></div>)}</div>
                  )}
                </section>
              )}
            </>
          )}

          {tab === "activity" && (
            <>
              <div className="page-head">
                <div><h1 className="page-title">Real On-Chain Activity</h1><p className="page-sub">Live Ethereum &amp; Base transactions via Blockscout v2.</p></div>
                <input className="input" style={{ width: 260 }} value={txSearch} onChange={(e) => setTxSearch(e.target.value)} placeholder="Filter hash or method..." />
              </div>
              <section className="card">
                {filteredTxs.length === 0 ? <div className="row" style={{ justifyContent: "space-between" }}><span className="muted">Load any real 0x wallet to view live on-chain transactions.</span>{!activeAddress && <button type="button" className="btn btn-primary" onClick={() => loadPortfolio("0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045")}>Load vitalik.eth</button>}</div> : (
                  <div className="table-wrap"><table><thead><tr><th>Chain</th><th>Method</th><th>Value</th><th>Tx Hash</th></tr></thead><tbody>
                    {filteredTxs.map((t) => <tr key={t.hash}><td><strong>{t.chain}</strong></td><td className="mono">{t.method}</td><td className="mono">{t.valueEth} ETH</td><td className="mono"><a href={`${t.explorer}/tx/${t.hash}`} target="_blank" rel="noopener noreferrer">{shortAddr(t.hash)} <ExternalLink size={12} /></a></td></tr>)}
                  </tbody></table></div>
                )}
              </section>
            </>
          )}

          {tab === "settings" && (
            <div className="grid-2">
              <section className="card">
                <h2 className="card-title"><span>Live Exchange Design Systems (DeskSanctum)</span><ShieldCheck size={16} className="pos" /></h2>
                <p className="muted" style={{ margin: 0 }}>Switch live between your verified local crypto exchange token systems:</p>
                <div className="row" style={{ flexWrap: "wrap" }}>
                  <button type="button" className={`btn ${ds === "kraken" ? "btn-primary" : ""}`} onClick={() => setDs("kraken")}>Kraken Pro (#7132f5)</button>
                  <button type="button" className={`btn ${ds === "terminal" ? "btn-primary" : ""}`} onClick={() => setDs("terminal")}>Trading Terminal (#38bdf8)</button>
                  <button type="button" className={`btn ${ds === "coinbase" ? "btn-primary" : ""}`} onClick={() => setDs("coinbase")}>Coinbase Light (#0052ff)</button>
                </div>
              </section>
              <section className="card">
                <h2 className="card-title">Live RPC Nodes</h2>
                {chains.map((c) => <div key={c.id} className="row" style={{ justifyContent: "space-between" }}><span>{c.name}</span><span className="pos mono">{c.blockNumber ? `#${c.blockNumber.toLocaleString()} (${c.gasGwei.toFixed(2)} Gwei)` : "Offline"}</span></div>)}
              </section>
            </div>
          )}
        </main>
      </div>

      {walletModalOpen && (
        <div className="modal-backdrop" onClick={() => setWalletModalOpen(false)}>
          <div className="modal-window" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div><h2 style={{ margin: 0, fontSize: 19 }} className="display">Connect External Wallet (20 Providers)</h2><p className="muted" style={{ margin: "4px 0 0", fontSize: 13 }}>Real EIP-6963 / EIP-1193 discovery. Zero fake connections.</p></div>
              <button type="button" className="btn btn-sm" onClick={() => setWalletModalOpen(false)}><X size={15} /></button>
            </div>
            <div className="wallet-grid">
              {TWENTY_WALLETS.map((w) => {
                const det = discoveredProviders.some((p) => p.info.rdns.toLowerCase().includes(w.id) || p.info.name.toLowerCase().includes(w.id));
                return <button key={w.id} type="button" className="wallet-btn" onClick={() => connectRealWallet(w)}><div><strong>{w.name}</strong><div className="muted" style={{ fontSize: 12 }}>{w.family}</div></div><span className={det ? "pos" : "muted"} style={{ fontSize: 12 }}>{det ? <CheckCircle2 size={15} /> : "Open / Install"}</span></button>;
              })}
            </div>
          </div>
        </div>
      )}

      {selectedCollection && (
        <div className="modal-backdrop" onClick={() => setSelectedCollection(null)}>
          <div className="modal-window" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div className="row">{selectedCollection.image && <img src={selectedCollection.image} alt={selectedCollection.name} className="nft-thumb" />}<div><h2 style={{ margin: 0, fontSize: 20 }} className="display">{selectedCollection.name}</h2><span className="muted mono" style={{ fontSize: 12 }}>{selectedCollection.contractAddress}</span></div></div>
              <button type="button" className="btn btn-sm" onClick={() => setSelectedCollection(null)}><X size={15} /></button>
            </div>
            <div className="row">
              <a href={selectedCollection.openseaUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary" style={{ flex: 1 }}>Buy / Sell on OpenSea <ExternalLink size={14} /></a>
              <a href={selectedCollection.blurUrl} target="_blank" rel="noopener noreferrer" className="btn" style={{ flex: 1 }}>Trade on Blur <ExternalLink size={14} /></a>
              <a href={selectedCollection.etherscanUrl} target="_blank" rel="noopener noreferrer" className="btn" style={{ flex: 1 }}>Etherscan <ExternalLink size={14} /></a>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

export default function AetherAppPage() {
  return (
    <Suspense fallback={<div style={{ padding: 32 }}>Loading Aether Crypto OS...</div>}>
      <WalletOSWorkspace />
    </Suspense>
  );
}
