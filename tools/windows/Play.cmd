@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "DL_SOURCE=%~dp0game.html"
set "DL_SHA256=__GAME_HASH__"
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -Command ^
 "$ErrorActionPreference = 'Stop';" ^
 "$edge = @(${env:ProgramFiles(x86)}, $env:ProgramFiles, $env:LOCALAPPDATA) | Where-Object { $_ } | ForEach-Object { Join-Path $_ 'Microsoft\Edge\Application\msedge.exe' } | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1;" ^
 "if (!$edge) { throw 'Microsoft Edge not found.' };" ^
 "$root = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Lozii256\DemonLordDev';" ^
 "$target = Join-Path $root 'game.html';" ^
 "$profile = Join-Path $root 'EdgeProfile';" ^
 "$id = [guid]::NewGuid().ToString('N');" ^
 "$temp = Join-Path $root ($id + '.tmp');" ^
 "function Read-Digest($path) { $algo = [Security.Cryptography.SHA256]::Create(); try { [BitConverter]::ToString($algo.ComputeHash([IO.File]::ReadAllBytes($path))).Replace('-', '') } finally { $algo.Dispose() } };" ^
 "if ((Read-Digest $env:DL_SOURCE) -ne $env:DL_SHA256) { throw 'Incomplete or mismatched game.html.' };" ^
 "[void][IO.Directory]::CreateDirectory($root);" ^
 "$lock = [IO.File]::Open((Join-Path $root 'launch.lock'), 'OpenOrCreate', 'ReadWrite', 'None');" ^
 "try {" ^
 "$open = ([System.Management.ManagementObjectSearcher]::new('SELECT CommandLine FROM Win32_Process WHERE Name=''msedge.exe''')).Get() | Where-Object { $_.CommandLine -and $_.CommandLine.IndexOf($profile, [StringComparison]::OrdinalIgnoreCase) -ge 0 };" ^
 "if ($open) { throw 'Close the running Demon Lord development window first.' };" ^
 "if (![IO.File]::Exists($target) -or (Read-Digest $target) -ne $env:DL_SHA256) {" ^
 "  [IO.File]::Copy($env:DL_SOURCE, $temp);" ^
 "  if ((Read-Digest $temp) -ne $env:DL_SHA256) { throw 'Game copy failed verification.' };" ^
 "  if ([IO.File]::Exists($target)) { [IO.File]::Replace($temp, $target, (Join-Path $root ('previous-' + $id + '.html'))) } else { [IO.File]::Move($temp, $target) };" ^
 "};" ^
 "$url = ([uri]$target).AbsoluteUri;" ^
 "$quote = [char]34; [void][Diagnostics.Process]::Start($edge, ('--user-data-dir=' + $quote + $profile + $quote + ' --app=' + $quote + $url + $quote));" ^
 "[Threading.Thread]::Sleep(1200);" ^
 "} finally { $lock.Dispose(); if ([IO.File]::Exists($temp)) { [IO.File]::Delete($temp) } }"
if errorlevel 1 (
  echo Launch failed. Extract the full ZIP and check Microsoft Edge and available disk space.
  pause
  exit /b 1
)
