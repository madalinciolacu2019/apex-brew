$ErrorActionPreference = 'Stop'

$adbCmd = Get-Command adb -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source
if (-not $adbCmd) {
  $sdkAdb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'
  if (Test-Path $sdkAdb) {
    $adbCmd = $sdkAdb
  }
}

if (-not $adbCmd) {
  Write-Host 'Android Debug Bridge (adb) was not found.' -ForegroundColor Red
  Write-Host 'Install Android Studio Platform Tools or use npm run phone:https for wireless installation.'
  exit 1
}

Write-Host 'Checking connected Android smartphones via ADB...' -ForegroundColor Cyan
$devicesOutput = & $adbCmd devices
$connected = $devicesOutput | Select-String -Pattern '\tdevice$'

if (-not $connected) {
  Write-Host ''
  Write-Host 'No authorized Android phone detected over USB.' -ForegroundColor Yellow
  Write-Host 'To connect your Android phone via USB:'
  Write-Host '  1. On your phone: Settings -> About phone -> tap "Build number" 7 times.'
  Write-Host '  2. Settings -> Developer options -> enable "USB debugging".'
  Write-Host '  3. Plug your phone into this PC with a USB cable and tap "Allow" on the phone prompt.'
  Write-Host '  4. Re-run: npm run phone:usb'
  Write-Host ''
  Write-Host 'Prefer wireless installation without a USB cable? Run: npm run phone:https'
  exit 1
}

& $adbCmd reverse tcp:5173 tcp:5173
Write-Host ''
Write-Host 'SUCCESS: Port 5173 forwarded over USB to your Android phone!' -ForegroundColor Green
Write-Host '1. Open Google Chrome on your Android smartphone.'
Write-Host '2. Go to: http://localhost:5173'
Write-Host '3. Tap "Install" (or Chrome menu -> Install app -> Add to Home screen).'
