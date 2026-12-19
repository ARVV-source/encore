// Módulo de Node para armar rutas
const path = require('node:path');
// Piezas de Electron: app (la aplicación), Menu (menús) y Tray (icono junto al reloj)
const { app, Menu, Tray } = require('electron');
// Nuestros textos en cada idioma
const { idiomaActual, textos, cambiarIdioma } = require('./textos');

// El icono se guarda aquí afuera; si no, JavaScript lo borraría y desaparecería
let icono = null;

// Órdenes para el reproductor; "r" es el objeto MusicKit de la página
const ORDENES = {
  // Si está sonando, pausa; si no, reproduce
  alternar: 'r.isPlaying ? r.pause() : r.play()',
  // Pasa a la canción siguiente
  siguiente: 'r.skipToNextItem()',
  // Regresa a la canción anterior
  anterior: 'r.skipToPreviousItem()',
// Fin de las órdenes
};

// Manda una orden a la página del reproductor
function controlar(ventana, orden) {
  // Código que correrá en la página: toma el reproductor y ejecuta la orden ("void" = no regresa nada)
  const codigo = `{ const r = MusicKit.getInstance(); void (${ORDENES[orden]}); }`;
  // "true" cuenta como clic del usuario, para que la página permita reproducir; los errores van a la terminal
  ventana.webContents.executeJavaScript(codigo, true).catch((error) => console.error('Control:', error.message));
}

// Muestra la ventana y la pone al frente
function mostrar(ventana) {
  // Si está minimizada, la restaura
  if (ventana.isMinimized()) ventana.restore();
  // La hace visible
  ventana.show();
  // Le da el foco
  ventana.focus();
}

// Esconde la ventana si se ve; si no, la muestra
function alternarVentana(ventana) {
  // Visible y sin minimizar: la esconde
  if (ventana.isVisible() && !ventana.isMinimized()) ventana.hide();
  // En otro caso: la muestra
  else mostrar(ventana);
}

// Arma el menú del clic derecho en el idioma actual
function ponerMenu(ventana) {
  // Textos del idioma actual
  const t = textos();
  // Opción para un idioma: "codigo" es "es" o "en"; "nombre" es como se lee en el menú
  const opcionIdioma = (codigo, nombre) => ({
    // Nombre del idioma
    label: nombre,
    // Opción de tipo "elige una"
    type: 'radio',
    // Marcada si es el idioma actual
    checked: idiomaActual() === codigo,
    // Al elegirla, guarda el idioma y vuelve a armar el menú
    click: () => { cambiarIdioma(codigo); ponerMenu(ventana); },
  // Fin de la opción
  });
  // Crea el menú y se lo pone al icono
  icono.setContextMenu(Menu.buildFromTemplate([
    // Reproducir o pausar
    { label: t.alternar, click: () => controlar(ventana, 'alternar') },
    // Canción siguiente
    { label: t.siguiente, click: () => controlar(ventana, 'siguiente') },
    // Canción anterior
    { label: t.anterior, click: () => controlar(ventana, 'anterior') },
    // Línea divisoria
    { type: 'separator' },
    // Mostrar u ocultar la ventana
    { label: t.mostrarOcultar, click: () => alternarVentana(ventana) },
    // Submenú para elegir idioma; cada uno se muestra en su propio idioma
    { label: t.idioma, submenu: [opcionIdioma('es', 'Español'), opcionIdioma('en', 'English')] },
    // Cerrar la app de verdad
    { label: t.salir, click: () => app.quit() },
  // Fin del menú
  ]));
}

// Crea el icono con su menú
function crearBandeja(ventana) {
  // Si ya existe, no crea otro
  if (icono) return;
  // Crea el icono; en pantallas de alta resolución usa solo el archivo "@2x"
  icono = new Tray(path.join(__dirname, 'iconos', 'bandeja.png'));
  // Texto al pasar el mouse
  icono.setToolTip('Encore');
  // Le pone el menú
  ponerMenu(ventana);
  // Clic normal en el icono: muestra u oculta la ventana
  icono.on('click', () => alternarVentana(ventana));
}

// Deja estas funciones disponibles para main.js
module.exports = { crearBandeja, mostrar };
