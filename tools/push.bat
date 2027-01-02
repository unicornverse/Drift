@echo off
rem Saves what changed as a version and sends it to GitHub (unicornverse/Drift, main). Uses the GitHub sign-in of this PC.
cd /d "%~dp0.."
echo STARTED %date% %time% > tools\push-log.txt
git add web art docs next app CLAUDE.md README.md .gitignore gradlew.bat tools/push.bat tools/build-phone.bat tools/install-phone.bat tools/build-test.bat tools/build-watch-all.bat tools/make-apk.py tools/checks >> tools\push-log.txt 2>&1
git commit -m "Drift 5.15.0: clear playful places, a second painter so the phone never stops, the golden runaway; a joy in each place, a real black hole, new Fire Max, Stomp, Train and Rewind, the characters in order of power, shells, all places new, a fast first minute, a new loading screen, the king and his guards sleep round the light" >> tools\push-log.txt 2>&1
git push origin main >> tools\push-log.txt 2>&1
echo EXIT=%ERRORLEVEL% >> tools\push-log.txt
type tools\push-log.txt
pause
