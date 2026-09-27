$ErrorActionPreference = "Stop"
$adb = "adb"
$apk = "C:\Users\MPEZ\.beast-workspace\chain\android\app\build\outputs\apk\debug\app-debug.apk"
$component = "com.beast.agent/.BeastDeviceAdminReceiver"

Write-Host "Checking ADB device..."
$devices = & $adb devices
if (($devices -join "\n") -notmatch "(?m)^\S+\s+device$") {
    throw "No authorized ADB device found. Enable USB debugging, connect the managed test device, and authorize this PC."
}

Write-Host "Installing Beast Agent..."
& $adb install -r $apk
if ($LASTEXITCODE -ne 0) { throw "APK installation failed." }

Write-Host "Setting Beast as Device Owner..."
& $adb shell dpm set-device-owner $component
if ($LASTEXITCODE -ne 0) {
    throw "Device Owner provisioning failed. Android normally requires a fresh/unprovisioned test device for this step."
}

Write-Host "Verifying Device Owner..."
& $adb shell dumpsys device_policy | Select-String -Pattern "Device Owner|com.beast.agent"
Write-Host "Beast Device Owner provisioning complete."