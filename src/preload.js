// contextBridge safely passes functions to the page; ipcRenderer sends messages to the main process
const { contextBridge, ipcRenderer } = require('electron');

// Asks the main process for the language and its strings, and waits for the answer before showing the page
const { language, strings } = ipcRenderer.sendSync('strings');

// When the page exists, fills in its strings
window.addEventListener('DOMContentLoaded', () => {
  // Sets the page language (screen readers use it)
  document.documentElement.lang = language;
  // Finds every element with "data-string" and gives it its string
  for (const element of document.querySelectorAll('[data-string]')) element.textContent = strings[element.dataset.string];
// End of the function
});

// Creates "window.encore" in our local pages, with only these three functions
contextBridge.exposeInMainWorld('encore', {
  // Asks to retry preparing the player
  retry: () => ipcRenderer.send('splash:retry'),
  // Reports that the "Sign in" button was pressed
  signIn: () => ipcRenderer.send('welcome:sign-in'),
  // Runs "callback" every time the main process sends a new status
  onStatus: (callback) => ipcRenderer.on('splash:status', (_event, status) => callback(status)),
// End of the function list
});
