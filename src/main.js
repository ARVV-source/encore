// Node module to read files
const fs = require('node:fs');
// Node's "spawn": starts another program
const { spawn } = require('node:child_process');
// Node module to build file paths
const path = require('node:path');
// Electron parts: app (the application), BrowserWindow (windows), components (castLabs DRM module),
// ipcMain (receives messages from pages), session (cookies and session) and shell (opens the default browser)
const { app, BrowserWindow, components, ipcMain, session, shell } = require('electron');
// Our functions to read and save config.json
const { readConfig, saveConfig } = require('./config');
// Our UI strings in each language
const { currentLanguage, strings } = require('./strings');
// Our tray icon
const { createTray, show } = require('./tray');

// Player page
const PLAYER_URL = 'https://music.apple.com';
// Named session; "persist:" saves it to disk so the login survives closing the app
const PARTITION = 'persist:encore';
// Maximum time to prepare the DRM: 2 minutes, in milliseconds
const MAX_WAIT = 120_000;
// Flag we add when we restart ourselves, to avoid restarting forever
const RESTART_FLAG = '--drm-just-installed';
// Code that runs inside the page to load big playlists faster
const FAST_LOAD = fs.readFileSync(path.join(__dirname, 'fast-load.js'), 'utf8');
// Styles added to the page to save CPU and battery (see light.css)
const LIGHT_CSS = fs.readFileSync(path.join(__dirname, 'light.css'), 'utf8');

// Small window (splash or welcome); starts empty
let localWindow = null;
// Player window; starts empty
let mainWindow = null;
// True when we are really quitting; false when we only hide the window
let quitting = false;

// Same security options for every window
const SECURITY = {
  // The page and the preload live in separate worlds
  contextIsolation: true,
  // The page cannot use Node (read files, etc.)
  nodeIntegration: false,
  // The page runs inside the operating system's sandbox
  sandbox: true,
// End of the options
};

// Tells whether an address belongs to Apple and uses https
function isAppleUrl(address) {
  // "try" because the address may be malformed
  try {
    // Splits the address into parts: protocol and host
    const { protocol, hostname } = new URL(address);
    // Accepts apple.com and its subdomains, such as idmsa.apple.com
    return protocol === 'https:' && (hostname === 'apple.com' || hostname.endsWith('.apple.com'));
  // If the address could not be read
  } catch {
    // We do not trust it
    return false;
  }
}

// Opens a small window with one of our local pages
function openLocalWindow(file, width, height) {
  // Keeps the previous one to close it later (closing it first would leave no windows and end the app)
  const previous = localWindow;
  // Creates the new window
  const window = new BrowserWindow({
    // Width in pixels
    width,
    // Height in pixels
    height,
    // No title bar
    frame: false,
    // Cannot be resized
    resizable: false,
    // Same color as the page, so it does not flash white
    backgroundColor: '#17151c',
    // Security, plus the preload that creates "window.encore"
    webPreferences: { ...SECURITY, preload: path.join(__dirname, 'preload.js') },
  // End of the window options
  });
  // Remembers it as the current local window
  localWindow = window;
  // When it closes, forgets it, but only if it is still the current one
  window.on('closed', () => { if (localWindow === window) localWindow = null; });
  // Closes the previous one if it existed
  previous?.close();
  // Loads the page and reports when it finishes
  return window.loadFile(path.join(__dirname, file));
}

// Sends a status message to the splash, if it is still open
function showStatus(text, error = false) {
  // "?." avoids an error if the window no longer exists
  localWindow?.webContents.send('splash:status', { text, error });
}

// Waits for the DRM module, but gives up if it takes too long
async function waitForDrm() {
  // Holds the timer so we can cancel it
  let timer;
  // Promise that fails when time runs out
  const timeout = new Promise((_resolve, reject) => {
    // Schedules the failure
    timer = setTimeout(() => reject(new Error('Timed out')), MAX_WAIT);
  // End of the promise
  });
  // "try...finally" makes sure the timer is cleared
  try {
    // Whatever happens first wins: DRM ready or the time limit
    return await Promise.race([components.whenReady(), timeout]);
  // This always runs, whether it went well or not
  } finally {
    // Cancels the timer
    clearTimeout(timer);
  }
}

// Closes the app and opens it again (app.relaunch crashes in castLabs Electron 45.5.0 on Linux)
function restart() {
  // "quit" happens at the very end, after the windows are closed
  app.once('quit', () => {
    // For an AppImage we must open that file; otherwise, the same program that is running
    const program = process.env.APPIMAGE ?? process.execPath;
    // Same arguments as now, plus the flag
    const args = [...process.argv.slice(1), RESTART_FLAG];
    // Releases the single-instance lock; otherwise the new copy would think another one is open
    app.releaseSingleInstanceLock();
    // Copies the environment variables so we can change them
    const env = { ...process.env };
    // Electron adds this variable by itself, and with it the new copy crashes on launch
    delete env.CHROME_DESKTOP;
    // The new copy is independent from this one; "unref" keeps this one from waiting for it
    spawn(program, args, { detached: true, stdio: 'ignore', env }).unref();
  // End of what happens on quit
  });
  // Starts quitting
  app.quit();
}

