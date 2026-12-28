@echo off
rem Saves the work on Drift and sends it to GitHub. Double-click it. It never overwrites what is on GitHub.
cd /d "%~dp0"
set "GIT=git"
where git >nul 2>nul || set "GIT=%ProgramFiles%\Git\cmd\git.exe"
"%GIT%" --version >nul 2>nul || goto nogit
"%GIT%" config user.name >nul || "%GIT%" config user.name "unicornverse"
"%GIT%" config user.email >nul || "%GIT%" config user.email "unicornverse@users.noreply.github.com"
"%GIT%" add .gitattributes CLAUDE.md AGENTS.md HANDOFF.md README.md push-to-github.bat app docs web
"%GIT%" diff --cached --quiet || "%GIT%" commit -m "Drift 4.6: continue with a timer, gift button, worlds, livelier characters, much lighter drawing"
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
