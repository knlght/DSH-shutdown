# dsh-web.ps1 — DeepSeek Harness quick launcher
#
# Starts `dsh web` (the DeepSeek Harness browser UI) in the foreground,
# waits until the server is accepting connections, then opens it in a NEW
# Microsoft Edge window.
#
# dsh-web.cmd launches this script in HIDDEN mode by default (no terminal
# window stays open; output goes to dsh-web-hidden.log). Run this .ps1
# directly (without -Hidden) if you want a visible console and Ctrl+C stop.
#
# Usage (from a terminal):
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\dsh-web.ps1
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\dsh-web.ps1 -Dir G:\myproject -Port 8080
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\dsh-web.ps1 -Hidden
#
# Or simply double-click dsh-web.cmd next to this file.

param(
    # Workspace root for the session (dsh's default workspace). Empty = use the
    # script's own folder.
    [string]$Dir = "",
    # Port to listen on. Default matches dsh web's own default (3080).
    [int]$Port = 3080,
    # 隐藏模式：不保留终端窗口，dsh 输出写入脚本目录下的 dsh-web-hidden.log。
    [switch]$Hidden
)

# ---------------------------------------------------------------------------
# OPTIONAL: pin a fixed workspace root here (leave empty to use the script's
# own folder, or whatever -Dir says). Example:
#   $FixedDir = 'G:\myproject'
$FixedDir = ''
# ---------------------------------------------------------------------------

$ErrorActionPreference = 'Stop'

if ($Port -le 0 -or $Port -gt 65535) {
    Write-Host "[dsh-web] Invalid port: $Port (must be 1-65535)." -ForegroundColor Red
    exit 2
}

# --- resolve the workspace directory ----------------------------------------
$workspace = $Dir
if ([string]::IsNullOrWhiteSpace($workspace)) { $workspace = $FixedDir }
if ([string]::IsNullOrWhiteSpace($workspace)) { $workspace = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $PSScriptRoot)) }
if (Test-Path -LiteralPath $workspace -PathType Container) {
    Set-Location -LiteralPath $workspace
    Write-Host "[dsh-web] Workspace: $workspace"
} else {
    Write-Warning "[dsh-web] Folder not found: $workspace — using the current folder instead."
}

$url = "http://127.0.0.1:$Port"

# --- helpers -----------------------------------------------------------------
function Get-EdgePath {
    $candidates = @(
        "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
        "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
        "${env:LOCALAPPDATA}\Microsoft\Edge\Application\msedge.exe"
    )
    foreach ($c in $candidates) {
        if (Test-Path -LiteralPath $c) { return $c }
    }
    return $null
}

function Test-PortUp {
    param([int]$P)
    try {
        $client = New-Object System.Net.Sockets.TcpClient
        $result = $client.BeginConnect('127.0.0.1', $P, $null, $null)
        if ($result.AsyncWaitHandle.WaitOne(300)) {
            $client.EndConnect($result)   # throws if the connect failed
            $client.Close()
            return $true
        }
        $client.Close()
        return $false
    } catch {
        return $false
    }
}

function Open-InEdgeNewWindow {
    param([string]$Url)
    $edge = Get-EdgePath
    if ($edge) {
        Start-Process -FilePath $edge -ArgumentList '--new-window', $Url
        Write-Host "[dsh-web] Opening $Url in a new Edge window."
    } else {
        Write-Warning "[dsh-web] Microsoft Edge not found — please open $Url manually."
    }
}

# --- already running? --------------------------------------------------------
$restartExitCode = 42
$hiddenLog = Join-Path $PSScriptRoot 'dsh-web-hidden.log'
$serverCode = 0
$firstRun = $true

