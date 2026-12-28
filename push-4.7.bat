@echo off
rem Drift 4.7: saves it on GitHub (main) and builds the app.
cd /d "%~dp0"
set "GIT=git"
where git >nul 2>nul || set "GIT=%ProgramFiles%\Git\cmd\git.exe"
"%GIT%" switch main 2>nul || "%GIT%" switch master
"%GIT%" add -A .gitignore CLAUDE.md app docs web push-4.7.bat
"%GIT%" diff --cached --quiet || "%GIT%" commit -m "Drift 4.7: new forms, characters alive, Max powers, boosts from the notebook"
if errorlevel 1 goto bad
echo Sending to GitHub. If a window asks you to sign in, sign in to GitHub.
"%GIT%" push
if errorlevel 1 goto bad
echo Saved on GitHub. Now building the app...
call gradlew.bat assembleDebug
if errorlevel 1 goto nobuild
where adb >nul 2>nul && adb install -r app\build\outputs\apk\debug\app-debug.apk
echo.
echo DONE. The app is in app\build\outputs\apk\debug\app-debug.apk
pause
exit /b 0
:nobuild
echo Saved on GitHub, but the app could not be built on this PC. Use the app file Claude sent.
pause
exit /b 0
:bad
echo It did not work. Nothing is lost. Send a picture of this window to Claude.
pause
exit /b 1
