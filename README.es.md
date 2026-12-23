<p align="center">
  <img src="src/icons/encore.png" width="128" alt="Icono de Encore">
</p>

<h1 align="center">Encore</h1>

<p align="center">
  Un reproductor de música de escritorio para <b>Windows</b> y <b>Linux</b> que funciona con tu suscripción de Apple Music.<br>
  Canciones completas, controles en la bandeja y teclas multimedia, en su propia ventana.
</p>

<p align="center">
  <a href="https://github.com/ARVV-source/terreverte-encore/releases/latest"><b>⬇ Descargar</b></a> ·
  <a href="README.md">Read in English</a>
</p>

> Encore es un proyecto independiente. **No** está afiliado, respaldado ni patrocinado por Apple Inc. Apple Music es una marca registrada de Apple Inc.

## ¿Por qué Encore?

No existe una app oficial de Apple Music para Linux. En Windows, Encore es una alternativa si la app oficial te da problemas, o si quieres la misma app en Windows y en Linux. Encore abre el reproductor web de Apple Music en una ventana propia y le agrega lo que una pestaña del navegador no puede: vive en la bandeja del sistema, responde a las teclas multimedia y sigue sonando cuando cierras la ventana.

## Funciones

- 🎵 **Canciones completas**, no muestras de 30 segundos (reproducción protegida con DRM Widevine).
- 🔑 **Inicias sesión una vez.** Tu sesión se recuerda entre usos.
- 🖱️ **Menú en la bandeja:** reproducir/pausar, siguiente, anterior, mostrar/ocultar, idioma, salir.
- ⌨️ **Las teclas multimedia** del teclado o de los audífonos funcionan sin configurar nada.
- 🪟 **Cerrar la ventana no detiene la música.** Para cerrar Encore, usa el icono de la bandeja.
- ⚡ **Las playlists grandes cargan más rápido** que en el navegador.
- 🌎 **Español e inglés**, según el idioma de tu sistema (puedes cambiarlo en el menú de la bandeja).

## Qué necesitas

- Una **suscripción activa de Apple Music**. Sin ella (o sin iniciar sesión) solo escucharás muestras.
- **Windows 10 u 11** (64 bits), o una **distribución Linux de 64 bits**.
- Internet. La primera vez se descarga un pequeño componente de DRM.

## Instalación

