# Four heroes

A fan-made browser version of LEGO Batman (PSP) for people who own the game: a team of four, instant hero swapping, touch, controller and keyboard, and up to four friends in one room.

**Play:** https://mapletrex.github.io/four-heroes/

You need your own copy of the US version (ULUS-10380) as an `.iso` or `.cso`. It is opened on your device and never uploaded. Nothing from the disc is in this repository, and without your own copy the page cannot start the game.

## Play with friends
Open the menu, tap **Friends**, then **New adventure**, and send the link. Everybody uses their own device and their own copy of the game. The devices talk straight to each other; the free PeerJS service only introduces them.

Every adventure has its own saves, kept on everybody's device and separate from single player. Anybody of the group can open it again later, and the others join with the same code.

## Saves
**Save** in the menu freezes the game at any moment, **Load** wakes it exactly there. It also saves by itself. Saves live in your browser only. The folder `builds` holds every published version of the game code, because a save wakes up in the version that made it.

## iPhone
Tap Share, then **Add to Home Screen**, and open it from there. The game gets the whole screen, keeps its saves and works without internet.

## Credits
- Music decoder: at3_standalone from FFmpeg and PPSSPP, LGPL 2.1 (source in `music-decoder`)
- Connections: PeerJS, MIT

Not made, approved or supported by the companies behind the game. All names and trademarks belong to their owners.
