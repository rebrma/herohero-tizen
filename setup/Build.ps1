[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$WidgetPath,
    [Parameter(Mandatory)][string]$OutputDirectory,
    [string]$BuildDirectory = [IO.Path]::GetTempPath()
)

$ErrorActionPreference = 'Stop'
$widget = (Resolve-Path -LiteralPath $WidgetPath).Path
if ((Get-FileHash -LiteralPath $widget -Algorithm SHA256).Hash -ne (Get-Content -LiteralPath (Join-Path $PSScriptRoot '../release-widget.sha256') -Raw).Trim().Split()[0]) {
    throw 'Soubor WGT neodpovídá podepsanému veřejnému vydání 1.7.0.'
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
    $exe = Join-Path $publish 'HeroheroTV-1.7.0-Setup.exe'
    foreach ($lang in @('en','cs')) {
        $report = Join-Path $stage ("self-test-" + $lang + ".txt")
        $check = Start-Process -FilePath $exe -ArgumentList @('--lang',$lang,'--self-test', ('"' + $report + '"')) -WindowStyle Hidden -PassThru -Wait
        if ($check.ExitCode -ne 0) { throw "Installer self-test ($lang) failed. See $report" }
        Get-Content -LiteralPath $report -Encoding UTF8
    }
    [IO.Directory]::CreateDirectory($destination) | Out-Null
    Copy-Item -LiteralPath $exe -Destination (Join-Path $destination 'HeroheroTV-1.7.0-Setup.exe') -Force
    Get-FileHash -LiteralPath (Join-Path $destination 'HeroheroTV-1.7.0-Setup.exe') -Algorithm SHA256
} finally {
    Pop-Location
}


