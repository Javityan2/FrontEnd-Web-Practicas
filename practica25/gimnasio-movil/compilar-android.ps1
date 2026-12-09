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
$projectRoot = $PSScriptRoot
$outputRoot = Join-Path (Split-Path $projectRoot -Parent) 'entregables'
New-Item -ItemType Directory -Path $outputRoot -Force | Out-Null

Push-Location $projectRoot
try {
  & npm.cmd run typecheck
  if ($LASTEXITCODE -ne 0) { throw 'Falló la revisión de TypeScript.' }
  & npx.cmd expo prebuild --platform android --no-install
  if ($LASTEXITCODE -ne 0) { throw 'Falló la generación de Android.' }
  Push-Location (Join-Path $projectRoot 'android')
  try {
    & .\gradlew.bat assembleRelease --max-workers=2 --console=plain
    if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación del APK.' }
  } finally {
    Pop-Location
  }
  $apk = Join-Path $projectRoot 'android/app/build/outputs/apk/release/app-release.apk'
  $destination = Join-Path $outputRoot 'Gimnasio-Titanes-P25.apk'
  Copy-Item -LiteralPath $apk -Destination $destination -Force
  Write-Output "APK listo: $destination"
} finally {
  Pop-Location
}
