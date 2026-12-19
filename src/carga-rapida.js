// Este archivo corre dentro de la página del reproductor, no en Electron.
// La página pide las playlists de 100 en 100 canciones y en fila; aquí adelantamos las partes que faltan.

// Función que se ejecuta sola, para no dejar variables sueltas en la página
(() => {
  // Si ya se instaló en esta página, no lo repite
  if (window.__encoreCargaRapida) return;
  // Marca que ya quedó instalado
  window.__encoreCargaRapida = true;

  // Canciones por parte (lo que usa la página)
  const POR_PARTE = 100;
  // Cuántas partes se piden al mismo tiempo
  const A_LA_VEZ = 6;
  // Cuánto se guarda una parte adelantada si nadie la usa: 1 minuto
  const CADUCA = 60_000;
  // Reconoce las direcciones de canciones de una playlist de tu biblioteca
  const ES_PLAYLIST = /^\/v1\/me\/library\/playlists\/[^/]+\/tracks$/;

  // Guarda la función original para pedir cosas por internet
  const fetchOriginal = window.fetch;
  // Partes ya pedidas: dirección → respuesta en camino
  const adelantadas = new Map();

  // Pide por adelantado las partes que siguen después de "primera"
  function adelantar(peticion, primera, total) {
    // Lista de direcciones por pedir
    const pendientes = [];
    // Avanza de 100 en 100 hasta el total
    for (let inicio = POR_PARTE * 2; inicio < total; inicio += POR_PARTE) {
      // Copia la dirección de la primera parte
      const direccion = new URL(primera);
      // Cambia desde qué canción empieza
      direccion.searchParams.set('offset', inicio);
      // La agrega a la lista si no se había pedido
      if (!adelantadas.has(direccion.href)) pendientes.push(direccion.href);
    }
    // Para cada dirección, crea una promesa que se cumplirá cuando llegue su respuesta
    const trabajos = pendientes.map((direccion) => {
      // Aquí queda la función que cumple la promesa
      let entregar;
      // La guarda desde ya, para que la página la encuentre aunque no haya llegado
      adelantadas.set(direccion, new Promise((resolver) => { entregar = resolver; }));
      // La borra después de un minuto, para no usar datos viejos
      setTimeout(() => adelantadas.delete(direccion), CADUCA);
      // Regresa la dirección y su función de entrega
      return { direccion, entregar };
    // Fin de la lista de trabajos
    });
    // Un "trabajador" toma direcciones de la lista hasta que se acaban
    const trabajador = async () => {
      // Mientras queden trabajos
      while (trabajos.length) {
        // Toma el primero
        const { direccion, entregar } = trabajos.shift();
        // Pide esa parte con los mismos permisos que usó la página; si falla, entrega "null"
        entregar(await fetchOriginal(direccion, {
          // Encabezados iguales a los de la petición de la página
          headers: peticion.headers,
          // Mismo manejo de cookies
          credentials: peticion.credentials,
        // Si no hubo internet, "null"
        }).catch(() => null));
      }
    };
    // Arranca 6 trabajadores al mismo tiempo
    for (let i = 0; i < A_LA_VEZ; i++) trabajador();
  }

  // Reemplaza la función de la página por la nuestra
  window.fetch = async function (recurso, opciones) {
    // Solo nos interesan las peticiones completas (objeto Request), de lectura y sin opciones extra
    if (!(recurso instanceof Request) || recurso.method !== 'GET' || opciones) return fetchOriginal.apply(this, arguments);
    // Separa la dirección en partes
    const direccion = new URL(recurso.url);
    // Si no es una playlist de la biblioteca o no va de 100 en 100, no la tocamos
    if (!ES_PLAYLIST.test(direccion.pathname) || direccion.searchParams.get('limit') !== String(POR_PARTE)) return fetchOriginal.apply(this, arguments);

    // Busca si esta parte ya se pidió por adelantado
    const adelantada = adelantadas.get(direccion.href);
    // Si existe
    if (adelantada) {
      // La saca, porque cada respuesta solo se puede leer una vez
      adelantadas.delete(direccion.href);
      // Espera a que llegue
      const respuesta = await adelantada;
      // Si llegó bien, la usa; si no, sigue y la pide normal
      if (respuesta?.ok) return respuesta;
    }

    // Pide la parte de forma normal
    const respuesta = await fetchOriginal.apply(this, arguments);
    // Si es la segunda parte (la primera viene junto con la playlist), adelanta las demás
    if (respuesta.ok && direccion.searchParams.get('offset') === String(POR_PARTE)) {
      // Lee una copia para saber cuántas canciones hay en total
      respuesta.clone().json()
        // Adelanta solo si la página informó el total
        .then((datos) => { if (datos.meta?.total) adelantar(recurso, direccion, datos.meta.total); })
        // Si algo falla, no pasa nada: la página sigue cargando a su ritmo
        .catch(() => {});
    }
    // Entrega la respuesta a la página
    return respuesta;
  // Fin de nuestra versión de "fetch"
  };
// Ejecuta la función
})();
