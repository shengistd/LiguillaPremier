
const CACHE_NAME = "liga-jachallera-v2";

const ARCHIVOS_BASE = [
  "./",
  "./index.html",
  "./styles.css",
  "./script.js",
  "./manifest.json",
  "./imagenes/logoshengi.png",
  "./imagenes/icono-192.png",
  "./imagenes/icono-512.png"
];

// Instalar y guardar archivos principales
self.addEventListener("install", event => {

  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ARCHIVOS_BASE);
    })
  );

  self.skipWaiting();
});

// Activar nueva versión y limpiar cachés anteriores
self.addEventListener("activate", event => {

  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      );
    })
  );

  self.clients.claim();
});

// Guardar imágenes y archivos locales consultados
self.addEventListener("fetch", event => {

  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET") return;
  if (url.origin !== self.location.origin) return;

  // Navegación: intentar conexión y usar copia guardada
  if (request.mode === "navigate") {

    event.respondWith(
      fetch(request)
        .then(response => {

          if (response.ok) {
            const copia = response.clone();

            caches.open(CACHE_NAME).then(cache => {
              cache.put("./index.html", copia);
            });
          }

          return response;
        })
        .catch(async () => {
          return await caches.match("./index.html");
        })
    );

    return;
  }

  // Archivos locales: primero caché, después red
  event.respondWith(
    caches.match(request).then(async cached => {

      if (cached) return cached;

      try {

        const response = await fetch(request);

        if (response.ok) {
          const copia = response.clone();

          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, copia);
        }

        return response;

      } catch (error) {

        return new Response("Sin conexión", {
          status: 503,
          headers: {
            "Content-Type": "text/plain; charset=utf-8"
          }
        });

      }

    })
  );

});
