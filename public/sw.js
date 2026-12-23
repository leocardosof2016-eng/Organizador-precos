const CACHE_NAME = "organizador-precos-v1.4.0";

const ASSETS_PARA_CACHE = [
  "./",
  "./login.html",
  "./index.html",
  "./admin.html",
  "./css/output.css",
  "./js/firebase-config.js",
  "./js/auth-guard.js",
  "./js/login.js",
  "./js/index.js",
  "./js/admin.js",
  "./manifest.json",
  "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js",
  "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js",
  "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js"
];

// Instala e armazena os arquivos essenciais no cache local
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_PARA_CACHE))
  );
  self.skipWaiting();
});

// Limpa caches antigos ao atualizar a versão
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Intercepta requisições: ignora chamadas da API do banco e serve arquivos do cache
self.addEventListener("fetch", (event) => {
  const url = event.request.url;

  if (
    url.includes("firestore.googleapis.com") ||
    url.includes("identitytoolkit.googleapis.com") ||
    url.includes("securetoken.googleapis.com")
  ) {
    return;
  }

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cachedResponse) => {
      return cachedResponse || fetch(event.request);
    })
  );
});