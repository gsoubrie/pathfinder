<#
    Audit responsive headless : lance responsive.html?id=<perso> dans un Edge
    headless ISOLÉ (profil dédié .responsive_edge_profile, jamais par nom
    d'image — la fenêtre de l'utilisateur doit survivre), pour chaque taille
    de fenêtre passée en paramètre, et imprime le rapport #responsive-report.

    Usage : powershell -NoProfile -ExecutionPolicy Bypass -File check_responsive.ps1
    Tailles par défaut : 1920x1080 1440x900 1280x800 1024x768 768x1024 390x844
#>
param(
    [string] $ProjectDir = "C:\dev\workspace\Perso\Pathfinder",
    [string] $Sizes      = "1920x1080,1440x900,1280x800,1024x768,768x1024,390x844",
    [string] $Character  = "anastasia",
    [int]    $MaxWaitSeconds = 120
)

$ErrorActionPreference = "Stop"

$edgeExe    = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$profileDir = Join-Path $ProjectDir ".responsive_edge_profile"
$dumpFile   = Join-Path $ProjectDir ".responsive_dom_dump.html"
$errFile    = Join-Path $ProjectDir ".responsive_dom_err.txt"
$pageUrl    = "file:///" + $ProjectDir.Replace( "\", "/" ) + "/responsive.html?id=" + $Character

function Stop-ResponsiveTree {
    $procs = Get-CimInstance Win32_Process | Where-Object {
        $null -ne $_.CommandLine -and $_.CommandLine.Contains( $profileDir ) -and
        ( $_.Name -eq "msedge.exe" -or $_.Name -eq "cmd.exe" )
    }
    foreach ( $p in $procs ) {
        cmd /c "taskkill /PID $($p.ProcessId) /T /F > nul 2>&1"
    }
}

function Read-DumpTail ( [string] $file_path, [int] $bytes ) {
    if ( ! ( Test-Path $file_path ) ) { return "" }
    $item = Get-Item $file_path
    if ( $item.Length -lt 1 ) { return "" }
    $to_read = [Math]::Min( $bytes, $item.Length )
    $stream = New-Object System.IO.FileStream( $file_path, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite )
    try {
        $stream.Seek( -$to_read, [System.IO.SeekOrigin]::End ) | Out-Null
        $buffer = New-Object byte[] $to_read
        $read = $stream.Read( $buffer, 0, $to_read )
        return [System.Text.Encoding]::UTF8.GetString( $buffer, 0, $read )
    }
    finally {
        $stream.Close()
    }
}

Stop-ResponsiveTree
if ( Test-Path $profileDir ) { Remove-Item $profileDir -Recurse -Force -ErrorAction SilentlyContinue }

foreach ( $size in $Sizes.Split( "," ) ) {
    $dims = $size.Split( "x" )
    if ( Test-Path $dumpFile ) { Remove-Item $dumpFile -Force -ErrorAction SilentlyContinue }
    if ( Test-Path $errFile )  { Remove-Item $errFile -Force -ErrorAction SilentlyContinue }
    # Profil frais a chaque taille : sinon la session Firebase du run
    # precedent bloque le boot sur l'overlay de login ou un fetch Firestore
    Stop-ResponsiveTree
    if ( Test-Path $profileDir ) { Remove-Item $profileDir -Recurse -Force -ErrorAction SilentlyContinue }

    $edgeArguments = "--headless=new --disable-gpu --window-size=$($dims[0]),$($dims[1]) --user-data-dir=`"$profileDir`" --profile-directory=HeadlessTests --js-flags=--max-old-space-size=6144 --virtual-time-budget=120000 --timeout=150000 --dump-dom `"$pageUrl`""
    $cmdArguments  = "/c start `"`" /b `"$edgeExe`" $edgeArguments > `"$dumpFile`" 2> `"$errFile`""
    Start-Process -FilePath "cmd.exe" -ArgumentList $cmdArguments -WindowStyle Hidden

    $deadline = [DateTime]::UtcNow.AddSeconds( $MaxWaitSeconds )
    $done = $false
    while ( [DateTime]::UtcNow -lt $deadline ) {
        $tail = Read-DumpTail -file_path $dumpFile -bytes 200000
        if ( $tail -match "RESPONSIVE-DONE" -or $tail -match "</html>" ) {
            if ( $tail -match "RESPONSIVE-DONE" ) { $done = $true }
            Start-Sleep -Milliseconds 500
            break
        }
        Start-Sleep -Milliseconds 1000
    }
    Stop-ResponsiveTree

    Write-Output "===== TAILLE $size (done=$done) ====="
    if ( Test-Path $dumpFile ) {
        $html = Get-Content $dumpFile -Raw
        if ( $html -match '(?s)<pre id="responsive-report">(.*?)</pre>' ) {
            Write-Output $Matches[ 1 ]
        }
        else {
            Write-Output "PAS DE RAPPORT (dump incomplet)"
        }
    }
}
