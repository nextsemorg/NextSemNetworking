param(
  [string]$TvIp = "192.168.29.197"
)

Write-Host "Connecting to Android TV / Mi Box at ${TvIp}:5555..." -ForegroundColor Cyan
adb connect "${TvIp}:5555"

$devices = adb devices | Select-String "${TvIp}:5555\s+device"
if (-not $devices) {
  Write-Host "`n[!] TV not connected via ADB yet." -ForegroundColor Yellow
  Write-Host "On your Mi Box / Android TV:" -ForegroundColor White
  Write-Host "  1. Settings -> Device Preferences -> About -> Click 'Build' 7 times"
  Write-Host "  2. Settings -> Device Preferences -> Developer options -> Turn ON 'USB debugging' (and 'Network debugging' if shown)"
  Write-Host "  3. Accept 'Allow USB debugging' popup on TV screen"
  exit 1
}

Write-Host "Connected! Speeding up animations & trimming caches..." -ForegroundColor Green
adb -s "${TvIp}:5555" shell settings put global window_animation_scale 0.5
adb -s "${TvIp}:5555" shell settings put global transition_animation_scale 0.5
adb -s "${TvIp}:5555" shell settings put global animator_duration_scale 0.5
adb -s "${TvIp}:5555" shell pm trim-caches 2G

Write-Host "Done! Animations set to 0.5x and caches trimmed." -ForegroundColor Green
