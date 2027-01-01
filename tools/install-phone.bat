@echo off
rem Builds Drift and installs it over the app on the phone. Scores stay. The phone must be connected (Wireless debugging or cable).
cd /d "%~dp0.."
set "JAVA_HOME=%USERPROFILE%\.jdks\jbr-21.0.11"
if not exist "%JAVA_HOME%\bin\java.exe" set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
if not exist "%JAVA_HOME%\bin\java.exe" for /d %%J in ("%USERPROFILE%\.jdks\*") do set "JAVA_HOME=%%J"
echo STARTED %date% %time% > tools\build-log.txt
call gradlew.bat installDebug --console=plain >> tools\build-log.txt 2>&1
echo EXIT=%ERRORLEVEL% >> tools\build-log.txt
type tools\build-log.txt
pause
