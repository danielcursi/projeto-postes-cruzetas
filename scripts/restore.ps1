param(
  [Parameter(Mandatory = $true)]
  [string]$File,
  [string]$DatabaseUrl = $env:DATABASE_URL,
  [switch]$Force
)

$ErrorActionPreference = "Stop"

if (-not $DatabaseUrl) {
  throw "Informe -DatabaseUrl ou defina a variável de ambiente DATABASE_URL."
}

if (-not (Test-Path -LiteralPath $File)) {
  throw "Arquivo de backup não encontrado: $File"
}

if (-not (Get-Command pg_restore -ErrorAction SilentlyContinue)) {
  throw "pg_restore não encontrado no PATH. Instale o PostgreSQL ou adicione a pasta bin ao PATH."
}

if (-not $Force) {
  Write-Warning "A restauração substitui objetos do banco de destino. Prefira um banco ou branch novo."
  $answer = Read-Host "Digite RESTAURAR para continuar"
  if ($answer -ne "RESTAURAR") {
    throw "Restauração cancelada."
  }
}

Write-Host "Restaurando backup..."
& pg_restore --dbname="$DatabaseUrl" --clean --if-exists --no-owner --no-privileges "$File"

if ($LASTEXITCODE -ne 0) {
  throw "pg_restore terminou com código $LASTEXITCODE. Verifique as mensagens acima."
}

Write-Host "Restauração concluída. Execute as migrations pendentes com npm run db:deploy."
