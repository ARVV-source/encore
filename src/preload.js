// contextBridge pasa funciones a la página de forma segura; ipcRenderer manda mensajes al proceso principal
const { contextBridge, ipcRenderer } = require('electron');

// Pide al proceso principal el idioma y sus textos, y espera la respuesta antes de mostrar la página
const { idioma, textos } = ipcRenderer.sendSync('textos');

// Cuando la página ya existe, le pone los textos
window.addEventListener('DOMContentLoaded', () => {
  // Indica el idioma de la página (lo usan los lectores de pantalla)
  document.documentElement.lang = idioma;
  // Busca cada elemento con "data-texto" y le pone el texto que le toca
  for (const elemento of document.querySelectorAll('[data-texto]')) elemento.textContent = textos[elemento.dataset.texto];
// Fin de la función
});

// Crea "window.encore" en nuestras páginas locales, solo con estas tres funciones
contextBridge.exposeInMainWorld('encore', {
  // Pide volver a intentar la preparación del reproductor
  reintentar: () => ipcRenderer.send('splash:reintentar'),
  // Avisa que se presionó el botón "Iniciar sesión"
  iniciarSesion: () => ipcRenderer.send('welcome:iniciar-sesion'),
  // Ejecuta "funcion" cada vez que el proceso principal manda un estado nuevo
  alCambiarEstado: (funcion) => ipcRenderer.on('splash:estado', (_evento, estado) => funcion(estado)),
// Fin de la lista de funciones
});
