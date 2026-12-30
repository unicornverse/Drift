# Building, testing, installing, releasing

## What you need
- Android Studio (its own Java is enough) and Android SDK 35.
- Python 3 to join the web files, Node to run the bots.
- For the picture and touch tests: `pip install playwright pillow` and `playwright install chromium`.

## Daily loop
```
cd web
python build.py              # web/ -> app/src/main/assets/index.html
node bots.js                 # balance in all modes; "node bots.js 80 medium" is quicker
node names.js                # no name used twice
node practice.js             # the practice can be finished
python touch.py              # real touches through menus, pause, saves, screen sizes
node fingers.js runs 40       # the tricks and the balance with a model of a real finger; "lab" tests each trick alone
python lesson.py lesson        # plays the practice and the friends screens
python play.py shots         # plays a run and makes shots.png with every screen and universe
cd ..
gradlew.bat installDebug     # Windows; ./gradlew installDebug on Mac and Linux
```
The app file is then at `app/build/outputs/apk/debug/app-debug.apk`.

`play.py` steps through universes by force to photograph them, so universes overlap more than they do in a real run.

## Installing on the phone without a cable (the owner's Windows PC)
The phone is paired with adb over Wi-Fi. A small watcher lets an agent build without a terminal:
1. `tools/build-watch-all.bat` goes in a `tools` folder beside the projects (`AndroidStudioProjects\tools\`), and the owner leaves its window open. It must sit there, not inside this project, because it looks at every project in the folder.
2. While it runs, `AndroidStudioProjects\tools\watcher.alive` is refreshed every few seconds. If that time is old, ask the owner to start it.
3. Put an empty file `Drift\tools\install.flag`. It builds, installs and opens the game.
4. Read `Drift\tools\build-log.txt`. `EXIT=0` means it worked.
5. If `Drift\tools\screencap.flag` holds adb shell lines (for example `am start -n com.jigar.drift/.MainActivity`), a screenshot lands in `tools\screen.png` and the crash log in `tools\crash.txt`.

Do not take the phone's screen while the owner is using it.

## Continuing from another computer
1. `git clone https://github.com/unicornverse/Drift.git`
2. Open the folder in Android Studio and let it sync.
3. `git pull` before you start, commit and push when you stop.

Progress and scores live on the phone, not in the repo. A build from another computer is signed with that computer's debug key, so Android will refuse to install it over the old one. You then have to uninstall first, and that erases the scores.

## Before the Play Store
- Make an own signing key, keep it out of git, and set it in `app/build.gradle.kts`. Release builds use the debug key today.
- Check the icon, make store pictures, and write the privacy text (the game collects nothing and has no internet permission).
- Check the current Play Store target SDK rule. It is 35 here.
- Raise `versionCode` for every upload.
