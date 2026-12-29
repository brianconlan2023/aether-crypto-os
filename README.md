# Aether Crypto OS

Standalone Bitcoin, Multi-Wallet Exchange & Verified NFT Operating System built with Next.js 16, React 19, and TypeScript.

## Live Features (Zero Mock Data)
- **Bitcoin & Crypto Landing Page (`/`):** Live CoinGecko BTC/ETH/SOL/BNB ticker, live Ethereum Gas Gwei, real KyberSwap DEX quote widget, and 1-click live switching between **Kraken Pro**, **Trading Terminal**, and **Coinbase Light** design systems.
- **Multi-Window Wallet OS (`/app`):** 6 dedicated workspace windows (`Overview`, `Wallets 0/20`, `Swap & Send`, `NFT Market & Holdings`, `On-Chain Activity`, `Design System & Nodes`).
- **20 External Wallet Providers:** Real EIP-6963 / EIP-1193 discovery (Trust Wallet, MetaMask, Coinbase, Phantom, Rabby, Rainbow, OKX, Brave, Ledger, Safe, Exodus, Bitget, Zerion, Uniswap, Argent, Backpack, Solflare, Binance Web3, Keplr, WalletConnect) plus real 5-chain JSON-RPC address inspection (`Ethereum`, `Base`, `Arbitrum`, `Optimism`, `Polygon`).
- **Live DEX & NFT APIs:** `/api/market/prices` (CoinGecko), `/api/rpc/portfolio` (5-chain public JSON-RPC + Blockscout v2), `/api/swap/quote` (KyberSwap Aggregator), `/api/nft/markets` (verified blue-chip collections), `/api/health`.

## Coolify + Hetzner Deployment
See `DEPLOY-COOLIFY.md` and `scripts/deploy-coolify.ps1`.
