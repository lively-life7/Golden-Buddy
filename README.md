# 🐕 Golden Buddy

A little golden retriever who lives in the bottom-right corner of your screen.

- Sits on top of your taskbar in the bottom-right corner, facing you, in a soft pastel style.
- No talking, just expressions: big shiny eyes, happy squints, a wagging tail, head tilts, spins, naps.
- **Drag the dog** anywhere with your mouse. It swings from your cursor and does a little bounce when you drop it.
- **Hover over the dog** for buttons to **feed** it, give it **water**, **throw the ball** (it jumps and catches it, then drops it so you can click the ball again) or **pet** it. Clicking the dog pets it too (hearts!).
- It slowly gets hungry, thirsty and bored. The rings around the buttons show each need, and when one runs low the dog looks a bit sad and shows a little thought cloud with what it wants.
- When you start the laptop or wake it from sleep, the dog peeks up out of the taskbar, looks around and pops up to greet you. When you close the lid it sinks back down.
- Clicks go straight through to whatever is behind it, except on the dog.
- Starts automatically when you log in (you can switch that off in the tray menu).
- Tray / menu-bar icon: pet, feed, water, play ball, spin, nap time, back to the corner, hide/show, start at login, quit.

## Install

Download the installer for your computer from the **Releases** page:

| OS | File | Notes |
|----|------|-------|
| macOS | `Golden Buddy-x.y.z-universal.dmg` | The app isn't signed, so the first time right-click the app → **Open** → **Open**. If macOS says it's "damaged", run `xattr -cr "/Applications/Golden Buddy.app"` in Terminal. |
| Windows | `Golden Buddy Setup x.y.z.exe` | SmartScreen may warn about an unknown publisher: **More info → Run anyway**. |
| Linux | `Golden Buddy-x.y.z.AppImage` | `chmod +x` it and run it. |

## Develop

```bash
npm install
npm start
```

## Release

Every push to `main` makes GitHub Actions build the Mac, Windows and Linux installers and publish them as release `v<version>` (version from package.json; bump it for a new release).

