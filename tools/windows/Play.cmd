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
 "if ((Get-FileHash -LiteralPath $env:DL_SOURCE -Algorithm SHA256).Hash -ne $env:DL_SHA256) { throw 'Incomplete or mismatched game.html.' };" ^
 "[void][IO.Directory]::CreateDirectory($root);" ^
 "if (![IO.File]::Exists($target) -or (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash -ne $env:DL_SHA256) {" ^
 "  [IO.File]::Copy($env:DL_SOURCE, $temp);" ^
 "  if ((Get-FileHash -LiteralPath $temp -Algorithm SHA256).Hash -ne $env:DL_SHA256) { throw 'Game copy failed verification.' };" ^
 "  if ([IO.File]::Exists($target)) { [IO.File]::Replace($temp, $target, (Join-Path $root ('previous-' + $id + '.html'))) } else { [IO.File]::Move($temp, $target) };" ^
 "};" ^
 "$url = ([uri]$target).AbsoluteUri;" ^
 "& $edge ('--user-data-dir=' + $profile) ('--app=' + $url)"
if errorlevel 1 (
  echo Launch failed. Extract the full ZIP and check Microsoft Edge and available disk space.
  pause
  exit /b 1
)
