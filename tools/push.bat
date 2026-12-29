@echo off
rem Sends every saved version to GitHub (unicornverse/Drift, main). Uses the GitHub sign-in of this PC.
cd /d "%~dp0.."
echo STARTED %date% %time% > tools\push-log.txt
git push origin main >> tools\push-log.txt 2>&1
echo EXIT=%ERRORLEVEL% >> tools\push-log.txt
type tools\push-log.txt
pause
