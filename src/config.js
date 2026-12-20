// Node module to read and write files
const fs = require('node:fs');
// Node module to build paths that work on Linux and Windows
const path = require('node:path');
// Electron's "app": tells us where to save the user's data
const { app } = require('electron');

// Returns the full path of config.json
function configPath() {
  // userData is the app's own folder (on Linux: ~/.config/Encore)
  return path.join(app.getPath('userData'), 'config.json');
}

// Reads the saved settings
function readConfig() {
  // "try" attempts something that can fail
  try {
    // Reads the file as text and turns it into a JavaScript object
    return JSON.parse(fs.readFileSync(configPath(), 'utf8'));
  // If the file does not exist (first run) or is damaged, we land here
  } catch {
    // Returns the initial values: not signed in yet
    return { onboarded: false };
  }
}

// Saves changes without erasing what was already there
function saveConfig(changes) {
  // Merges what was saved with the new changes (the new ones win)
  const updated = { ...readConfig(), ...changes };
  // Writes it as JSON text, indented with 2 spaces so it is readable
  fs.writeFileSync(configPath(), JSON.stringify(updated, null, 2));
}

// Makes these two functions available to other files
module.exports = { readConfig, saveConfig };
