@echo off
rem Saves the work on Drift and sends it to GitHub (unicornverse/Drift, main). Double-click it. It never overwrites what is on GitHub.
cd /d "%~dp0"
set "GIT=git"
where git >nul 2>nul || set "GIT=%ProgramFiles%\Git\cmd\git.exe"
"%GIT%" --version >nul 2>nul || goto nogit
if exist .git\index.lock del /q .git\index.lock
"%GIT%" add -A .gitattributes .gitignore CLAUDE.md AGENTS.md HANDOFF.md README.md app docs web next build.gradle.kts settings.gradle.kts gradle.properties gradle tools/push.bat tools/build-phone.bat tools/build-test.bat save-to-github.bat
if errorlevel 1 goto bad
"%GIT%" diff --cached --quiet || "%GIT%" commit -m "Drift 4.6.1: back to 4.6, new characters in next/ (not in the app yet)"
if errorlevel 1 goto bad
echo.
echo Sending to GitHub. If a window asks you to sign in, sign in to GitHub.
"%GIT%" push origin HEAD:main
if errorlevel 1 goto bad
echo.
echo DONE. Everything is on GitHub.
pause
exit /b 0
:nogit
echo Git was not found. In Android Studio use: Git, Commit, then Git, Push.
pause
exit /b 1
:bad
echo.
echo It did not work. Nothing is lost. Send a picture of this window to Claude.
pause
exit /b 1
