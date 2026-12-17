@echo off
setlocal
cd /d "%~dp0"
if not defined GODOT_PATH for /f "delims=" %%G in ('powershell.exe -NoProfile -Command "$r=Get-Content -Encoding UTF8 -LiteralPath (Join-Path $env:USERPROFILE '.codex\config.toml') -ErrorAction SilentlyContinue; foreach($l in $r){if($l -match '^GODOT_PATH\s*='){ $l.Split('=',2)[1].Trim().Trim([char]39).Trim([char]34);break }}"') do set "GODOT_PATH=%%G"
if not exist "%GODOT_PATH%" for %%G in (godot.exe) do set "GODOT_PATH=%%~$PATH:G"
if not exist "%GODOT_PATH%" (
 echo Open godot\project.godot in Godot 4.8 and press F5.
 pause
 exit /b 1
)
if exist "play\GolmokKitchen.pck" (
 start "" "%GODOT_PATH%" --main-pack "%~dp0play\GolmokKitchen.pck"
 exit /b 0
)
if not exist "godot\.godot\imported\kitchen.glb-*.scn" (
 start "" /wait "%GODOT_PATH%" --headless --path godot --import
 if errorlevel 1 exit /b 1
)
start "" "%GODOT_PATH%" --path godot
