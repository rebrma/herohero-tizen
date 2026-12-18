function Get-SetupText([string]$English, [string]$Czech) {
    if ($Language -eq 'cs') { return $Czech }
    return $English
}
