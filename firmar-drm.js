// "execFileSync" de Node: corre otro programa y espera a que termine
const { execFileSync } = require('node:child_process');
// Módulo de Node para saber cuál es la carpeta del usuario
const os = require('node:os');
// Módulo de Node para armar rutas
const path = require('node:path');

// Python que tiene instalada la herramienta de firma (castlabs-evs); se puede cambiar con la variable EVS_PYTHON
const PYTHON = process.env.EVS_PYTHON ?? path.join(os.homedir(), '.venvs', 'evs', 'Scripts', 'python.exe');

// electron-builder llama a esta función y le pasa los datos del empaquetado
module.exports = async (contexto) => {
  // Solo Windows necesita esta firma; en Linux no existe
  if (contexto.electronPlatformName !== 'win32') return;
  // Corre una orden de la herramienta sobre la carpeta que contiene Encore.exe;
  // "--no-ask" = si falta la cuenta, falla en vez de quedarse esperando; "inherit" = muestra sus mensajes aquí
  const evs = (orden) => execFileSync(PYTHON, ['-m', 'castlabs_evs.vmp', '--no-ask', orden, contexto.appOutDir], { stdio: 'inherit' });
  // Pide la firma; si falla, se detiene todo y no se crea un instalador sin firmar
  evs('sign-pkg');
  // Comprueba que la firma quedó bien
  evs('verify-pkg');
// Fin de la función
};
