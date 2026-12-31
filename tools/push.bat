@echo off
rem Saves what changed as a version and sends it to GitHub (unicornverse/Drift, main). Uses the GitHub sign-in of this PC.
cd /d "%~dp0.."
echo STARTED %date% %time% > tools\push-log.txt
git add web art docs next app CLAUDE.md README.md .gitignore gradlew.bat tools/push.bat tools/build-phone.bat tools/build-test.bat tools/build-watch-all.bat tools/make-apk.py tools/checks >> tools\push-log.txt 2>&1
git commit -m "Drift 5.9.0: a new king and a clear losing scene, the story of the little thief of light, Fly, Shots and Fireworks, a new water wave, boosts have pages like the characters, play and pause in the previews" >> tools\push-log.txt 2>&1
git push origin main >> tools\push-log.txt 2>&1
echo EXIT=%ERRORLEVEL% >> tools\push-log.txt
type tools\push-log.txt
pause
