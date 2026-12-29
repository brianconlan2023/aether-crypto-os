param(
  [string]$Token = $env:COOLIFY_API_TOKEN,
  [string]$CoolifyUrl = "https://panel.wallverse.live",
  [string]$Domain = "https://aether-crypto-os.204.168.138.61.sslip.io",
  [string]$Repo = "https://github.com/brianconlan2023/aether-crypto-os",
  [string]$Branch = "main",
  [string]$ServerUuid = "um4fjsk7gcns5lfnspu73pcc",
  [string]$DestinationUuid = "vp78axmfvzoquukxthw4eso6",
  [string]$ProjectUuid = "gxqvfrzakjztq4hdxnw0nkcv"
)

if (-not $Token -and (Test-Path ".env.local")) {
  $line = Select-String -Path ".env.local" -Pattern '^COOLIFY_API_TOKEN=(.+)$' | Select-Object -First 1
  if ($line) { $Token = $line.Matches.Groups[1].Value.Trim().Trim('"').Trim("'") }
}
if (-not $Token) {
  Write-Error "COOLIFY_API_TOKEN is required (pass -Token or set in .env.local)."
  exit 1
}

$headers = @{ Authorization = "Bearer $Token"; Accept = "application/json"; "Content-Type" = "application/json" }
$apps = Invoke-RestMethod -Uri "$CoolifyUrl/api/v1/applications" -Headers $headers -TimeoutSec 12
$existing = $apps | Where-Object { $_.name -eq "aether-crypto-os" -or $_.git_repository -like "*aether-crypto-os*" } | Select-Object -First 1

if (-not $existing) {
  $body = @{
    project_uuid = $ProjectUuid
    server_uuid = $ServerUuid
    environment_name = "production"
    git_repository = $Repo
    git_branch = $Branch
    build_pack = "dockerfile"
    ports_exposes = "3000"
    name = "aether-crypto-os"
    domains = $Domain
    instant_deploy = $true
  } | ConvertTo-Json
  $created = Invoke-RestMethod -Method Post -Uri "$CoolifyUrl/api/v1/applications/public" -Headers $headers -Body $body -TimeoutSec 15
  Write-Host "CREATED & DEPLOYING: uuid=$($created.uuid) | url=$Domain"
} else {
  $dep = Invoke-RestMethod -Method Get -Uri "$CoolifyUrl/api/v1/deploy?uuid=$($existing.uuid)&force=true" -Headers $headers -TimeoutSec 15
  Write-Host "REDEPLOY TRIGGERED: uuid=$($existing.uuid) | url=$Domain"
}
