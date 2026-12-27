# Drift

A one-finger arcade game for Android. You are a dot made of fire, water, stone or gold. Race forward through levels while black shadows hunt you, trick them into crashing into each other, rest, and double tap to let your power loose. Sixteen characters. Every few seconds you pick one of two boosts.

![The game from first launch to settings](docs/journey.jpg)

Version 4.5.0, package `com.jigar.drift`, Android 8 and up. No libraries, no internet, no ads.

## Run it
- **On a phone:** open this folder in Android Studio and press Run. Android Studio makes `local.properties` for you.
- **In a browser:** open `app/src/main/assets/index.html`. The whole game is that one file.

## Change it
The game is written in `web/`. Never edit `app/src/main/assets/index.html` by hand: it is made from `web/`.
```
cd web
python build.py     # joins everything into the app
node bots.js        # checks that it is still fair
```

## Read next
| File | What is in it |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Start here if you are an AI agent or a new developer: rules, state, next steps |
| [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) | Every rule and number, and why |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How the code parts talk to each other |
| [docs/HISTORY.md](docs/HISTORY.md) | What was tried, what was liked, what was refused |
| [docs/WORKFLOW.md](docs/WORKFLOW.md) | Building, testing, installing over Wi-Fi, releasing |

The font is Unbounded (SIL Open Font License). All art, music and sound are original and made in code.
