# Aether Crypto OS — Coolify + Hetzner Deployment Guide

- **Coolify Panel:** `https://panel.wallverse.live`
- **Hetzner Server:** `204.168.138.61` (Server UUID: `um4fjsk7gcns5lfnspu73pcc`, Destination UUID: `vp78axmfvzoquukxthw4eso6`)
- **GitHub Repository:** `https://github.com/brianconlan2023/aether-crypto-os` (`main`)
- **Build Pack:** `Dockerfile`
- **Container Port:** `3000`
- **Healthcheck Path:** `/api/health`
- **Target HTTPS URL:** `https://aether-crypto-os.204.168.138.61.sslip.io`

## Automated Deploy via PowerShell
Set `COOLIFY_API_TOKEN` in `.env.local` (or pass `-Token "<token>"`) and run:
```powershell
.\scripts\deploy-coolify.ps1
```
