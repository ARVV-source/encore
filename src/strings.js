// Electron's "app": tells us the system language
const { app } = require('electron');
// Our functions to read and save config.json
const { readConfig, saveConfig } = require('./config');

// Every string the user sees, in each language
const STRINGS = {
  // Spanish
  es: {
    // Splash: while loading
    preparing: 'Preparando el reproductor…',
    // Splash: if something failed
    prepareError: 'No se pudo preparar el reproductor. Revisa tu internet e inténtalo de nuevo.',
    // Splash: retry button
    retry: 'Reintentar',
    // Welcome: title
    welcome: 'Bienvenido a Encore',
    // Welcome: explanation
    explanation: 'Inicia sesión con tu cuenta para escuchar tu música.',
    // Welcome: note
    onlyOnce: 'Solo lo haces una vez.',
    // Welcome: button
    signIn: 'Iniciar sesión',
    // Tray menu: play or pause
    togglePlay: 'Reproducir / Pausar',
    // Tray menu: next song
    next: 'Siguiente',
    // Tray menu: previous song
    previous: 'Anterior',
    // Tray menu: show or hide the window
    showHide: 'Mostrar / Ocultar',
    // Tray menu: change language
    language: 'Idioma',
    // Tray menu: quit the app
    quit: 'Salir',
  // End of Spanish
  },
  // English: the same keys, in the same order
  en: {
    // Splash: while loading
    preparing: 'Preparing player…',
    // Splash: if something failed
    prepareError: "Couldn't prepare the player. Check your internet connection and try again.",
    // Splash: retry button
    retry: 'Retry',
    // Welcome: title
    welcome: 'Welcome to Encore',
    // Welcome: explanation
    explanation: 'Sign in with your account to listen to your music.',
    // Welcome: note
    onlyOnce: 'You only need to do this once.',
    // Welcome: button
    signIn: 'Sign in',
    // Tray menu: play or pause
    togglePlay: 'Play / Pause',
    // Tray menu: next song
    next: 'Next',
    // Tray menu: previous song
    previous: 'Previous',
    // Tray menu: show or hide the window
    showHide: 'Show / Hide',
    // Tray menu: change language
    language: 'Language',
    // Tray menu: quit the app
    quit: 'Quit',
  // End of English
  },
// End of the strings
};

// Tells which language to use: "es" or "en"
function currentLanguage() {
  // Language the user picked; "idioma" is the key used by version 0.1.0, kept so that choice is not lost
  const { language, idioma } = readConfig();
  // The saved choice, new key first
  const chosen = language ?? idioma ?? '';
  // If it is one we have, uses it
  if (Object.hasOwn(STRINGS, chosen)) return chosen;
  // If none was picked, uses the system one: Spanish if it is Spanish; English for everything else
  return app.getLocale().startsWith('es') ? 'es' : 'en';
}

// Returns the strings of the current language
function strings() {
  // Looks up the group of strings by its key
  return STRINGS[currentLanguage()];
}

// Saves the chosen language
function setLanguage(language) {
  // Writes it to config.json without erasing the rest
  saveConfig({ language });
}

// Makes these functions available to other files
module.exports = { currentLanguage, strings, setLanguage };
