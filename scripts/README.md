# Scripts auxiliares

Além dos scripts npm do `package.json` (desenvolvimento, build, migrations, seed e testes), estes scripts PowerShell auxiliam backup e restauração em Windows.

## Backup

```powershell
$env:DATABASE_URL = "postgresql://usuario:senha@host/banco?sslmode=require"
.\scripts\backup.ps1
```

O arquivo `.dump` é gravado em `backups/`, pasta ignorada pelo Git. Também é possível informar outro diretório:

```powershell
.\scripts\backup.ps1 -OutputDirectory "C:\Backups\ControlePostes"
```

## Restauração

Prefira restaurar em um banco ou branch novo. A opção `-Force` evita a confirmação interativa, mas continua sendo uma operação destrutiva no banco de destino.

```powershell
$env:DATABASE_URL = "postgresql://usuario:senha@host/banco_novo?sslmode=require"
.\scripts\restore.ps1 -File ".\backups\controle-postes-20261201-230000.dump"
```

Depois da restauração, aplique migrations pendentes:

```powershell
npm run db:deploy
```

## Requisitos

- `pg_dump` e `pg_restore` disponíveis no `PATH` (instalados com o PostgreSQL).
- Nunca grave a connection string em arquivos versionados.
