@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Instalovat.ps1" %*
set "result=%ERRORLEVEL%"
if not "%result%"=="0" echo Instalace se nezdarila.
pause
exit /b %result%
