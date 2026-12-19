// Módulo de Node para leer archivos
const fs = require('node:fs');
// "spawn" de Node: abre otro programa
const { spawn } = require('node:child_process');
// Módulo de Node para armar rutas
const path = require('node:path');
// Piezas de Electron: app (la aplicación), BrowserWindow (ventanas), components (módulo DRM de castLabs),
// ipcMain (recibe mensajes de las páginas), session (cookies y sesión) y shell (abre el navegador normal)
const { app, BrowserWindow, components, ipcMain, session, shell } = require('electron');
// Nuestras funciones para leer y guardar config.json
const { leerConfig, guardarConfig } = require('./config');
// Nuestros textos en cada idioma
const { idiomaActual, textos } = require('./textos');
// Nuestro icono de la bandeja
const { crearBandeja, mostrar } = require('./bandeja');

// Página del reproductor
const URL_REPRODUCTOR = 'https://music.apple.com';
// Sesión con nombre; "persist:" hace que se guarde en disco y el login sobreviva al cerrar
const PARTICION = 'persist:encore';
// Tiempo máximo para preparar el DRM: 2 minutos, en milisegundos
const ESPERA_MAXIMA = 120_000;
// Marca que nos ponemos al reiniciar solos, para no reiniciar sin fin
const MARCA_REINICIO = '--drm-recien-instalado';
// Código que corre dentro de la página para cargar rápido las playlists grandes
const CARGA_RAPIDA = fs.readFileSync(path.join(__dirname, 'carga-rapida.js'), 'utf8');

// Ventana chica (splash o bienvenida); empieza vacía
let ventanaLocal = null;
// Ventana del reproductor; empieza vacía
let ventanaPrincipal = null;
// Dice si estamos saliendo de verdad (true) o solo escondiendo la ventana (false)
let saliendo = false;

// Opciones de seguridad iguales para todas las ventanas
const SEGURIDAD = {
  // La página y el preload viven en mundos separados
  contextIsolation: true,
  // La página no puede usar Node (leer archivos, etc.)
  nodeIntegration: false,
  // La página corre encerrada por el sistema operativo
  sandbox: true,
// Fin de las opciones
};

// Dice si una dirección es de Apple y usa https
function esDeApple(direccion) {
  // "try" porque la dirección puede venir mal escrita
  try {
    // Separa la dirección en partes: protocolo y dominio
    const { protocol, hostname } = new URL(direccion);
    // Acepta apple.com y sus subdominios, como idmsa.apple.com
    return protocol === 'https:' && (hostname === 'apple.com' || hostname.endsWith('.apple.com'));
  // Si no se pudo leer la dirección
  } catch {
    // No la damos por buena
    return false;
  }
}

// Abre una ventana chica con una de nuestras páginas locales
function abrirVentanaLocal(archivo, ancho, alto) {
  // Guarda la anterior para cerrarla después (si se cierra antes, la app se queda sin ventanas y termina)
  const anterior = ventanaLocal;
  // Crea la ventana nueva
  const ventana = new BrowserWindow({
    // Ancho en pixeles
    width: ancho,
    // Alto en pixeles
    height: alto,
    // Sin barra de título
    frame: false,
    // No se puede cambiar de tamaño
    resizable: false,
    // Mismo color que la página, para que no parpadee en blanco
    backgroundColor: '#17151c',
    // Seguridad, más el preload que crea "window.encore"
    webPreferences: { ...SEGURIDAD, preload: path.join(__dirname, 'preload.js') },
  // Fin de las opciones de la ventana
  });
  // La recordamos como la ventana local actual
  ventanaLocal = ventana;
  // Cuando se cierre, la olvidamos, pero solo si sigue siendo la actual
  ventana.on('closed', () => { if (ventanaLocal === ventana) ventanaLocal = null; });
  // Cierra la anterior si existía
  anterior?.close();
  // Carga la página y avisa cuando termine
  return ventana.loadFile(path.join(__dirname, archivo));
}

// Manda un mensaje al splash, si sigue abierto
function mostrarEstado(texto, error = false) {
  // "?." evita un error si la ventana ya no existe
  ventanaLocal?.webContents.send('splash:estado', { texto, error });
}

