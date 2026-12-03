param(
    [switch]$NoOpen,
    [switch]$ForceStatic
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSCommandPath
Set-Location $projectRoot
$url = "http://127.0.0.1:5173"
$logPath = Join-Path $projectRoot "startup.log"
$distRoot = [System.IO.Path]::GetFullPath((Join-Path $projectRoot "dist"))
$distIndex = Join-Path $distRoot "index.html"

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

function Get-ContentType {
    param([string]$Path)
    switch ([System.IO.Path]::GetExtension($Path).ToLowerInvariant()) {
        ".html" { return "text/html; charset=utf-8" }
        ".js" { return "text/javascript; charset=utf-8" }
        ".css" { return "text/css; charset=utf-8" }
        ".json" { return "application/json; charset=utf-8" }
        ".svg" { return "image/svg+xml" }
        ".png" { return "image/png" }
        ".ico" { return "image/x-icon" }
        ".woff2" { return "font/woff2" }
        default { return "application/octet-stream" }
    }
}

function Start-StaticWorkbench {
    $address = [System.Net.IPAddress]::Loopback
    $listener = [System.Net.Sockets.TcpListener]::new($address, 5173)
    $listener.Start()
    Add-Content -LiteralPath $logPath -Encoding UTF8 -Value "Mode: built static files"
    Write-Host "Serving built files from $distRoot"
    Open-Workbench
    try {
        while ($true) {
            $client = $listener.AcceptTcpClient()
            try {
                $stream = $client.GetStream()
                $reader = [System.IO.StreamReader]::new(
                    $stream,
                    [System.Text.Encoding]::ASCII,
                    $false,
                    1024,
                    $true
                )
                $requestLine = $reader.ReadLine()
                while ($reader.ReadLine()) {
                    # Consume request headers.
                }
                if (-not $requestLine) {
                    continue
                }
                $parts = $requestLine.Split(" ")
                $method = $parts[0]
                $requestPath = [System.Uri]::UnescapeDataString(
                    ($parts[1] -split "\?")[0]
                ).TrimStart("/")
                if (-not $requestPath) {
                    $requestPath = "index.html"
                }
                $candidate = [System.IO.Path]::GetFullPath(
                    (Join-Path $distRoot $requestPath)
                )
                $insideDist = $candidate.StartsWith(
                    $distRoot,
                    [System.StringComparison]::OrdinalIgnoreCase
                )
                if (-not $insideDist) {
                    $candidate = $distIndex
                }
                elseif (-not (Test-Path -LiteralPath $candidate -PathType Leaf)) {
                    if ([System.IO.Path]::HasExtension($requestPath)) {
                        $candidate = $null
                    }
                    else {
                        $candidate = $distIndex
                    }
                }

                if ($null -eq $candidate) {
                    $body = [System.Text.Encoding]::UTF8.GetBytes("Not Found")
                    $status = "HTTP/1.1 404 Not Found"
                    $contentType = "text/plain; charset=utf-8"
                }
                else {
                    $body = [System.IO.File]::ReadAllBytes($candidate)
                    $status = "HTTP/1.1 200 OK"
                    $contentType = Get-ContentType $candidate
                }

                $headers = @(
                    $status
                    "Content-Type: $contentType"
                    "Content-Length: $($body.Length)"
                    "Cache-Control: no-cache"
                    "Connection: close"
                    "X-Content-Type-Options: nosniff"
                    ""
                    ""
                ) -join "`r`n"
                $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($headers)
                $stream.Write($headerBytes, 0, $headerBytes.Length)
                if ($method -ne "HEAD") {
                    $stream.Write($body, 0, $body.Length)
                }
                $stream.Flush()
            }
            catch {
                Add-Content -LiteralPath $logPath -Encoding UTF8 -Value $_.Exception.Message
            }
            finally {
                $client.Close()
            }
        }
    }
    finally {
        $listener.Stop()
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

if ($ForceStatic) {
    $nodePath = $null
}

$vitePath = Join-Path $projectRoot "node_modules\vite\bin\vite.js"

if (-not $nodePath -or -not (Test-Path -LiteralPath $vitePath)) {
    if (Test-Path -LiteralPath $distIndex) {
        Start-StaticWorkbench
        exit 0
    }
    $message = "Neither Node dependencies nor a built dist folder were found."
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