do {
    # 首次启动时若端口已被占用，说明服务已在运行，直接打开页面并退出。
    if ($firstRun -and (Test-PortUp $Port)) {
        Write-Host "[dsh-web] Port $Port is already serving (harness already running)."
        Open-InEdgeNewWindow $url
        exit 0
    }
    $isFirstRun = $firstRun
    $firstRun = $false

    # 重启时等待旧进程释放端口，避免误判为“已在运行”。
    if (-not $isFirstRun) {
        $portDeadline = (Get-Date).AddSeconds(10)
        while ((Get-Date) -lt $portDeadline -and (Test-PortUp $Port)) {
            Start-Sleep -Milliseconds 300
        }
    }

    if ($Hidden) {
        Add-Content -LiteralPath $hiddenLog -Value "===== dsh web starting at $(Get-Date -Format o) =====" -ErrorAction SilentlyContinue
    }

    # --- background watcher: open Edge the moment the server is ready ------------
    Write-Host "[dsh-web] Starting DeepSeek Harness on $url ..."
    Write-Host "[dsh-web] Edge will open automatically; press Ctrl+C to stop the server."

    $watcher = Start-Job -ArgumentList $url, $Port -ScriptBlock {
        param($u, $p)
        $deadline = (Get-Date).AddSeconds(60)
        while ((Get-Date) -lt $deadline) {
            try {
                $client = New-Object System.Net.Sockets.TcpClient
                $result = $client.BeginConnect('127.0.0.1', $p, $null, $null)
                if ($result.AsyncWaitHandle.WaitOne(300)) {
                    $client.EndConnect($result)
                    $client.Close()
                    $candidates = @(
                        "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
                        "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
                        "${env:LOCALAPPDATA}\Microsoft\Edge\Application\msedge.exe"
                    )
                    $edge = $null
                    foreach ($c in $candidates) {
                        if (Test-Path -LiteralPath $c) { $edge = $c; break }
                    }
                    if ($edge) {
                        Start-Process -FilePath $edge -ArgumentList '--new-window', $u
                    } else {
                        Write-Output "NO_EDGE $u"
                    }
                    return
                }
                $client.Close()
            } catch {
                # server not ready yet — keep polling
            }
            Start-Sleep -Milliseconds 500
        }
        Write-Output "TIMEOUT $u"
    }

    # --- run the server in the foreground ----------------------------------------
    try {
        # PS 5.1：原生命令写 stderr 在 $ErrorActionPreference='Stop' 下会抛 NativeCommandError，
        # 把 dsh web 误判为启动失败（MCP 子进程的 stderr 会立即触发）。调用期间临时降级，
        # 真正的异常（如 dsh 不存在）仍由外层 catch 捕获。
        $prevEAP = $ErrorActionPreference
        $ErrorActionPreference = 'Continue'
        try {
            if ($Hidden) {
                & dsh web --port $Port *>> $hiddenLog
            } else {
                & dsh web --port $Port
            }
            $serverCode = $LASTEXITCODE
        } finally {
            $ErrorActionPreference = $prevEAP
        }
        if ($null -eq $serverCode) { $serverCode = 0 }
        # Ctrl+C / console-close exit codes count as an intentional stop
        if ($serverCode -eq 130 -or $serverCode -eq 3221225786) { $serverCode = 0 }
    } catch {
        if ($Hidden) {
            Add-Content -LiteralPath $hiddenLog -Value "[dsh-web] FATAL: $_" -ErrorAction SilentlyContinue
        } else {
            Write-Host "[dsh-web] FATAL: $_" -ForegroundColor Red
        }
        $serverCode = 1
    } finally {
        Stop-Job -Job $watcher -ErrorAction SilentlyContinue | Out-Null
        Remove-Job -Job $watcher -Force -ErrorAction SilentlyContinue | Out-Null
    }

    if ($serverCode -eq $restartExitCode) {
        if ($Hidden) {
            Add-Content -LiteralPath $hiddenLog -Value "[dsh-web] Restart requested, relaunching..." -ErrorAction SilentlyContinue
        } else {
            Write-Host "[dsh-web] Restart requested, relaunching..."
        }
    }
} while ($serverCode -eq $restartExitCode)

# --- keep the window open so errors are readable ------------------------------
if (-not $Hidden) {
    Write-Host ""
    if ($serverCode -ne 0) {
        Write-Host "[dsh-web] dsh exited with code $serverCode." -ForegroundColor Red
    } else {
        Write-Host "[dsh-web] Server stopped."
    }
    Write-Host "[dsh-web] Press Enter to close this window."
    Read-Host | Out-Null
}
exit $serverCode
