[CmdletBinding()]
param(
    [string]$Tv,
    [string]$Profile,
    [string]$TizenCli = $env:TIZEN_CLI,
    [string]$Sdb = $env:TIZEN_SDB,
    [string]$OutputFolder = (Join-Path $PSScriptRoot 'dist'),
    [switch]$BuildOnly,
    [ValidateSet('en','cs')][string]$Language = $(if ([Globalization.CultureInfo]::CurrentUICulture.TwoLetterISOLanguageName -in 'cs','sk') {'cs'} else {'en'})
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'setup-tools/Language.ps1')
$appId = 'HhPrivTv01.Viewer'
$packageId = 'HhPrivTv01'
$src = Join-Path $PSScriptRoot 'app'
$sdkRoots = @($env:TIZEN_STUDIO, $env:TIZEN_SDK, $env:TIZEN_STUDIO_HOME,
              "$env:SystemDrive\tizen-studio", "$env:SystemDrive\tizen-cli")
function Find-Tool($explicit, $names, $paths) {
    if ($explicit) {
        if (Test-Path -LiteralPath $explicit -PathType Leaf) { return (Resolve-Path -LiteralPath $explicit).Path }
        $command = Get-Command $explicit -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($command) { return $command.Source }
        throw (Get-SetupText "File not found: $explicit" "Soubor se nepodařilo najít: $explicit")
    }
    foreach ($name in $names) {
        $command = Get-Command $name -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($command) { return $command.Source }
    }
    foreach ($root in $sdkRoots) {
        if (!$root) { continue }
        foreach ($path in $paths) {
            $tool = Join-Path $root $path
            if (Test-Path -LiteralPath $tool -PathType Leaf) { return $tool }
        }
    }
    throw (Get-SetupText "Specify the path to $($names[0]) using -TizenCli or -Sdb." "Doplňte cestu k nástroji $($names[0]) pomocí parametru -TizenCli nebo -Sdb.")
}
function Invoke-Tool($tool, [string[]]$arguments) {
    # The Tizen utilities can write progress to stderr while returning success.
    $ErrorActionPreference = 'Continue'
    $lines = @(& $tool @arguments 2>&1 | ForEach-Object { "$_" })
    $code = $LASTEXITCODE
    $message = $lines -join [Environment]::NewLine
    if ($code -ne 0 -or $message -match '(?im)^\s*(error:|failed to|\[fail\]|an error occurred)') {
        throw (Get-SetupText "$([IO.Path]::GetFileName($tool)) $($arguments[0]) failed ($code).$([Environment]::NewLine)$message" "$([IO.Path]::GetFileName($tool)) $($arguments[0]) selhal ($code).$([Environment]::NewLine)$message")
    }
    return $message
}
function Read-Version([xml]$xml) {
    $ns = [Xml.XmlNamespaceManager]::new($xml.NameTable)
    $ns.AddNamespace('w','http://www.w3.org/ns/widgets')
    $ns.AddNamespace('t','http://tizen.org/ns/widgets')
    $app = $xml.SelectSingleNode('/w:widget/t:application',$ns)
    $targetProfile = $xml.SelectSingleNode('/w:widget/t:profile',$ns)
    $content = $xml.SelectSingleNode('/w:widget/w:content',$ns)
    if (!$app -or $app.id -cne $appId -or $app.package -cne $packageId -or
        $targetProfile.name -ne 'tv-samsung' -or $content.src -cne 'index.html') {
        throw (Get-SetupText 'The manifest does not describe the Herohero TV app for Samsung.' 'Manifest neodpovídá aplikaci Herohero TV pro Samsung.')
    }
    $version = $xml.DocumentElement.GetAttribute('version')
    if ($version -notmatch '^\d+\.\d+\.\d+$') { throw (Get-SetupText 'Invalid application version.' 'Neplatná verze aplikace.') }
    return $version
}

