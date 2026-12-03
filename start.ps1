param(
    [switch]$NoOpen
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSCommandPath
Set-Location $projectRoot
$url = "http://127.0.0.1:5173"
$logPath = Join-Path $projectRoot "startup.log"

function Test-LocalPort {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $connection = $client.BeginConnect("127.0.0.1", 5173, $null, $null)
        if (-not $connection.AsyncWaitHandle.WaitOne(500)) {
            return $false
        }
        $client.EndConnect($connection)
        return $true
    }
    catch {
        return $false
    }
    finally {
        $client.Close()
    }
}

function Open-Workbench {
    if ($NoOpen -or $env:WORKBENCH_NO_OPEN -eq "1") {
        return
    }
    try {
        Start-Process $url
    }
    catch {
        $edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
        if (Test-Path -LiteralPath $edge) {
            Start-Process $edge $url
        }
    }
}

Set-Content -LiteralPath $logPath -Encoding UTF8 -Value @(
    "Started: $(Get-Date -Format o)"
    "Project: $projectRoot"
    "URL: $url"
)

$nodeCommand = Get-Command node -ErrorAction SilentlyContinue
$nodePath = $nodeCommand.Source

if (-not $nodePath) {
    $codexRoots = Get-ChildItem "$env:ProgramFiles\WindowsApps" -Directory -Filter "OpenAI.Codex_*" -ErrorAction SilentlyContinue |
        Sort-Object Name -Descending
    foreach ($codexRoot in $codexRoots) {
        $candidate = Join-Path $codexRoot.FullName "app\resources\cua_node\bin\node.exe"
        if (Test-Path -LiteralPath $candidate) {
            $nodePath = $candidate
            break
        }
    }
}

if (-not $nodePath) {
    $message = "Node.js was not found. Install Node.js 20 or newer."
    Add-Content -LiteralPath $logPath -Encoding UTF8 -Value $message
    throw $message
}

$vitePath = Join-Path $projectRoot "node_modules\vite\bin\vite.js"
if (-not (Test-Path -LiteralPath $vitePath)) {
    $message = "Dependencies are missing. Run npm install first."
    Add-Content -LiteralPath $logPath -Encoding UTF8 -Value $message
    throw $message
}

Add-Content -LiteralPath $logPath -Encoding UTF8 -Value "Node: $nodePath"

if (Test-LocalPort) {
    Write-Host "The workbench is already running: $url"
    Open-Workbench
    exit 0
}

Write-Host "Starting personal workbench: $url"
$openArguments = @()
if (-not $NoOpen -and $env:WORKBENCH_NO_OPEN -ne "1") {
    $openArguments = @("--open", $url)
}

& $nodePath $vitePath --host 127.0.0.1 --port 5173 --strictPort @openArguments
$exitCode = $LASTEXITCODE
if ($exitCode -ne 0) {
    Add-Content -LiteralPath $logPath -Encoding UTF8 -Value "Vite exited with code $exitCode"
    Write-Host "Failed to start the workbench. See $logPath" -ForegroundColor Red
}
exit $exitCode
