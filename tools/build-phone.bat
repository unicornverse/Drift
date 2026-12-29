@echo off
rem Builds the normal Drift, signed with tools\debug.keystore, so it updates the app on the phone.
rem For a PC whose debug key is not the one the phone app was signed with.
cd /d "%~dp0.."
set "JAVA_HOME=%USERPROFILE%\.jdks\jbr-21.0.11"
if not exist "%JAVA_HOME%\bin\java.exe" set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
if not exist "%JAVA_HOME%\bin\java.exe" for /d %%J in ("%USERPROFILE%\.jdks\*") do set "JAVA_HOME=%%J"
if not exist local.properties (set "S=%LOCALAPPDATA%\Android\Sdk" & call echo sdk.dir=%%S:\=\\%% > local.properties)
echo STARTED %date% %time% > tools\build-log.txt
echo JAVA_HOME=%JAVA_HOME% >> tools\build-log.txt
call gradlew.bat assembleDebug --console=plain >> tools\build-log.txt 2>&1
echo EXIT=%ERRORLEVEL% >> tools\build-log.txt
if exist app\build\outputs\apk\debug\app-debug.apk copy /y app\build\outputs\apk\debug\app-debug.apk tools\Drift.apk >nul
