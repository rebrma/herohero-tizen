#requires -Version 5.1
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$SigningDirectory,
    [Parameter(Mandatory)][string]$OutputFile,
    [string]$CliArchive
)
$ErrorActionPreference = 'Stop'
$root = (Get-Item -LiteralPath (Split-Path -Parent $PSScriptRoot)).FullName
$app = Join-Path $root 'app'
$archiveHash = '286FC1FCD3C82A3F39A0CFF90C5699818300ADD981BBC44B77E2D1A04289B351'
$url = 'https://github.com/Apps2Samsung/Apps2Samsung/releases/download/v3.3.1/Apps2Samsung.Cli-v3.3.1-win-x64.zip'
$state = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($SigningDirectory)
$target = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputFile)
# The private release signer must stay out of public sources and build artifacts.
if (($state.TrimEnd('\')+'\').StartsWith($root.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase) -or
    $target.StartsWith($state.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase)) {
    throw 'Uložte podpisový profil mimo zdrojový projekt i distribuovaný balíček.'
}
if ([IO.Path]::GetExtension($target) -ne '.wgt') { throw 'Výstupní soubor musí mít příponu .wgt.' }
$tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\')
$stage = Join-Path $tempRoot ('HeroheroPublic-' + [Guid]::NewGuid().ToString('N'))
[IO.Directory]::CreateDirectory($stage) | Out-Null
try {
    if (!$CliArchive) {
        $CliArchive = Join-Path $stage 'cli.zip'
        & curl.exe -fsSL --retry 2 -o $CliArchive $url
        if ($LASTEXITCODE) { throw 'Stažení Apps2Samsung CLI selhalo.' }
    }
    $archive = (Resolve-Path -LiteralPath $CliArchive).Path
    if ((Get-FileHash -LiteralPath $archive).Hash -ne $archiveHash) { throw 'Nesouhlasí SHA-256 Apps2Samsung CLI.' }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $tool = Join-Path $stage 'tool'
    [IO.Compression.ZipFile]::ExtractToDirectory($archive,$tool)
    $cli = @(Get-ChildItem -LiteralPath $tool -Recurse -Filter 'apps2samsung-cli.exe' -File)
    if ($cli.Count -ne 1) { throw 'Chybí Apps2Samsung CLI.' }
    $sourceZip = Join-Path $stage 'unsigned.wgt'
    $signed = Join-Path $stage 'signed.wgt'
    $files = @(Get-Content -LiteralPath (Join-Path $root 'app-files.txt') -Encoding UTF8)
    $expected = @{}
    $zip = [IO.Compression.ZipFile]::Open($sourceZip,'Create')
    try {
        foreach ($name in $files) {
            if ($name -notmatch '^(?:vendor/)?[a-zA-Z0-9][a-zA-Z0-9._-]+$' -or $expected.ContainsKey($name)) { throw "Neplatná cesta $name" }
            $file = Join-Path $app $name
            $expected[$name] = (Get-FileHash -LiteralPath $file).Hash
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$file,$name) | Out-Null
        }
    } finally { $zip.Dispose() }
    & $cli[0].FullName sign $sourceZip -o $signed --tizen-cert public --tizen-chain legacy --data-dir $state
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $signed -PathType Leaf)) { throw 'Podpis veřejného balíčku selhal.' }
    $check = [IO.Compression.ZipFile]::OpenRead($signed)
    try {
        if ($check.Entries.Count -ne $expected.Count + 2) { throw 'Neočekávaný počet souborů ve WGT.' }
        foreach ($name in $expected.Keys) {
            $entry = $check.GetEntry($name)
            if (!$entry) { throw "Balíčku chybí $name" }
            $stream = $entry.Open()
            try { $actual = (Get-FileHash -InputStream $stream).Hash } finally { $stream.Dispose() }
            if ($actual -ne $expected[$name]) { throw "Neshoda obsahu $name" }
        }
        foreach ($name in 'author-signature.xml','signature1.xml') {
            if (!$check.GetEntry($name) -or !$check.GetEntry($name).Length) { throw "Chybí $name" }
        }
    } finally { $check.Dispose() }
    [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target)) | Out-Null
    [IO.File]::Copy($signed,$target,$true)
    Get-FileHash -LiteralPath $target
} finally {
    if ((Test-Path -LiteralPath $stage) -and [IO.Path]::GetDirectoryName((Resolve-Path -LiteralPath $stage).Path) -eq $tempRoot) {
        Remove-Item -LiteralPath $stage -Recurse -Force
    }
}
