// contextBridge pasa funciones a la página de forma segura; ipcRenderer manda mensajes al proceso principal
const { contextBridge, ipcRenderer } = require('electron');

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
