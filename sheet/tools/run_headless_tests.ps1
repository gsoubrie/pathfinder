<#
    Runs tests.html in a headless Edge ISOLATED from the user's browser.

    History : the previous procedure launched msedge then cleaned up with
    "taskkill /IM msedge.exe /F", which killed EVERY Edge process on the
    machine - including the user's own browser windows (Round 76). Two
    traps drive the design below :
      - "Start-Process -RedirectStandardOutput" BLOCKS until the child
        exits, and headless Edge never exits on its own after --dump-dom ;
      - cleanup must never go by image name: only the process tree carrying
        the dedicated --user-data-dir profile of this run gets killed.

    Usage : powershell -NoProfile -ExecutionPolicy Bypass -File run_headless_tests.ps1 [-Page tests.html|admin-tests.html] [-Pack equipement|notifications|bibliotheque|sorts|ajustements|combat|admin] [-Groups "ajustements,loot"] [-ListThemes]
      -Page tests.html (default) : full character-sheet suite (tests.html)
      -Page admin-tests.html     : admin suite ONLY (admin.js + LOOT + identify
        requests) — use it when only admin.html / admin.js changed, no need
        to re-run the whole sheet suite.
      -Pack <onglet>             : run ONLY the test tags of the touched tab
        (shortcut over -Groups, see the $Packs map below). Use it for every
        scoped validation : a loot template field does NOT re-run the whole
        sheet. Packs cover the independent suites ; the levelup CHAIN
        (Progression/Général) has no pack — it runs whole or not at all.
      -Groups "tag1,tag2"        : run ONLY the test groups whose [TAG] matches
        (case-insensitive, ex. -Groups "ajustements" runs just [AJUSTEMENTS]).
        Beware : scenarios chain on the same character, a filter can break a
        chain's pre-conditions. The report title lists the skipped count.
      -ListThemes                : print the available [TAG] groups of
        sheet/js/tests/*.js and the defined packs, then exit (no Edge).
    The parsed report title is written to the standard output, the raw dump
    stays in .<page>_dom_dump.html (removed at the start of the next run of
    the same page).
#>
param(
    [string] $ProjectDir    = "C:\dev\workspace\Perso\Pathfinder",
    [string] $Page          = "tests.html",
    [string] $Pack          = "",
    [string] $Groups        = "",
    [switch] $ListThemes,
    [int]    $MaxWaitSeconds = 300,
    [int]    $PollMs         = 1000,
    [int]    $VirtualTimeBudgetMs = 180000,
    [int]    $EdgeTimeoutMs       = 240000
)

$ErrorActionPreference = "Stop"

# Packs par onglet (Round 142) : -Pack <onglet> ne lance QUE les tags de
# l'onglet touché par la modification. Les suites listées sont indépendantes
# (chacune pose son propre état) — la chaîne levelup (Progression/Général) n'a
# PAS de pack : elle s'enchaîne sur le même personnage et doit tourner entière.
# Sont AUSSI hors pack, scénarios de chaîne vérifiés rouges en run filtré :
# [COMBAT] et [COMBAT SORTS RESTANTS] (personnage configuré par la chaîne) —
# ils ne sont couverts que par le run complet.
# Les tags accentués sont construits par [char] : Windows PowerShell 5.1 lit ce
# fichier en ANSI (-File), un littéral UTF-8 y serait cabossé. Ils passent par
# des VARIABLES : dans un littéral @() de hashtable, "a" + [char]0xE9 + "b"
# est parsé en mode argument et se découpe en trois éléments (piège constaté).
$tagJournalEquipement = "journal " + [char]0xE9 + "quipement"
$tagBibliotheque      = "biblioth" + [char]0xE8 + "que"
$Packs = @{
    "equipement"    = @( "stuffs", "traits", "argent", "loot", "loot onirique", "vestibule", "identify", $tagJournalEquipement, "transfert" )
    "notifications" = @( "notifications", "communes", "loot" )
    "bibliotheque"  = @( $tagBibliotheque, "bibliotheque descriptions", "don" )
    "sorts"         = @( "sorts", "emplacements", "preparation" )
    "ajustements"   = @( "ajustements", "alternatives", "effets", "boosts", "boost 18" )
    "combat"        = @( "combat actions", "combat modes", "effets", "heroisme", "pv dons", "pv carac", "bonus save" )
    "admin"         = @( "admin" )
}

# -Pack alimente -Groups (les deux se combinent : -Groups reste utilisable seul)
if ( $Pack -ne "" ) {
    $packKey = $Pack.ToLower()
    if ( -not $Packs.ContainsKey( $packKey ) ) {
        Write-Output ( "PACK inconnu : " + $Pack + " — packs disponibles : " + ( $Packs.Keys -join ", " ) )
        exit 1
    }
    $packGroups = $Packs[ $packKey ] -join ","
    if ( $Groups -ne "" ) {
        $Groups = $packGroups + "," + $Groups
    } else {
        $Groups = $packGroups
    }
}

# List the available [TAG] groups of the scenario files and exit (no Edge)
if ( $ListThemes ) {
    $tags = Get-ChildItem ( Join-Path $ProjectDir "sheet\js\tests\*.js" ) |
        Select-String -Pattern 'TEST\.RUNNER\.register\(\s*"\[([^\]]+)\]' |
        ForEach-Object { $_.Matches[ 0 ].Groups[ 1 ].Value } |
        Sort-Object -Unique
    Write-Output ( "THEMES (" + $tags.Count + ") : " + ( $tags -join ", " ) )
    Write-Output ( "PACKS : " + ( $Packs.Keys -join ", " ) )
    exit 0
}

$edgeExe    = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$pageKey    = $Page -replace '\.html$', ''
$dumpFile   = Join-Path $ProjectDir ( "." + $pageKey + "_dom_dump.html" )
$errFile    = Join-Path $ProjectDir ( "." + $pageKey + "_dom_err.txt" )
$profileDir = Join-Path $ProjectDir ( "." + $pageKey + "_edge_profile" )
$testsUrl   = "file:///" + $ProjectDir.Replace( "\", "/" ) + "/" + $Page
if ( $Groups -ne "" ) {
    $testsUrl += "?groups=" + [Uri]::EscapeDataString( $Groups )
}

# Kill a leftover tree of a previous run FIRST : it still holds the dump
# file open, and a fresh run on the same profile would conflict with it.
# The filter matches the dedicated profile only (Round 76 : never by
# image name, the user's own browser must survive every test run).
# taskkill goes through cmd : a dead child (its parent's /T already took
# the tree) writes to stderr and $ErrorActionPreference would abort the
# script on a NativeCommandError otherwise
$testProcesses = Get-CimInstance Win32_Process | Where-Object {
    $null -ne $_.CommandLine -and $_.CommandLine.Contains( $profileDir ) -and
    ( $_.Name -eq "msedge.exe" -or $_.Name -eq "cmd.exe" )
}
foreach ( $testProcess in $testProcesses ) {
    cmd /c "taskkill /PID $($testProcess.ProcessId) /T /F > nul 2>&1"
}

if ( Test-Path $dumpFile ) { Remove-Item $dumpFile -Force -ErrorAction SilentlyContinue }
if ( Test-Path $errFile )  { Remove-Item $errFile -Force -ErrorAction SilentlyContinue }

# A profile left half-written by a killed run makes headless Edge start
# but never dump : always start on a fresh profile (the page is a local
# file, the cold start costs a few seconds only)
if ( Test-Path $profileDir ) { Remove-Item $profileDir -Recurse -Force -ErrorAction SilentlyContinue }

# Launch DETACHED : cmd owns the redirections and returns at once (start /b),
# the dump handles belong to the headless Edge tree - Start-Process with
# redirect blocks until the child exits and must not carry this launch
# --window-size pins a desktop viewport : the responsive breakpoints of style.css
# must NOT apply during the scenario run (the default headless viewport is narrower
# than the sheet, 1240px)
# Height capped at 1000 : 2400 crashed the renderer under memory pressure
# (PyCharm/VBox/WSL on the same box) with a 0-byte dump
$edgeArguments = "--headless=new --disable-gpu --window-size=1400,1000 --user-data-dir=`"$profileDir`" --profile-directory=HeadlessTests --js-flags=--max-old-space-size=6144 --virtual-time-budget=$VirtualTimeBudgetMs --timeout=$EdgeTimeoutMs --dump-dom $testsUrl"
$cmdArguments  = "/c start `"`" /b `"$edgeExe`" $edgeArguments > `"$dumpFile`" 2> `"$errFile`""
Start-Process -FilePath "cmd.exe" -ArgumentList $cmdArguments -WindowStyle Hidden

function Read-DumpTail ( [string] $file_path, [int] $bytes ) {
    if ( ! ( Test-Path $file_path ) ) { return "" }
    $item = Get-Item $file_path
    if ( $item.Length -lt 1 ) { return "" }
    $to_read = [Math]::Min( $bytes, $item.Length )
    # ReadWrite sharing : Edge writes the dump while this polls its tail,
    # an exclusive open (plain OpenRead) crashes on the writer's lock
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

$deadline = [DateTime]::UtcNow.AddSeconds( $MaxWaitSeconds )
while ( [DateTime]::UtcNow -lt $deadline ) {
    $tail = Read-DumpTail -file_path $dumpFile -bytes 64
    if ( $tail -match "</html>" ) {
        Start-Sleep -Milliseconds 500
        break
    }
    Start-Sleep -Milliseconds $PollMs
}

# Kill ONLY this run's process tree, recognized by ITS dedicated profile :
# the user's own browser windows carry no trace of this path and survive
$testProcesses = Get-CimInstance Win32_Process | Where-Object {
    $null -ne $_.CommandLine -and $_.CommandLine.Contains( $profileDir ) -and
    ( $_.Name -eq "msedge.exe" -or $_.Name -eq "cmd.exe" )
}
foreach ( $testProcess in $testProcesses ) {
    cmd /c "taskkill /PID $($testProcess.ProcessId) /T /F > nul 2>&1"
}

$title = ""
if ( Test-Path $dumpFile ) {
    $html = Get-Content $dumpFile -Raw
    if ( $html -match 'class="test-report-title">([^<]*)<' ) {
        $title = $Matches[ 1 ]
    }
}
Write-Output "REPORT: $title"