$cli = Find-Tool $TizenCli @('tizen.bat','tizen.exe') @('tools/ide/bin/tizen.bat','data/tools/ide/bin/tizen.bat')
$manifest = [xml](Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $src 'config.xml'))
$version = Read-Version $manifest
if (!$Profile) {
    Write-Host (Invoke-Tool $cli @('security-profiles','list'))
    $Profile = Read-Host (Get-SetupText 'Name of your local Samsung signing profile' 'Název místního podpisového profilu Samsung')
}
if ([string]::IsNullOrWhiteSpace($Profile) -or $Profile -match '[&|<>^%!()\x22\r\n]') {
    throw (Get-SetupText 'Enter a signing profile name without shell control characters.' 'Zadejte název podpisového profilu bez řídicích znaků příkazového řádku.')
}
if (!$BuildOnly) {
    $bridge = Find-Tool $Sdb @('sdb.exe') @('tools/sdb.exe','data/tools/sdb.exe')
    if (!$Tv) { $Tv = Read-Host (Get-SetupText 'TV IPv4 address in Developer mode (optional port)' 'IP adresa TV v režimu vývojáře (volitelně s portem)') }
    if ($Tv.Trim() -notmatch '^(?<ip>\d{1,3}(?:\.\d{1,3}){3})(?::(?<port>\d{1,5}))?$') { throw (Get-SetupText 'Invalid TV address.' 'Neplatná adresa TV.') }
    $ipText = $Matches.ip
    $port = if ($Matches.port) { [int]$Matches.port } else { 26101 }
    if (($ipText.Split('.') | Where-Object { [int]$_ -gt 255 -or ($_ -match '^0\d') }) -or
        $port -lt 1 -or $port -gt 65535) { throw (Get-SetupText 'Invalid TV IPv4 address or port.' 'Neplatná IPv4 adresa nebo port TV.') }
    $serial = "${ipText}:$port"
}
$outputDir = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputFolder)
$sourcePath = [IO.Path]::GetFullPath($src).TrimEnd('\') + '\'
if (($outputDir.TrimEnd('\') + '\').StartsWith($sourcePath, [StringComparison]::OrdinalIgnoreCase)) {
    throw (Get-SetupText 'Choose an output folder outside the app source directory.' 'Výstupní složka musí být mimo zdrojovou složku app.')
}
$stageRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
$stage = Join-Path $stageRoot ('HeroheroTV-' + [Guid]::NewGuid().ToString('N'))
$stagedWgt = $null
try {
    [IO.Directory]::CreateDirectory($stage) | Out-Null
    $entries = @(Get-Content -LiteralPath (Join-Path $PSScriptRoot 'app-files.txt') -Encoding UTF8)
    if (!$entries.Count) { throw (Get-SetupText 'The app-files.txt list is empty.' 'Seznam souborů app-files.txt je prázdný.') }
    foreach ($entry in $entries) {
        # The portable installer accepts these exact relative names as well.
        if ($entry -notmatch '^(?:vendor/)?[a-zA-Z0-9][a-zA-Z0-9._-]+$') {
            throw (Get-SetupText "Invalid path in app-files.txt: $entry" "Neplatná cesta v app-files.txt: $entry")
        }
        $inputFile = Join-Path $src $entry
        if (!(Test-Path -LiteralPath $inputFile -PathType Leaf)) { throw (Get-SetupText "Missing file in app directory: $entry" "Ve složce app chybí $entry") }
        $destination = Join-Path $stage $entry
        [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($destination)) | Out-Null
        [IO.File]::Copy($inputFile,$destination)
    }
    Push-Location -LiteralPath $stage
    try {
        Write-Host (Get-SetupText "Building Herohero TV $version..." "Sestavuji Herohero TV $version...")
        [void](Invoke-Tool $cli @('build-web','--','.'))
        [void](Invoke-Tool $cli @('package','-t','wgt','-s',$Profile,'--','.buildResult'))
        $packages = @(Get-ChildItem -LiteralPath '.buildResult' -Filter '*.wgt' -File)
        if ($packages.Count -ne 1) { throw (Get-SetupText 'The SDK did not produce exactly one WGT.' 'SDK nevytvořilo právě jeden balíček WGT.') }
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        $zip = [IO.Compression.ZipFile]::OpenRead($packages[0].FullName)
        try {
            foreach ($entry in @('author-signature.xml','signature1.xml','config.xml','index.html')) {
                if (!$zip.GetEntry($entry) -or $zip.GetEntry($entry).Length -eq 0) { throw (Get-SetupText "Package entry missing: $entry" "Balíčku chybí $entry") }
            }
            $reader = [IO.StreamReader]::new($zip.GetEntry('config.xml').Open())
            try { $builtVersion = Read-Version ([xml]$reader.ReadToEnd()) } finally { $reader.Dispose() }
            if ($builtVersion -ne $version) { throw (Get-SetupText 'The widget version does not match the sources.' 'Verze balíčku neodpovídá zdrojům.') }
        } finally { $zip.Dispose() }
        [IO.Directory]::CreateDirectory($outputDir) | Out-Null
        $target = Join-Path $outputDir 'HeroheroTV.wgt'
        $stagedWgt = Join-Path $outputDir ('.herohero-' + [Guid]::NewGuid().ToString('N') + '.tmp')
        [IO.File]::Copy($packages[0].FullName,$stagedWgt)
        if ([IO.File]::Exists($target)) { [IO.File]::Replace($stagedWgt,$target,[System.Management.Automation.Language.NullString]::Value) } else { [IO.File]::Move($stagedWgt,$target) }
        Write-Host (Get-SetupText "Signed package: $target" "Podepsaný balíček: $target")
    } finally { Pop-Location }
} finally {
    if ($stagedWgt -and [IO.File]::Exists($stagedWgt)) { [IO.File]::Delete($stagedWgt) }
    if ((Test-Path -LiteralPath $stage) -and
        ([IO.Path]::GetDirectoryName((Resolve-Path -LiteralPath $stage).Path).TrimEnd('\') -eq $stageRoot.TrimEnd('\'))) {
        Remove-Item -LiteralPath $stage -Recurse -Force
    }
}
if ($BuildOnly) { return }
[void](Invoke-Tool $bridge @('connect',$serial))
$devices = Invoke-Tool $bridge @('devices')
if ($devices -notmatch ('(?m)^' + [regex]::Escape($serial) + '\s+device(?:\s|$)')) { throw (Get-SetupText 'SDB did not confirm the selected TV.' 'SDB nepotvrdilo vybranou TV.') }
$caps = Invoke-Tool $bridge @('-s',$serial,'capability')
$platform = [regex]::Match($caps,'(?im)^platform_version:[ \t]*(\d+(?:\.\d+){1,3})[ \t]*\r?$')
if (!$platform.Success -or $caps -notmatch '(?im)^profile_name:[ \t]*tv(?:-samsung)?[ \t]*\r?$') {
    throw (Get-SetupText 'The target did not provide a valid Tizen TV profile.' 'Cíl nemá ověřitelný profil Tizen TV.')
}
if ([version]$platform.Groups[1].Value -lt [version]$manifest.widget.application.required_version) {
    throw (Get-SetupText 'The TV runs an older Tizen version than this app requires.' 'TV má starší verzi Tizen, než aplikace vyžaduje.')
}
Push-Location -LiteralPath $outputDir
try {
    $install = Invoke-Tool $cli @('install','-n','HeroheroTV.wgt','-s',$serial)
    if ($install -notmatch '(?i)install completed|successfully installed|installing the package\.\.\.\s*> succeeded') {
        throw (Get-SetupText "The TV did not confirm installation.$([Environment]::NewLine)$install" "TV nepotvrdila dokončení instalace.$([Environment]::NewLine)$install")
    }
    $launch = Invoke-Tool $cli @('run','-p',$appId,'-s',$serial)
    if ($launch -notmatch '(?i)successfully launched|\bwas launched\b|\bis launched\b|application has been launched') {
        throw (Get-SetupText "The TV did not confirm launch.$([Environment]::NewLine)$launch" "TV nepotvrdila spuštění.$([Environment]::NewLine)$launch")
    }
    Write-Host (Get-SetupText "Herohero TV $version is installed and running." "Herohero TV $version je nainstalované a spuštěné.") -ForegroundColor Green
} finally { Pop-Location }

