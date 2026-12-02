param(
  [string]$DatabaseUrl = $env:DATABASE_URL,
  [string]$OutputDirectory = "backups"
)

$ErrorActionPreference = "Stop"

if (-not $DatabaseUrl) {
  throw "Informe -DatabaseUrl ou defina a variável de ambiente DATABASE_URL."
}

if (-not (Get-Command pg_dump -ErrorAction SilentlyContinue)) {
  throw "pg_dump não encontrado no PATH. Instale o PostgreSQL ou adicione a pasta bin ao PATH."
}

$root = Split-Path -Parent $PSScriptRoot
$outputPath = Join-Path $root $OutputDirectory
New-Item -ItemType Directory -Force -Path $outputPath | Out-Null

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$file = Join-Path $outputPath "controle-postes-$timestamp.dump"

Write-Host "Gerando backup do banco..."
& pg_dump --dbname="$DatabaseUrl" --format=custom --no-owner --file="$file"

if ($LASTEXITCODE -ne 0) {
  throw "Falha ao gerar o backup (código $LASTEXITCODE)."
}

Write-Host "Backup criado em: $file"
