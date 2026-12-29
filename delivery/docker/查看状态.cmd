@echo off
setlocal
chcp 65001 >nul
pushd "%~dp0" || exit /b 1
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File ".\classroom.ps1" -Action Status
set "code=%errorlevel%"
popd
echo.
pause
exit /b %code%
