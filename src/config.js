// Módulo de Node para leer y escribir archivos
const fs = require('node:fs');
// Módulo de Node para armar rutas que sirvan en Linux y en Windows
const path = require('node:path');
// "app" de Electron: nos dice en qué carpeta guardar los datos del usuario
const { app } = require('electron');

// Regresa la ruta completa de config.json
function rutaConfig() {
  // userData es la carpeta propia de la app (en Linux: ~/.config/Encore)
  return path.join(app.getPath('userData'), 'config.json');
}

// Lee la configuración guardada
function leerConfig() {
  // "try" intenta algo que puede fallar
  try {
    // Lee el archivo como texto y lo convierte en objeto de JavaScript
    return JSON.parse(fs.readFileSync(rutaConfig(), 'utf8'));
  // Si el archivo no existe (primera vez) o está dañado, caemos aquí
  } catch {
    // Regresamos los valores iniciales: todavía no ha iniciado sesión
    return { onboarded: false };
  }
}

// Guarda cambios sin borrar lo que ya había
function guardarConfig(cambios) {
  // Junta lo guardado con los cambios nuevos (los nuevos ganan)
  const nueva = { ...leerConfig(), ...cambios };
  // Lo escribe como texto JSON, con sangría de 2 espacios para que sea legible
  fs.writeFileSync(rutaConfig(), JSON.stringify(nueva, null, 2));
}

// Deja estas dos funciones disponibles para otros archivos
module.exports = { leerConfig, guardarConfig };