// Prepares the DRM and decides which screen comes next
async function prepare() {
  // Puts the splash in loading mode
  showStatus(strings().preparing);
  // This can fail, for example with no internet
  try {
    // Waits until the DRM is ready
    const results = await waitForDrm();
    // "updated" means it was just downloaded in this launch
    const justInstalled = results.some((component) => component.status === 'updated');
    // On Linux, a freshly downloaded DRM only works after restarting the app
    if (process.platform === 'linux' && justInstalled && !process.argv.includes(RESTART_FLAG)) {
      // Closes this copy and opens another one
      restart();
      // Stops here
      return;
    }
  // If something failed
  } catch (error) {
    // Leaves the details in the terminal
    console.error('Could not prepare the DRM:', error, error.errors ?? '');
    // Shows the error and the retry button
    showStatus(strings().prepareError, true);
    // Stops here: the player never opens without DRM
    return;
  }
  // If the splash was closed while loading, opens nothing else
  if (!localWindow) return;
  // If the user already signed in once, goes straight to the player
  if (readConfig().onboarded) openPlayer();
  // On first run, shows the welcome screen
  else await openLocalWindow('welcome.html', 460, 320);
}

// Opens the player window
function openPlayer() {
  // If it is already open, does not open another one
  if (mainWindow) return;
  // Creates the window
  mainWindow = new BrowserWindow({
    // Initial width
    width: 1200,
    // Initial height
    height: 800,
    // Minimum width
    minWidth: 480,
    // Minimum height
    minHeight: 500,
    // Window name
    title: 'Encore',
    // Hides the menu bar (the Alt key shows it)
    autoHideMenuBar: true,
    // Background while loading
    backgroundColor: '#17151c',
    // Window icon
    icon: path.join(__dirname, 'icons', 'encore.png'),
    // Security and a session saved to disk; no preload, because it is a third-party page
    webPreferences: { ...SECURITY, partition: PARTITION },
  // End of the options
  });
  // Pressing X hides the window and the music keeps playing; it only closes when you choose "Quit"
  mainWindow.on('close', (event) => {
    // If we are really quitting, lets it close
    if (quitting) return;
    // Cancels the close
    event.preventDefault();
    // Hides the window
    mainWindow.hide();
  // End of what happens on X
  });
  // When it closes, forgets it
  mainWindow.on('closed', () => { mainWindow = null; });
  // While music plays, the page asks to confirm before leaving and Electron never closes;
  // "preventDefault" ignores that request and lets the window close
  mainWindow.webContents.on('will-prevent-unload', (event) => event.preventDefault());
  // Every time the page loads, adds the fast playlist loading and the light styles to it
  mainWindow.webContents.on('dom-ready', () => {
    // Runs fast-load.js in the page; errors go to the terminal
    mainWindow.webContents.executeJavaScript(FAST_LOAD).catch((error) => console.error('Fast load:', error.message));
    // Adds light.css to the page; errors go to the terminal
    mainWindow.webContents.insertCSS(LIGHT_CSS).catch((error) => console.error('Light styles:', error.message));
  // End of what happens on load
  });
  // Puts the icon next to the clock
  createTray(mainWindow);
  // Decides what to do when the page wants to open another window
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    // Apple pages (for example, the login) open inside the app
    if (isAppleUrl(url)) return { action: 'allow' };
    // Other web pages go to the default browser
    if (/^https?:/.test(url)) shell.openExternal(url);
    // And they do not open here
    return { action: 'deny' };
  // End of the rule
  });
  // Loads the player; if it fails, logs it in the terminal
  mainWindow.loadURL(PLAYER_URL).catch((error) => console.error('Page did not load:', error.message));
  // Closes the splash or the welcome screen
  localWindow?.close();
}

// Detects the first sign-in
function watchSignIn() {
  // Takes the cookies of our session
  const { cookies } = session.fromPartition(PARTITION);
  // Runs every time a cookie changes
  cookies.on('changed', (_event, cookie, _cause, removed) => {
    // "media-user-token" is the cookie that appears on sign-in; ignores the others
    if (removed || cookie.name !== 'media-user-token' || !cookie.value) return;
    // Remembers that the welcome screen is no longer needed
    if (!readConfig().onboarded) saveConfig({ onboarded: true });
    // Saves the cookies to disk right away
    cookies.flushStore();
  // End of the function
  });
}

// When a local page asks for its strings, answers with the current language
ipcMain.on('strings', (event) => { event.returnValue = { language: currentLanguage(), strings: strings() }; });
// When "Retry" is pressed, prepares again
ipcMain.on('splash:retry', prepare);
// When "Sign in" is pressed, opens the player
ipcMain.on('welcome:sign-in', openPlayer);
// When there are no windows left, ends the app
app.on('window-all-closed', () => app.quit());
// Right before quitting, marks the quit as real
app.on('before-quit', () => { quitting = true; });

// On Windows the GPU process used ~360 MB on Home; drawing without it saves ~30% RAM for a little more CPU
// (not on Linux: there the extra CPU costs laptop battery). Must run before the app is ready
if (process.platform === 'win32') app.disableHardwareAcceleration();

// Asks to be the only open copy; returns false if another one exists
if (!app.requestSingleInstanceLock()) {
  // Another copy is open: this one quits
  app.quit();
// This is the only copy
} else {
  // If you try to open another one, shows the one that is already open
  app.on('second-instance', () => {
    // The player if it exists; otherwise, the splash or the welcome screen
    const window = mainWindow ?? localWindow;
    // Brings it to the front
    if (window) show(window);
  // End of the function
  });
  // When Electron is ready, everything starts
  app.whenReady().then(async () => {
    // Starts watching for the sign-in
    watchSignIn();
    // Shows the splash and waits for it to load
    await openLocalWindow('splash.html', 360, 220);
    // Prepares the DRM
    await prepare();
  // End of the startup
  });
}
