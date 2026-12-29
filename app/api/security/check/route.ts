import { NextRequest, NextResponse } from "next/server";

const ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;

const RISK_FIELDS = [
  "phishing_activities",
  "blackmail_activities",
  "stealing_attack",
  "fake_kyc",
  "malicious_mining_activities",
  "darkweb_transactions",
  "cybercrime",
  "money_laundering",
  "financial_crime",
  "blacklist_doubt",
  "honeypot_related_address",
  "sanctioned",
] as const;

export async function GET(request: NextRequest) {
  const address = (request.nextUrl.searchParams.get("address") ?? "").trim();
  const chainId = request.nextUrl.searchParams.get("chainId") ?? "1";

  if (!ADDRESS_RE.test(address)) {
    return NextResponse.json({ error: "Enter a valid 0x EVM address (42 characters)." }, { status: 400 });
  }

  const [goPlusRes, codeRes] = await Promise.all([
    fetch(`https://api.gopluslabs.io/api/v1/address_security/${address}?chain_id=${encodeURIComponent(chainId)}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetch("https://ethereum-rpc.publicnode.com", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getCode", params: [address, "latest"] }),
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);

  const gpResult = ((goPlusRes as { result?: Record<string, string> } | null)?.result) ?? {};
  const flags: string[] = [];
  for (const field of RISK_FIELDS) {
    if (gpResult[field] === "1") {
      flags.push(field.replaceAll("_", " "));
    }
  }

  const bytecode = ((codeRes as { result?: string } | null)?.result) ?? "0x";
  const isContract = bytecode.length > 2;
  const riskLevel = flags.length > 0 ? "HIGH_RISK" : "CLEAN";

  return NextResponse.json({
    address,
    chainId,
    source: "goplus-security-api + ethereum-rpc",
    accountType: isContract ? "Smart Contract" : "EOA Wallet",
    bytecodeBytes: Math.max(0, (bytecode.length - 2) / 2),
    riskLevel,
    flaggedRisks: flags,
    dataSource: gpResult.data_source ?? "GoPlus Live",
    checkedAt: new Date().toISOString(),
  });
}
