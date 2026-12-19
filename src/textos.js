// "app" de Electron: nos dice en qué idioma está el sistema
const { app } = require('electron');
// Nuestras funciones para leer y guardar config.json
const { leerConfig, guardarConfig } = require('./config');

// Todos los textos que ve el usuario, en cada idioma
const TEXTOS = {
  // Español
  es: {
    // Splash: mientras carga
    preparando: 'Preparando el reproductor…',
    // Splash: si algo falló
    errorPreparar: 'No se pudo preparar el reproductor. Revisa tu internet e inténtalo de nuevo.',
    // Splash: botón de reintentar
    reintentar: 'Reintentar',
    // Bienvenida: título
    bienvenida: 'Bienvenido a Encore',
    // Bienvenida: explicación
    explicacion: 'Inicia sesión con tu cuenta para escuchar tu música.',
    // Bienvenida: aclaración
    unaVez: 'Solo lo haces una vez.',
    // Bienvenida: botón
    iniciarSesion: 'Iniciar sesión',
    // Menú del icono: reproducir o pausar
    alternar: 'Reproducir / Pausar',
    // Menú del icono: canción siguiente
    siguiente: 'Siguiente',
    // Menú del icono: canción anterior
    anterior: 'Anterior',
    // Menú del icono: mostrar u ocultar la ventana
    mostrarOcultar: 'Mostrar / Ocultar',
    // Menú del icono: cambiar idioma
    idioma: 'Idioma',
    // Menú del icono: cerrar la app
    salir: 'Salir',
  // Fin del español
  },
  // Inglés: las mismas claves, en el mismo orden
  en: {
    // Splash: mientras carga
    preparando: 'Preparing player…',
    // Splash: si algo falló
    errorPreparar: "Couldn't prepare the player. Check your internet connection and try again.",
    // Splash: botón de reintentar
    reintentar: 'Retry',
    // Bienvenida: título
    bienvenida: 'Welcome to Encore',
    // Bienvenida: explicación
    explicacion: 'Sign in with your account to listen to your music.',
    // Bienvenida: aclaración
    unaVez: 'You only need to do this once.',
    // Bienvenida: botón
    iniciarSesion: 'Sign in',
    // Menú del icono: reproducir o pausar
    alternar: 'Play / Pause',
    // Menú del icono: canción siguiente
    siguiente: 'Next',
    // Menú del icono: canción anterior
    anterior: 'Previous',
    // Menú del icono: mostrar u ocultar la ventana
    mostrarOcultar: 'Show / Hide',
    // Menú del icono: cambiar idioma
    idioma: 'Language',
    // Menú del icono: cerrar la app
    salir: 'Quit',
  // Fin del inglés
  },
// Fin de los textos
};

// Dice qué idioma usar: "es" o "en"
function idiomaActual() {
  // Idioma que eligió el usuario, si ya eligió uno
  const { idioma } = leerConfig();
  // Si es uno de los que tenemos, usa ese
  if (Object.hasOwn(TEXTOS, idioma ?? '')) return idioma;
  // Si no ha elegido, usa el del sistema: español si es español; inglés para los demás
  return app.getLocale().startsWith('es') ? 'es' : 'en';
}

// Regresa los textos del idioma actual
function textos() {
  // Busca el grupo de textos por su clave
  return TEXTOS[idiomaActual()];
}

// Guarda el idioma elegido
function cambiarIdioma(idioma) {
  // Lo escribe en config.json, sin borrar lo demás
  guardarConfig({ idioma });
}

// Deja estas funciones disponibles para otros archivos
module.exports = { idiomaActual, textos, cambiarIdioma };
