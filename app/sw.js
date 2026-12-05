/* DinoGo · offline cache */
const VERSION = "1.3";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./fonts/ZCOOLKuaiLe.woff2",
  "./data/icons/icon-192.png",
  "./data/icons/icon-512.png",
  "./data/icons/apple-touch-icon.png",
  "./images/dino/egg.webp",
  "./images/dino/baby-trex-1.webp",
  "./images/dino/teen-trex-1.webp",
  "./images/dino/super-trex-1.webp",
  "./images/dino/super-trex-2.webp",
  "./images/dino/super-tri-1.webp",
  "./images/dino/super-stego-1.webp",
  "./images/dino/super-brach-1.webp",
  "./images/dino/super-anky-1.webp",
  "./images/dino/super-ptero-1.webp",
  "./images/dino/super-raptor-1.webp",
  "./images/dino/super-mammoth-1.webp",
  "./images/dino/super-saber-1.webp",
  "./images/dino/ultra-trex-1.webp",
  "./images/dino/ultra-trex-2.webp",
  "./images/dino/ultra-trex-3.webp",
  "./images/dino/ultra-trex-4.webp",
  "./images/dino/ultra-trex-5.webp",
  "./images/dino/ultra-trex-6.webp",
  "./images/dino/ultra-trex-7.webp",
  "./images/dino/ultra-trex-8.webp",
  "./images/dino/ultra-tri-1.webp",
  "./images/dino/ultra-tri-2.webp",
  "./images/dino/ultra-tri-3.webp",
  "./images/dino/ultra-stego-1.webp",
  "./images/dino/ultra-stego-2.webp",
  "./images/dino/ultra-brach-1.webp",
  "./images/dino/ultra-brach-2.webp",
  "./images/dino/ultra-anky-1.webp",
  "./images/dino/ultra-anky-2.webp",
  "./images/dino/ultra-ptero-1.webp",
  "./images/dino/ultra-ptero-2.webp",
  "./images/dino/ultra-raptor-1.webp",
  "./images/dino/ultra-para-1.webp",
  "./images/background/jungle.webp",
  "./images/background/sunset.webp",
  "./images/background/night.webp",
  "./images/background/meadow.webp",
  "./images/background/sakura.webp",
  "./images/background/snow.webp",
  "./images/background/canyon.webp",
  "./images/background/theme-animal.webp",
  "./images/background/theme-school.webp",
  "./images/background/theme-travel.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put("./index.html", copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match("./index.html").then((r) => r || caches.match("./")))
    );
    return;
  }
  if (/\.(js|css)$/.test(new URL(req.url).pathname)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res) => {
      if (res && res.status === 200 && new URL(req.url).origin === self.location.origin) {
        const copy = res.clone();
        caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => cached))
  );
});
