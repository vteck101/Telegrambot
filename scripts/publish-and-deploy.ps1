# Publish to GitHub and deploy to VPS
#
# Prerequisites:
#   1. GitHub CLI: winget install GitHub.cli
#   2. gh auth login   (one-time)
#   3. ssh dvn works from this machine
#
# Usage (PowerShell, from repo root):
#   .\scripts\publish-and-deploy.ps1

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

$gh = "C:\Program Files\GitHub CLI\gh.exe"
if (-not (Test-Path $gh)) { $gh = "gh" }

Write-Host "==> Checking GitHub auth"
& $gh auth status
if ($LASTEXITCODE -ne 0) {
  Write-Host "Run: gh auth login"
  exit 1
}

Write-Host "==> Creating GitHub repo (if needed)"
& $gh repo view vteck101/Telegrambot 2>$null
if ($LASTEXITCODE -ne 0) {
  & $gh repo create Telegrambot --public --source . --remote origin --push
} else {
  git push -u origin main
}

Write-Host "==> Deploying to VPS"
$deployScript = @'
set -euo pipefail
if [ ! -d ~/telegrambot ]; then
  git clone https://github.com/vteck101/Telegrambot.git ~/telegrambot
fi
cd ~/telegrambot
git pull origin main
if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created ~/telegrambot/.env — edit TELEGRAM_BOT_TOKEN and POSTGRES_PASSWORD, then re-run deploy."
  exit 1
fi
chmod +x scripts/deploy-vps.sh
./scripts/deploy-vps.sh
'@

$deployScript | ssh dvn bash

Write-Host "Done. Open https://tg.dvn.nagapoollay.com/api/health"
