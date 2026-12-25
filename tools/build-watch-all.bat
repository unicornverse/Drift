@echo off
rem One watcher for every project in this folder. Leave it open while Claude works.
rem Drop install.flag / rebuild.flag / release.flag in <Project>\tools\ and that project is built there.
rem Output goes to <Project>\tools\build-log.txt, exactly like each project's own watcher.
title All projects - build watcher
cd /d "%~dp0.."
set "ROOT=%CD%"
set "JAVA_HOME=%USERPROFILE%\.jdks\jbr-21.0.11"
if not exist "%JAVA_HOME%\bin\java.exe" set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
if not exist "%JAVA_HOME%\bin\java.exe" set "JAVA_HOME="
echo Watching every project under %ROOT% (close this window to stop)

:loop
echo %date% %time% > "%ROOT%\tools\watcher.alive"
for /d %%P in ("%ROOT%\*") do (
  if exist "%%P\tools\install.flag" call :run "%%P" install.flag installDebug
  if exist "%%P\tools\release.flag" call :run "%%P" release.flag assembleRelease
  if exist "%%P\tools\rebuild.flag" call :run "%%P" rebuild.flag assembleDebug
)
timeout /t 2 /nobreak >nul
goto loop

:run
pushd "%~1"
del "tools\%~2"
echo [%time%] %~nx1: %~3
echo STARTED %date% %time% > tools\build-log.txt
call "%CD%\gradlew.bat" %~3 --console=plain -q >> tools\build-log.txt 2>&1
echo EXIT=%ERRORLEVEL% >> tools\build-log.txt
echo [%time%] Done.
popd
exit /b
