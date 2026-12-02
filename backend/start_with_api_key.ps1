$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

$secureKey = Read-Host "Enter your NEW OpenAI API key (input hidden)" -AsSecureString
if ($secureKey.Length -eq 0) {
    throw "No API key entered. Nothing was changed."
}

$env:OPENAI_API_KEY = [System.Net.NetworkCredential]::new("", $secureKey).Password
$secureKey.Dispose()

$listeners = Get-NetTCPConnection -State Listen -LocalPort 8000 -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty OwningProcess -Unique

foreach ($processId in $listeners) {
    $process = Get-CimInstance Win32_Process -Filter "ProcessId = $processId"
    if (-not $process -or $process.CommandLine -notmatch "uvicorn backend\.main:app") {
        throw "Port 8000 is occupied by another process. It was not stopped."
    }

    Stop-Process -Id $processId -Force
}

python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
