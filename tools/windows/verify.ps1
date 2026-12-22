# Only run in a disposable Windows CI account with no existing game installation.
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted') { throw 'Hosted runner only' }
$root = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Lozii256\DemonLordDev'
if (Test-Path -LiteralPath $root) { throw 'Refusing to touch existing installation' }
$package = Join-Path $env:RUNNER_TEMP '게임 & QA'
Expand-Archive -LiteralPath 'Windows.zip' -DestinationPath $package
$target = Join-Path $root 'game.html'
$profile = Join-Path $root 'EdgeProfile'
Push-Location -LiteralPath $package
try {
    function Invoke-Game([bool]$expectSuccess) {
        & cmd.exe /d /c 'Play.cmd <nul'
        if (($LASTEXITCODE -eq 0) -ne $expectSuccess) { throw "Unexpected code $LASTEXITCODE" }
    }
    $source = Join-Path $package 'game.html'
    $expected = (Get-FileHash -LiteralPath $source).Hash
    [IO.File]::Move($source, "$source.ok")
    [IO.File]::WriteAllText($source, 'broken')
    Invoke-Game $false
    if (Test-Path -LiteralPath $target) { throw 'Corrupt copy accepted' }
    [IO.File]::Move($source, "$source.bad")
    [IO.File]::Move("$source.ok", $source)
    [void][IO.Directory]::CreateDirectory($root)
    $update = $env:INSTALL_CASE -eq 'update'
    if ($update) { [IO.File]::WriteAllText($target, 'prior') }
    $guard = [IO.File]::Open((Join-Path $root 'launch.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
    try { Invoke-Game $false } finally { $guard.Dispose() }
    if ($update -and [IO.File]::ReadAllText($target) -ne 'prior') { throw 'Lock ignored' }
    if (!$update -and (Test-Path -LiteralPath $target)) { throw 'Lock ignored' }
    Invoke-Game $true
    if ((Get-FileHash -LiteralPath $target).Hash -ne $expected) { throw 'Install mismatch' }
    $backup = @(Get-ChildItem -LiteralPath $root -Filter 'previous-*.html')
    if ($update -and ($backup.Count -ne 1 -or [IO.File]::ReadAllText($backup[0].FullName) -ne 'prior')) { throw 'Backup missing' }
    if (Get-ChildItem -LiteralPath $root -Filter '*.tmp') { throw 'Pending temporary file' }
    $open = Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$profile*" -and $_.CommandLine -like '*--app=*game.html*' }
    if (!$open) { throw 'Edge app was not launched' }
    Invoke-Game $false
    Write-Host 'PASS package/hash/lock/update/backup/Edge/single instance'
} finally { Pop-Location }
exit 0
