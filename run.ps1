<#
.SYNOPSIS
  Run a Node.js script with proper UTF-8 encoding on Windows.
.DESCRIPTION
  Sets terminal encoding to UTF-8 before running node, avoiding
  garbled Chinese output. Supports passing args to the script.
.EXAMPLE
  .\run.ps1 server.js
  .\run.ps1 build_complete.js --debug
#>

[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()
$OutputEncoding = [System.Text.UTF8Encoding]::new()

if ($args.Count -eq 0) {
    Write-Host "Usage: .\run.ps1 <script.js> [args...]" -ForegroundColor Yellow
    exit 1
}

$script = $args[0]
if (-not (Test-Path $script)) {
    Write-Host "Error: File '$script' not found" -ForegroundColor Red
    exit 1
}

$scriptArgs = $args[1..$args.Count]
node $script @scriptArgs

# Show exit code if non-zero
if ($LASTEXITCODE -ne 0) {
    Write-Host "Exit code: $LASTEXITCODE" -ForegroundColor Red
}
