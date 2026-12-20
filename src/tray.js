// Node module to build file paths
const path = require('node:path');
// Electron parts: app (the application), Menu (menus) and Tray (icon next to the clock)
const { app, Menu, Tray } = require('electron');
// Our UI strings in each language
const { currentLanguage, strings, setLanguage } = require('./strings');

// The icon is kept out here; otherwise JavaScript would garbage-collect it and it would disappear
let icon = null;

// Commands for the player; "r" is the page's MusicKit object
const COMMANDS = {
  // If it is playing, pauses; otherwise, plays
  toggle: 'r.isPlaying ? r.pause() : r.play()',
  // Skips to the next song
  next: 'r.skipToNextItem()',
  // Goes back to the previous song
  previous: 'r.skipToPreviousItem()',
// End of the commands
};

// Sends a command to the player page
function control(window, command) {
  // Code that runs in the page: takes the player and runs the command ("void" = returns nothing)
  const code = `{ const r = MusicKit.getInstance(); void (${COMMANDS[command]}); }`;
  // "true" counts as a user gesture, so the page allows playback; errors go to the terminal
  window.webContents.executeJavaScript(code, true).catch((error) => console.error('Control:', error.message));
}

// Shows the window and brings it to the front
function show(window) {
  // If it is minimized, restores it
  if (window.isMinimized()) window.restore();
  // Makes it visible
  window.show();
  // Gives it focus
  window.focus();
}

// Hides the window if it is visible; otherwise, shows it
function toggleWindow(window) {
  // Visible and not minimized: hides it
  if (window.isVisible() && !window.isMinimized()) window.hide();
  // Otherwise: shows it
  else show(window);
}

// Builds the right-click menu in the current language
function setMenu(window) {
  // Strings of the current language
  const t = strings();
  // Menu item for a language: "code" is "es" or "en"; "name" is how it reads in the menu
  const languageItem = (code, name) => ({
    // Language name
    label: name,
    // "Pick one" item
    type: 'radio',
    // Checked if it is the current language
    checked: currentLanguage() === code,
    // When chosen, saves the language and rebuilds the menu
    click: () => { setLanguage(code); setMenu(window); },
  // End of the item
  });
  // Creates the menu and attaches it to the icon
  icon.setContextMenu(Menu.buildFromTemplate([
    // Play or pause
    { label: t.togglePlay, click: () => control(window, 'toggle') },
    // Next song
    { label: t.next, click: () => control(window, 'next') },
    // Previous song
    { label: t.previous, click: () => control(window, 'previous') },
    // Divider line
    { type: 'separator' },
    // Show or hide the window
    { label: t.showHide, click: () => toggleWindow(window) },
    // Submenu to pick the language; each one is written in its own language
    { label: t.language, submenu: [languageItem('es', 'Español'), languageItem('en', 'English')] },
    // Really quit the app
    { label: t.quit, click: () => app.quit() },
  // End of the menu
  ]));
}

// Creates the icon with its menu
function createTray(window) {
  // If it already exists, does not create another one
  if (icon) return;
  // Creates the icon; on high-resolution screens Electron picks the "@2x" file by itself
  icon = new Tray(path.join(__dirname, 'icons', 'tray.png'));
  // Text shown on mouse hover
  icon.setToolTip('Encore');
  // Attaches the menu
  setMenu(window);
  // Normal click on the icon: shows or hides the window
  icon.on('click', () => toggleWindow(window));
}

// Makes these functions available to main.js
module.exports = { createTray, show };
