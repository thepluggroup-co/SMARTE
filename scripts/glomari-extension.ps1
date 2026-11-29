param([switch]$ConnecterDemo)

$ErrorActionPreference = 'Stop'
$racine = Split-Path -Parent $PSScriptRoot
$source = Join-Path $racine 'integrations/glomari'
$instance = Join-Path $racine '.glomari-local/glomari'
$utf8 = [Text.UTF8Encoding]::new($false)

if (-not (Test-Path -LiteralPath (Join-Path $instance 'artisan'))) {
    throw 'Clonez Bagisto dans .glomari-local/glomari avant de copier son extension.'
}

foreach ($dossier in 'app/Glomari', 'config', 'database/migrations', 'public/glomari', 'resources/views/glomari') {
    $destination = Join-Path $instance $dossier
    New-Item -ItemType Directory -Path $destination -Force | Out-Null
    Get-ChildItem -LiteralPath (Join-Path $source $dossier) -File | Copy-Item -Destination $destination -Force
}
Copy-Item -LiteralPath (Join-Path $racine 'public/fondsmart.jpeg') -Destination (Join-Path $instance 'public/glomari/fond.jpg') -Force
Copy-Item -LiteralPath (Join-Path $racine 'public/glomari.png') -Destination (Join-Path $instance 'public/glomari/logo.png') -Force
$providers = Join-Path $instance 'bootstrap/providers.php'
$contenu = [IO.File]::ReadAllText($providers)
$provider = '    App\Glomari\ServiceProvider::class,'
if (-not $contenu.Contains($provider)) {
    $contenu = $contenu.Replace('    AppServiceProvider::class,', ('    AppServiceProvider::class,' + [Environment]::NewLine + $provider))
    [IO.File]::WriteAllText($providers, $contenu, $utf8)
}

if ($ConnecterDemo) {
    $contexte = Get-Content -Raw -LiteralPath (Join-Path $racine '.glomari-local/smarte/glomari.json') | ConvertFrom-Json
    $lieux = Invoke-RestMethod "$($contexte.url)/marketplace/$($contexte.organisationId)/zones"
    $lieu = $lieux.lieux | Where-Object { $_.nom -eq 'GLOMARI Mall Douala' } | Select-Object -First 1
    if (-not $lieu) { throw 'Le magasin de démonstration est introuvable dans SMARTE.' }
    $envBagisto = Join-Path $instance '.env'
    $lignes = [IO.File]::ReadAllLines($envBagisto) | Where-Object { $_ -notmatch '^GLOMARI_SMARTE_' }
    $lignes += "GLOMARI_SMARTE_URL=$($contexte.url)", "GLOMARI_SMARTE_ORGANISATION=$($contexte.organisationId)",
        "GLOMARI_SMARTE_LIEU=$($lieu.id)", "GLOMARI_SMARTE_JETON=$($contexte.jeton)"
    [IO.File]::WriteAllLines($envBagisto, [string[]]$lignes, $utf8)
}

Write-Output 'Extension GLOMARI copiée dans Bagisto.'
