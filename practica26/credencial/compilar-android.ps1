param(
  [string]$JavaHome = 'C:\Program Files\Android\Android Studio\jbr',
  [string]$AndroidHome = 'C:\Users\karlo\AppData\Local\Android\Sdk'
)

$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath (Join-Path $JavaHome 'bin/java.exe'))) {
  throw 'No se encontró Java. Indica -JavaHome con la carpeta de tu JDK.'
}
if (-not (Test-Path -LiteralPath (Join-Path $AndroidHome 'platform-tools/adb.exe'))) {
  throw 'No se encontró Android SDK. Indica -AndroidHome con su carpeta.'
}
$env:JAVA_HOME = $JavaHome
$env:ANDROID_HOME = $AndroidHome
$env:PATH = "$JavaHome\bin;$env:PATH"
Push-Location $PSScriptRoot
try {
  & npm.cmd run build
  if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación de Angular.' }
  if (-not (Test-Path -LiteralPath 'android')) {
    & npx.cmd cap add android
    if ($LASTEXITCODE -ne 0) { throw 'Falló la generación de Android.' }
  }
  & npx.cmd cap sync android
  if ($LASTEXITCODE -ne 0) { throw 'Falló la sincronización de Capacitor.' }
  Push-Location 'android'
  try {
    & .\gradlew.bat assembleDebug --max-workers=2 --console=plain
    if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación del APK.' }
  } finally {
    Pop-Location
  }
  $outputRoot = Join-Path (Split-Path $PSScriptRoot -Parent) 'entregables'
  New-Item -ItemType Directory -Path $outputRoot -Force | Out-Null
  $destination = Join-Path $outputRoot 'Mi-Credencial-P26.apk'
  Copy-Item -LiteralPath 'android/app/build/outputs/apk/debug/app-debug.apk' -Destination $destination -Force
  Write-Output "APK listo: $destination"
} finally {
  Pop-Location
}
