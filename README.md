<p align="center">
  <img src="src/icons/encore.png" width="128" alt="Encore icon">
</p>

<h1 align="center">Encore</h1>

<p align="center">
  A desktop music player for <b>Windows</b> and <b>Linux</b> that works with your Apple Music subscription.<br>
  Full-song playback, tray controls and media keys, in its own window.
</p>

<p align="center">
  <a href="https://github.com/ARVV-source/terreverte-encore/releases/latest"><b>⬇ Download</b></a> ·
  <a href="README.es.md">Leer en español</a>
</p>

> Encore is an independent project. It is **not** affiliated with, endorsed by or sponsored by Apple Inc. Apple Music is a trademark of Apple Inc.

## Why Encore?

There is no official Apple Music app for Linux. On Windows, Encore is an alternative if the official app gives you trouble, or if you want the same app on Windows and Linux. Encore opens the Apple Music web player in a dedicated window and adds what a browser tab can't do: it lives in the system tray, answers your keyboard's media keys and keeps playing when you close the window.

## Features

- 🎵 **Full songs**, not 30-second previews (protected playback with Widevine DRM).
- 🔑 **Sign in once.** Your session is remembered between launches.
- 🖱️ **Tray menu:** play/pause, next, previous, show/hide, language, quit.
- ⌨️ **Media keys** on your keyboard or headphones work out of the box.
- 🪟 **Closing the window keeps the music playing.** Quit from the tray icon.
- ⚡ **Big playlists load faster** than in the browser.
- 🌎 **English and Spanish**, picked automatically from your system (you can change it in the tray menu).

## What you need

- An **active Apple Music subscription**. Without one (or without signing in) you'll only hear previews.
- **Windows 10 or 11** (64-bit), or a **64-bit Linux** distribution.
- An internet connection. The first launch downloads a small DRM component.

## Install

Go to the [latest release](https://github.com/ARVV-source/terreverte-encore/releases/latest) and download the file for your system.

### Windows

Pick **one** of the two installers (they install the same app):

| File | Use it if… |
|------|------------|
| `Encore-Setup-x.y.z.exe` | You just want to install it. Recommended. |
| `Encore-x.y.z.msi` | You prefer MSI packages (for example, to deploy with company tools). |

1. Double-click the file you downloaded.
2. Windows may show **"Windows protected your PC"**. This happens because Encore is a small free project without a paid Microsoft certificate. Click **More info** → **Run anyway**.
3. Encore opens by itself when it's done. You'll also find it in the Start menu and on your desktop.

### Linux

Encore ships as an **AppImage**: a single file that runs on most distributions (Ubuntu, Fedora, Debian, Arch, Mint, openSUSE…) with nothing to install.

1. Download `Encore-x.y.z.AppImage`.
2. Make it executable: right-click → **Properties** → **Permissions** → allow running it as a program.
   Or in a terminal:
   ```bash
   chmod +x Encore-*.AppImage
   ```
3. Double-click it, or run `./Encore-*.AppImage`.

## First launch

1. Encore shows **"Preparing player…"** while it downloads the DRM component. This takes a few seconds, and only the first time. On Linux, Encore may restart itself once at this step; that's expected.
2. Click **Sign in** and log in with your Apple Account, as you would on the website.
3. Play something. That's it: next time Encore opens straight to your music.

## Troubleshooting

**I only hear 30-second previews.**
You're not signed in, or your account has no active subscription. Check the account icon in the bottom-left corner.

**"An error occurred" when I press play.**
Make sure only one copy of Encore is running: quit it from the tray icon and open it again from the Start menu or your app launcher.

**"Couldn't prepare the player".**
Encore couldn't download the DRM component. Check your connection (and any firewall or proxy) and press **Retry**.

**I closed the window and the music keeps playing.**
That's on purpose. Use **Quit** in the tray icon menu to close Encore completely.

**Can I download songs to listen offline?**
No. The Apple Music web player doesn't offer offline downloads, so Encore can't either.

## Privacy

Encore doesn't collect, send or store anything about you. Sign-in happens on Apple's own login page, and your session stays on your computer, in:

- Windows: `%APPDATA%\Encore`
- Linux: `~/.config/Encore`

## Uninstall

- **Windows:** Settings → Apps → Installed apps → Encore → Uninstall.
- **Linux:** delete the `.AppImage` file.

To also remove your session and settings, delete the folder listed under [Privacy](#privacy).

## Build from source

You need [Node.js](https://nodejs.org/) 20 or newer and Git.

```bash
git clone https://github.com/ARVV-source/terreverte-encore.git
cd terreverte-encore
npm install
npm start
```

Encore is built on [Electron for Content Security](https://github.com/castlabs/electron-releases) by castLabs, an Electron build that includes Widevine. `npm install` downloads it for you.

### Building the Linux AppImage

On Linux, no signing is needed. Run:

```bash
npm run build:linux
```

The AppImage is created in `dist/`.

### Building your own Windows installers

> **Just want to use Encore? Skip this.** The installers on the [Releases](https://github.com/ARVV-source/terreverte-encore/releases) page are already signed and play full songs for everyone.

On Windows, Widevine only plays full songs if the app is **VMP-signed**. If you build Encore yourself, you sign it with your own free account on castLabs' [EVS service](https://github.com/castlabs/electron-releases/wiki/EVS):

1. Install the EVS client in a Python virtual environment:
   ```powershell
   python -m venv $env:USERPROFILE\.venvs\evs
   & $env:USERPROFILE\.venvs\evs\Scripts\python.exe -m pip install --upgrade castlabs-evs
   ```
2. Create your free EVS account (once):
   ```powershell
   & $env:USERPROFILE\.venvs\evs\Scripts\python.exe -m castlabs_evs.account signup
   ```
3. Build:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\build.ps1
   ```
   The script renews your EVS session (it asks for your password only if it expired), builds the app, signs it and creates both installers in `dist/`.

> A build that runs with `npm start` is **not** VMP-signed, so on Windows it plays previews only. Use an installed build to test full songs.

## License

[GNU GPL v3](LICENSE) © ARVV-source. You can use, change and share Encore; if you share a modified version, it must stay open source under the same license.
