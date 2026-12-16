// EasyPDF instalado como app: guarda a página neste aparelho para abrir logo e sem internet.
// VERSAO é trocada pelo construir-web.mjs; mudar de versão faz o aparelho buscar a nova.
const VERSAO = "2026-12-16 08:35";
const CACHE = `easypdf-${VERSAO}`;
const FICHEIROS = ["./", "./manifest.webmanifest", "./icone-192.png", "./icone-512.png", "./ocr-dados.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHEIROS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith("easypdf-") && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const pedido = e.request;
  if (pedido.method !== "GET" || new URL(pedido.url).origin !== self.location.origin) return;
  // A página abre logo com a versão guardada; a nova vem em segundo plano e fica para a próxima vez.
  // (Antes ia primeiro à internet: depois de o browser esquecer a cópia dele, eram 12 MB a cada abertura.)
  if (pedido.mode === "navigate") {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const guardada = await c.match("./");
      const nova = fetch(pedido).then((r) => { if (r.ok) c.put("./", r.clone()); return r; });
      if (guardada) { e.waitUntil(nova.catch(() => {})); return guardada; }
      return nova;
    }));
    return;
  }
  e.respondWith(caches.match(pedido, { ignoreSearch: true }).then((r) => r || fetch(pedido)));
});
