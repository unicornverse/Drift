@echo off
rem Saves what changed as a version and sends it to GitHub (unicornverse/Drift, main). Uses the GitHub sign-in of this PC.
cd /d "%~dp0.."
echo STARTED %date% %time% > tools\push-log.txt
git add web art docs next app CLAUDE.md README.md .gitignore gradlew.bat tools/push.bat tools/build-phone.bat tools/build-test.bat tools/build-watch-all.bat tools/make-apk.py tools/checks >> tools\push-log.txt 2>&1
git commit -m "Notes for the next one: a story in which we are the good one, pictures of the story" >> tools\push-log.txt 2>&1
git fetch origin >> tools\push-log.txt 2>&1
rem One time only: GitHub had 5.7.0 from the work PC. Everything in it is in 5.9.0 too. Take the merge line out after the first push that works.
git merge -s ours 072f1606b6671c06e419635a79e1f62691b71b46 -m "5.7.0 from the work PC (all of it is already in 5.9.0)" >> tools\push-log.txt 2>&1
git push origin main >> tools\push-log.txt 2>&1
echo EXIT=%ERRORLEVEL% >> tools\push-log.txt
type tools\push-log.txt
pause