Entra al [último release](https://github.com/ARVV-source/terreverte-encore/releases/latest) y baja el archivo para tu sistema.

### Windows

Elige **uno** de los dos instaladores (instalan la misma app):

| Archivo | Úsalo si… |
|---------|-----------|
| `Encore-Setup-x.y.z.exe` | Solo quieres instalarlo. Recomendado. |
| `Encore-x.y.z.msi` | Prefieres paquetes MSI (por ejemplo, para instalarlo con herramientas de empresa). |

1. Dale doble clic al archivo que bajaste.
2. Puede salir **"Windows protegió tu PC"**. Pasa porque Encore es un proyecto pequeño y gratuito sin certificado pagado de Microsoft. Dale a **Más información** → **Ejecutar de todas formas**.
3. Al terminar, Encore se abre solo. También lo encuentras en el menú Inicio y en el escritorio.

### Linux

Encore viene como **AppImage**: un solo archivo que funciona en la mayoría de las distribuciones (Ubuntu, Fedora, Debian, Arch, Mint, openSUSE…) sin instalar nada.

1. Baja `Encore-x.y.z.AppImage`.
2. Hazlo ejecutable: clic derecho → **Propiedades** → **Permisos** → permitir ejecutar como programa.
   O en una terminal:
   ```bash
   chmod +x Encore-*.AppImage
   ```
3. Dale doble clic, o corre `./Encore-*.AppImage`.

## Primer uso

1. Encore muestra **"Preparando el reproductor…"** mientras baja el componente de DRM. Tarda unos segundos y solo pasa la primera vez. En Linux, Encore puede reiniciarse solo una vez en este paso; es normal.
2. Dale a **Iniciar sesión** y entra con tu cuenta de Apple, como en la página web.
3. Pon algo. Listo: la próxima vez Encore abre directo en tu música.

## Problemas comunes

**Solo escucho muestras de 30 segundos.**
No has iniciado sesión, o tu cuenta no tiene suscripción activa. Revisa el icono de tu cuenta abajo a la izquierda.

**Sale "Ocurrió un error" al darle play.**
Asegúrate de que solo haya una copia de Encore abierta: ciérralo desde el icono de la bandeja y vuelve a abrirlo desde el menú Inicio o tu lanzador de apps.

**"No se pudo preparar el reproductor".**
Encore no pudo bajar el componente de DRM. Revisa tu conexión (y cualquier firewall o proxy) y dale a **Reintentar**.

**Cerré la ventana y la música sigue sonando.**
Es a propósito. Usa **Salir** en el menú del icono de la bandeja para cerrar Encore por completo.

**¿Puedo bajar canciones para escucharlas sin internet?**
No. El reproductor web de Apple Music no tiene descargas sin conexión, así que Encore tampoco.

## Privacidad

Encore no recopila, envía ni guarda nada sobre ti. El inicio de sesión ocurre en la página de Apple, y tu sesión se queda en tu computadora, en:

- Windows: `%APPDATA%\Encore`
- Linux: `~/.config/Encore`

## Desinstalar

- **Windows:** Configuración → Aplicaciones → Aplicaciones instaladas → Encore → Desinstalar.
- **Linux:** borra el archivo `.AppImage`.

Para borrar también tu sesión y ajustes, elimina la carpeta que aparece en [Privacidad](#privacidad).

## Compilar desde el código

Necesitas [Node.js](https://nodejs.org/) 20 o más nuevo y Git.

```bash
git clone https://github.com/ARVV-source/terreverte-encore.git
cd terreverte-encore
npm install
npm start
```

Encore usa [Electron for Content Security](https://github.com/castlabs/electron-releases) de castLabs, una versión de Electron que incluye Widevine. `npm install` la baja por ti.

### Armar el AppImage de Linux

En Linux no hace falta firmar nada. Corre:

```bash
npm run build:linux
```

El AppImage queda en `dist/`.

### Armar tus propios instaladores de Windows

> **¿Solo quieres usar Encore? Sáltate esto.** Los instaladores de la página de [Releases](https://github.com/ARVV-source/terreverte-encore/releases) ya vienen firmados y reproducen canciones completas para todos.

En Windows, Widevine solo reproduce canciones completas si la app tiene **firma VMP**. Si compilas Encore tú mismo, la firmas con tu propia cuenta gratis del [servicio EVS](https://github.com/castlabs/electron-releases/wiki/EVS) de castLabs:

1. Instala el cliente de EVS en un entorno virtual de Python:
   ```powershell
   python -m venv $env:USERPROFILE\.venvs\evs
   & $env:USERPROFILE\.venvs\evs\Scripts\python.exe -m pip install --upgrade castlabs-evs
   ```
2. Crea tu cuenta gratis de EVS (una sola vez):
   ```powershell
   & $env:USERPROFILE\.venvs\evs\Scripts\python.exe -m castlabs_evs.account signup
   ```
3. Compila:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\build.ps1
   ```
   El script renueva tu sesión de EVS (solo pide la contraseña si caducó), arma la app, la firma y crea los dos instaladores en `dist/`.

> Lo que corre con `npm start` **no** tiene firma VMP, así que en Windows solo reproduce muestras. Para probar canciones completas, usa una versión instalada.

## Licencia

[GNU GPL v3](LICENSE) © ARVV-source. Puedes usar, cambiar y compartir Encore; si compartes una versión modificada, debe seguir siendo de código abierto con la misma licencia.
