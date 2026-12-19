// Busca el texto del mensaje
const mensaje = document.getElementById('mensaje');
// Busca la barra de carga
const barra = document.getElementById('barra');
// Busca el botón de reintentar
const boton = document.getElementById('reintentar');

// Cada vez que el proceso principal manda un estado, actualiza la pantalla
window.encore.alCambiarEstado((estado) => {
  // Muestra el texto recibido
  mensaje.textContent = estado.texto;
  // Esconde la barra si hubo error
  barra.hidden = estado.error;
  // Muestra el botón solo si hubo error
  boton.hidden = !estado.error;
// Fin de la función
});

// Al presionar el botón, pide volver a intentar
boton.addEventListener('click', () => window.encore.reintentar());