// Espera el módulo DRM, pero se rinde si tarda demasiado
async function esperarDRM() {
  // Aquí guardamos el temporizador para poder cancelarlo
  let temporizador;
  // Promesa que falla cuando se acaba el tiempo
  const limite = new Promise((_resolver, rechazar) => {
    // Programa la falla
    temporizador = setTimeout(() => rechazar(new Error('Se acabó el tiempo de espera')), ESPERA_MAXIMA);
  // Fin de la promesa
  });
  // "try...finally" asegura que se limpie el temporizador
  try {
    // Gana lo que pase primero: el DRM listo o el límite de tiempo
    return await Promise.race([components.whenReady(), limite]);
  // Esto corre siempre, haya salido bien o mal
  } finally {
    // Cancela el temporizador
    clearTimeout(temporizador);
  }
}

// Cierra la app y la vuelve a abrir (app.relaunch truena en castLabs Electron 45.5.0 para Linux)
function reiniciar() {
  // "quit" ocurre al final, cuando las ventanas ya cerraron
  app.once('quit', () => {
    // Si es un AppImage, hay que abrir ese archivo; si no, el mismo programa que está corriendo
    const programa = process.env.APPIMAGE ?? process.execPath;
    // Mismos argumentos de ahora, más la marca
    const argumentos = [...process.argv.slice(1), MARCA_REINICIO];
    // Suelta el candado de "una sola copia"; si no, la nueva creería que ya hay otra abierta
    app.releaseSingleInstanceLock();
    // Copia las variables de entorno para poder modificarlas
    const entorno = { ...process.env };
    // Electron agrega esta variable solo, y con ella la copia nueva truena al abrir
    delete entorno.CHROME_DESKTOP;
    // La copia nueva es independiente de esta; "unref" evita que esta la espere
    spawn(programa, argumentos, { detached: true, stdio: 'ignore', env: entorno }).unref();
  // Fin de lo que pasa al cerrar
  });
  // Empieza a cerrar
  app.quit();
}

// Prepara el DRM y decide qué pantalla sigue
async function preparar() {
  // Pone el splash en modo de carga
  mostrarEstado(textos().preparando);
  // Puede fallar, por ejemplo sin internet
  try {
    // Espera a que el DRM esté listo
    const resultados = await esperarDRM();
    // "updated" significa que se acaba de descargar en este arranque
    const recienInstalado = resultados.some((componente) => componente.status === 'updated');
    // En Linux, un DRM recién descargado solo funciona después de reiniciar la app
    if (process.platform === 'linux' && recienInstalado && !process.argv.includes(MARCA_REINICIO)) {
      // Cierra esta copia y abre otra
      reiniciar();
      // No sigue con lo demás
      return;
    }
  // Si algo falló
  } catch (error) {
    // Deja el detalle en la terminal
    console.error('No se pudo preparar el DRM:', error, error.errors ?? '');
    // Muestra el error y el botón de reintentar
    mostrarEstado(textos().errorPreparar, true);
    // No sigue: nunca se abre el reproductor sin DRM
    return;
  }
  // Si cerraron el splash mientras cargaba, no abre nada más
  if (!ventanaLocal) return;
  // Si ya inició sesión alguna vez, va directo al reproductor
  if (leerConfig().onboarded) abrirReproductor();
  // Si es la primera vez, muestra la bienvenida
  else await abrirVentanaLocal('welcome.html', 460, 320);
}

