#requires -Version 5.1
[CmdletBinding()]
param([string]$Tv, [switch]$PrepareOnly)
$ErrorActionPreference = 'Stop'
$packageFiles = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'app-files.txt')
$version = 'v3.3.1'
$asset = "Apps2Samsung.Cli-$version-win-x64.zip"
$expectedHash = '286FC1FCD3C82A3F39A0CFF90C5699818300ADD981BBC44B77E2D1A04289B351'
$assetUrl = "https://github.com/Apps2Samsung/Apps2Samsung/releases/download/$version/$asset"
$tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
$stage = Join-Path $tempRoot ('HeroheroTV-' + [Guid]::NewGuid().ToString('N'))

try {
    if (-not [Environment]::Is64BitOperatingSystem) { throw 'Tento instalator vyzaduje 64bitovy Windows.' }
    if (!$PrepareOnly) {
        if (!$Tv) { $Tv = Read-Host 'Zadej IPv4 adresu sve Samsung TV' }
        $ip = $null
        if ($Tv -notmatch '^\d{1,3}(\.\d{1,3}){3}$' -or ![Net.IPAddress]::TryParse($Tv,[ref]$ip) -or $ip.ToString() -ne $Tv) {
            throw 'Ocekavana je IPv4 adresa v obvyklem teckovanem tvaru.'
        }
    }
    New-Item -ItemType Directory -Path $stage | Out-Null
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $wgt = Join-Path $stage 'HeroheroTV.wgt'
    $app = Join-Path $PSScriptRoot 'app'
    $archive = [IO.Compression.ZipFile]::Open($wgt,'Create')
    try {
        foreach ($name in $packageFiles) {
            if ($name -notmatch '^(?:vendor/)?[a-zA-Z0-9][a-zA-Z0-9._-]+$') { throw 'Neplatna cesta v app-files.txt.' }
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,(Join-Path $app $name),$name) | Out-Null
        }
    } finally { $archive.Dispose() }

    $download = Join-Path $stage $asset
    Write-Host "Stahuji oficialni Apps2Samsung CLI $version..."
    & curl.exe --fail --silent --show-error --location --retry 2 --output $download $assetUrl
    if ($LASTEXITCODE -ne 0) { throw 'Stazeni Apps2Samsung selhalo.' }
    if ((Get-FileHash -LiteralPath $download -Algorithm SHA256).Hash -ne $expectedHash) {
        throw 'Kontrolni soucet stazeneho souboru nesouhlasi s vydanim Apps2Samsung.'
    }
    $tool = Join-Path $stage 'tool'
    [IO.Compression.ZipFile]::ExtractToDirectory($download,$tool)
    $cli = @(Get-ChildItem -LiteralPath $tool -Recurse -File -Filter 'apps2samsung-cli.exe')
    if ($cli.Count -ne 1) { throw 'V archivu se nepodarilo najit Apps2Samsung CLI.' }
    if ($PrepareOnly) {
        & $cli[0].FullName --version
        if ($LASTEXITCODE -ne 0) { throw 'Apps2Samsung se nepodarilo spustit.' }
        Write-Host 'Balicek je pripraven a instalator overen.'
    } else {
        Write-Host 'Pri prvni instalaci muze Samsung otevrit prihlaseni v prohlizeci. K Herohero se prihlasis az v aplikaci na TV.'
        & $cli[0].FullName install $wgt --tv $Tv --samsung-cert --launch
        if ($LASTEXITCODE -ne 0) { throw "Apps2Samsung ukoncilo instalaci s kodem $LASTEXITCODE." }
    }
} finally {
    $resolved = [IO.Path]::GetFullPath($stage)
    if ([IO.Path]::GetDirectoryName($resolved) -eq $tempRoot.TrimEnd('\') -and
        [IO.Path]::GetFileName($resolved) -match '^HeroheroTV-[0-9a-f]{32}$' -and (Test-Path -LiteralPath $resolved)) {
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
