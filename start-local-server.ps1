<#
  Dymon Coventry Smart Navigator
  Designed and developed by Premsingh Padya

  Why this file exists:
  Some Windows computers do not have Python or Node.js. This small PowerShell
  server uses only Windows/.NET components so the project can still load JSON,
  JavaScript modules, SVG maps, and the service worker from localhost.
#>

param(
  [int]$Port = 8080
)

$ErrorActionPreference = 'Stop'
$Root = [System.IO.Path]::GetFullPath((Split-Path -Parent $MyInvocation.MyCommand.Path))
$Address = [System.Net.IPAddress]::Loopback
$Listener = [System.Net.Sockets.TcpListener]::new($Address, $Port)

$MimeTypes = @{
  '.html' = 'text/html; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'
  '.js' = 'text/javascript; charset=utf-8'
  '.mjs' = 'text/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.webmanifest' = 'application/manifest+json; charset=utf-8'
  '.svg' = 'image/svg+xml'
  '.png' = 'image/png'
  '.jpg' = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.gif' = 'image/gif'
  '.ico' = 'image/x-icon'
  '.txt' = 'text/plain; charset=utf-8'
  '.md' = 'text/markdown; charset=utf-8'
}

function Send-Response {
  param(
    [System.Net.Sockets.NetworkStream]$Stream,
    [int]$StatusCode,
    [string]$StatusText,
    [byte[]]$Body,
    [string]$ContentType = 'text/plain; charset=utf-8'
  )

  $Header = "HTTP/1.1 $StatusCode $StatusText`r`n" +
            "Content-Type: $ContentType`r`n" +
            "Content-Length: $($Body.Length)`r`n" +
            "Cache-Control: no-cache`r`n" +
            "Connection: close`r`n`r`n"
  $HeaderBytes = [System.Text.Encoding]::ASCII.GetBytes($Header)
  $Stream.Write($HeaderBytes, 0, $HeaderBytes.Length)
  if ($Body.Length -gt 0) {
    $Stream.Write($Body, 0, $Body.Length)
  }
  $Stream.Flush()
}

try {
  $Listener.Start()
  $Url = "http://localhost:$Port/"
  Write-Host ''
  Write-Host 'Dymon Coventry Smart Navigator' -ForegroundColor Red
  Write-Host 'Designed and developed by Premsingh Padya' -ForegroundColor Yellow
  Write-Host "Local server started at $Url" -ForegroundColor Green
  Write-Host 'Keep this window open while using the website.'
  Write-Host 'Press Ctrl+C to stop the server.'
  Write-Host ''

  Start-Process $Url

  while ($true) {
    $Client = $Listener.AcceptTcpClient()
    $Reader = $null
    $Stream = $null
    try {
      $Stream = $Client.GetStream()
      $Reader = [System.IO.StreamReader]::new($Stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $RequestLine = $Reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($RequestLine)) {
        $Client.Close()
        continue
      }

      do { $HeaderLine = $Reader.ReadLine() } while ($null -ne $HeaderLine -and $HeaderLine -ne '')

      $Parts = $RequestLine.Split(' ')
      $Method = $Parts[0]
      $RawTarget = if ($Parts.Length -ge 2) { $Parts[1] } else { '/' }
      $Target = $RawTarget.Split('?')[0]
      $Target = [System.Uri]::UnescapeDataString($Target).TrimStart('/')
      if ([string]::IsNullOrWhiteSpace($Target)) { $Target = 'index.html' }

      $RequestedPath = [System.IO.Path]::GetFullPath((Join-Path $Root $Target.Replace('/', [System.IO.Path]::DirectorySeparatorChar)))
      if (-not $RequestedPath.StartsWith($Root, [System.StringComparison]::OrdinalIgnoreCase)) {
        $Message = [System.Text.Encoding]::UTF8.GetBytes('403 Forbidden')
        Send-Response -Stream $Stream -StatusCode 403 -StatusText 'Forbidden' -Body $Message
        continue
      }

      if ([System.IO.Directory]::Exists($RequestedPath)) {
        $RequestedPath = Join-Path $RequestedPath 'index.html'
      }

      if (-not [System.IO.File]::Exists($RequestedPath)) {
        $NotFoundPath = Join-Path $Root '404.html'
        $Body = if ([System.IO.File]::Exists($NotFoundPath)) {
          [System.IO.File]::ReadAllBytes($NotFoundPath)
        } else {
          [System.Text.Encoding]::UTF8.GetBytes('404 Not Found')
        }
        Send-Response -Stream $Stream -StatusCode 404 -StatusText 'Not Found' -Body $Body -ContentType 'text/html; charset=utf-8'
        continue
      }

      $Extension = [System.IO.Path]::GetExtension($RequestedPath).ToLowerInvariant()
      $ContentType = if ($MimeTypes.ContainsKey($Extension)) { $MimeTypes[$Extension] } else { 'application/octet-stream' }
      $Body = if ($Method -eq 'HEAD') { [byte[]]::new(0) } else { [System.IO.File]::ReadAllBytes($RequestedPath) }
      Send-Response -Stream $Stream -StatusCode 200 -StatusText 'OK' -Body $Body -ContentType $ContentType
    }
    catch {
      Write-Warning $_.Exception.Message
    }
    finally {
      if ($null -ne $Reader) { $Reader.Dispose() }
      if ($null -ne $Stream) { $Stream.Dispose() }
      $Client.Close()
    }
  }
}
catch {
  Write-Host ''
  Write-Host "Could not start the local server: $($_.Exception.Message)" -ForegroundColor Red
  Write-Host "Try a different port with: powershell -ExecutionPolicy Bypass -File .\start-local-server.ps1 -Port 8090"
  Read-Host 'Press Enter to close'
}
finally {
  if ($null -ne $Listener) { $Listener.Stop() }
}