// Abre la ventana del reproductor
function abrirReproductor() {
  // Si ya está abierta, no abre otra
  if (ventanaPrincipal) return;
  // Crea la ventana
  ventanaPrincipal = new BrowserWindow({
    // Ancho inicial
    width: 1200,
    // Alto inicial
    height: 800,
    // Ancho mínimo
    minWidth: 480,
    // Alto mínimo
    minHeight: 500,
    // Nombre de la ventana
    title: 'Encore',
    // Esconde el menú (se ve con la tecla Alt)
    autoHideMenuBar: true,
    // Fondo mientras carga
    backgroundColor: '#17151c',
    // Icono de la ventana
    icon: path.join(__dirname, 'iconos', 'encore.png'),
    // Seguridad y sesión guardada en disco; sin preload, porque es una página ajena
    webPreferences: { ...SEGURIDAD, partition: PARTICION },
  // Fin de las opciones
  });
  // Al presionar la X, esconde la ventana y la música sigue; solo se cierra si elegiste "Salir"
  ventanaPrincipal.on('close', (evento) => {
    // Si estamos saliendo de verdad, deja que se cierre
    if (saliendo) return;
    // Cancela el cierre
    evento.preventDefault();
    // Esconde la ventana
    ventanaPrincipal.hide();
  // Fin de lo que pasa con la X
  });
  // Al cerrarse, la olvidamos
  ventanaPrincipal.on('closed', () => { ventanaPrincipal = null; });
  // Con música sonando, la página pide confirmar antes de salir y Electron se queda sin cerrar;
  // "preventDefault" ignora esa petición y deja que la ventana se cierre
  ventanaPrincipal.webContents.on('will-prevent-unload', (evento) => evento.preventDefault());
  // Cada vez que carga la página, le agrega la carga rápida de playlists
  ventanaPrincipal.webContents.on('dom-ready', () => {
    // Corre el archivo carga-rapida.js en la página; los errores van a la terminal
    ventanaPrincipal.webContents.executeJavaScript(CARGA_RAPIDA).catch((error) => console.error('Carga rápida:', error.message));
  // Fin de lo que pasa al cargar
  });
  // Pone el icono junto al reloj
  crearBandeja(ventanaPrincipal);
  // Decide qué hacer cuando la página quiere abrir otra ventana
  ventanaPrincipal.webContents.setWindowOpenHandler(({ url }) => {
    // Las de Apple (por ejemplo, el login) se abren dentro de la app
    if (esDeApple(url)) return { action: 'allow' };
    // Las demás páginas web van al navegador normal
    if (/^https?:/.test(url)) shell.openExternal(url);
    // Y no se abren aquí
    return { action: 'deny' };
  // Fin de la regla
  });
  // Carga el reproductor; si falla, lo anota en la terminal
  ventanaPrincipal.loadURL(URL_REPRODUCTOR).catch((error) => console.error('No cargó la página:', error.message));
  // Cierra el splash o la bienvenida
  ventanaLocal?.close();
}

// Detecta cuando se inicia sesión por primera vez
function vigilarInicioDeSesion() {
  // Toma las cookies de nuestra sesión
  const { cookies } = session.fromPartition(PARTICION);
  // Corre cada vez que una cookie cambia
  cookies.on('changed', (_evento, cookie, _causa, eliminada) => {
    // "media-user-token" es la cookie que aparece al iniciar sesión; ignora las demás
    if (eliminada || cookie.name !== 'media-user-token' || !cookie.value) return;
    // Recuerda que ya no hay que mostrar la bienvenida
    if (!leerConfig().onboarded) guardarConfig({ onboarded: true });
    // Guarda las cookies en disco de inmediato
    cookies.flushStore();
  // Fin de la función
  });
}

// Cuando una página local pide sus textos, le responde con el idioma actual
ipcMain.on('textos', (evento) => { evento.returnValue = { idioma: idiomaActual(), textos: textos() }; });
// Cuando se presiona "Reintentar", vuelve a preparar
ipcMain.on('splash:reintentar', preparar);
// Cuando se presiona "Iniciar sesión", abre el reproductor
ipcMain.on('welcome:iniciar-sesion', abrirReproductor);
// Cuando ya no hay ventanas, termina la app
app.on('window-all-closed', () => app.quit());
// Justo antes de salir, avisa que el cierre es de verdad
app.on('before-quit', () => { saliendo = true; });

// Pide ser la única copia abierta; regresa false si ya hay otra
if (!app.requestSingleInstanceLock()) {
  // Ya hay una abierta: esta se cierra
  app.quit();
// Esta es la única copia
} else {
  // Si intentas abrir otra, muestra la que ya está
  app.on('second-instance', () => {
    // El reproductor si ya existe; si no, el splash o la bienvenida
    const ventana = ventanaPrincipal ?? ventanaLocal;
    // La pone al frente
    if (ventana) mostrar(ventana);
  // Fin de la función
  });
  // Cuando Electron está listo, empieza todo
  app.whenReady().then(async () => {
    // Empieza a vigilar el login
    vigilarInicioDeSesion();
    // Muestra el splash y espera a que cargue
    await abrirVentanaLocal('splash.html', 360, 220);
    // Prepara el DRM
    await preparar();
  // Fin del arranque
  });
}
