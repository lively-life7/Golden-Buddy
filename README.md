# 🐕 Golden Buddy

A little golden retriever who lives in the bottom-right corner of your screen.

- Always on top, but clicks go straight through to whatever is behind it, except on the dog.
- Sits facing you in a soft pastel style, wags, tilts its head, does spins and takes naps.
- **Hover over the dog** for buttons to **feed** it, give it **water**, **throw the ball** (it jumps and catches it, then drops it so you can click the ball again) or **pet** it.
- It slowly gets hungry, thirsty and bored. The rings around the buttons show how full each need is, and the dog will tell you when it needs something.
- **Click the dog to pet it** (hearts!). Petting a sleeping dog wakes it up.
- When you close the lid the dog runs off; when you open the laptop it runs back in to say hi.
- Starts automatically when you log in (you can switch that off in the tray menu).
- Tray / menu-bar icon: pet, feed, water, play ball, spin, nap time, hide/show, start at login, quit.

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

