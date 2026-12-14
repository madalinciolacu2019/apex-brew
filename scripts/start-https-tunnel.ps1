$ErrorActionPreference = 'Stop'

Write-Host '=======================================================' -ForegroundColor Cyan
Write-Host '  Coffee x F1 — Wireless Smartphone HTTPS Tunnel'
Write-Host '=======================================================' -ForegroundColor Cyan
Write-Host 'Make sure the Coffee x F1 server is already running on port 5173'
Write-Host '(npm.cmd run pwa:publish or npm.cmd run start:phone) in another terminal.'
Write-Host ''

$cloudflared = Get-Command cloudflared -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source
if (-not $cloudflared) {
  foreach ($candidate in @(
    (Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links\cloudflared.exe'),
    'C:\Program Files (x86)\cloudflared\cloudflared.exe',
    'C:\Program Files\cloudflared\cloudflared.exe'
  )) {
    if (Test-Path $candidate) {
      $cloudflared = $candidate
      break
    }
  }
}

if ($cloudflared) {
  Write-Host "Starting Cloudflare Quick Tunnel to http://127.0.0.1:5173 using $cloudflared ..." -ForegroundColor Green
  Write-Host 'Open the printed https://*.trycloudflare.com URL in Chrome on your phone!' -ForegroundColor Yellow
  & $cloudflared tunnel --url http://127.0.0.1:5173
  exit $LASTEXITCODE
}

$sshCmd = Get-Command ssh -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source
if ($sshCmd) {
  Write-Host 'Starting built-in SSH HTTPS tunnel (localhost.run) to http://127.0.0.1:5173 ...' -ForegroundColor Green
  Write-Host 'Wait a few seconds, then open the printed https://*.lhr.life URL on your phone!' -ForegroundColor Yellow
  & $sshCmd -T -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30 -R 80:127.0.0.1:5173 nokey@localhost.run
  exit $LASTEXITCODE
}

Write-Host 'Neither cloudflared nor ssh was found to open an HTTPS tunnel.' -ForegroundColor Red
exit 1
