[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$WidgetPath,
    [Parameter(Mandatory)][string]$OutputDirectory,
    [string]$BuildDirectory = [IO.Path]::GetTempPath()
)

$ErrorActionPreference = 'Stop'
$widget = (Resolve-Path -LiteralPath $WidgetPath).Path
if ((Get-FileHash -LiteralPath $widget -Algorithm SHA256).Hash -ne '3A15A5A48DDFE6AFD9AEB3A50670A07DDD4536D102537ABACB3F856939A01573') {
    throw 'Soubor WGT neodpovídá podepsanému veřejnému vydání 1.6.2.'
}
$destination = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputDirectory)
$base = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($BuildDirectory)
$stage = Join-Path $base ('HeroheroSetup-' + [Guid]::NewGuid().ToString('N'))
[IO.Directory]::CreateDirectory($stage) | Out-Null
$project = 'HeroheroTV.Setup.csproj'
$runtime = '10.0.15'
Push-Location $PSScriptRoot
try {
    $paths = @("-p:BaseIntermediateOutputPath=$stage/obj/", "-p:BaseOutputPath=$stage/bin/")
    & dotnet restore $project @paths --locked-mode --source https://api.nuget.org/v3/index.json
    if ($LASTEXITCODE) { throw 'NuGet restore selhal.' }
    $packages = (& dotnet msbuild $project @paths -getProperty:NuGetPackageRoot).Trim()
    if ($LASTEXITCODE -or !(Test-Path -LiteralPath $packages)) { throw 'Chybí úložiště NuGet.' }
    $publish = Join-Path $stage 'publish'
    $argsPublish = @('publish', $project, '--no-restore', '-c', 'Release', '-o', $publish, "-p:WidgetPath=$widget",
        "-p:RuntimeNoticesDir=$packages/microsoft.netcore.app.runtime.win-x64/$runtime",
        "-p:DesktopRuntimeDir=$packages/microsoft.windowsdesktop.app.runtime.win-x64/$runtime",
        "-p:XmlLibraryDir=$packages/system.security.cryptography.xml/$runtime")
    & dotnet @argsPublish @paths
    if ($LASTEXITCODE) { throw 'Sestavení instalátoru selhalo.' }
    $exe = Join-Path $publish 'HeroheroTV-1.6.2-Setup.exe'
    $report = Join-Path $stage 'self-test.txt'
    $check = Start-Process -FilePath $exe -ArgumentList @('--self-test', ('"' + $report + '"')) -WindowStyle Hidden -PassThru -Wait
    if ($check.ExitCode -ne 0) { throw "Samokontrola instalátoru selhala. Výsledek je v $report" }
    [IO.Directory]::CreateDirectory($destination) | Out-Null
    Copy-Item -LiteralPath $exe -Destination (Join-Path $destination 'HeroheroTV-1.6.2-Setup.exe') -Force
    Get-Content -LiteralPath $report
    Get-FileHash -LiteralPath (Join-Path $destination 'HeroheroTV-1.6.2-Setup.exe') -Algorithm SHA256
} finally {
    Pop-Location
}
