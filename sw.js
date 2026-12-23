const CACHE_NAME = 'magma-sextant-v2';
const ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './css/base.css',
  './css/hud.css',
  './css/menus.css',
  './css/responsive.css',
  './lib/phaser.min.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './js/main.js',
  './js/config/constants.js',
  './js/config/levels.js',
  './js/assets/textureUtils.js',
  './js/assets/tileTextures.js',
  './js/assets/entityTextures.js',
  './js/assets/textureFactory.js',
  './js/controls/touchJoystick.js',
  './js/controls/keyboardControls.js',
  './js/controls/inputController.js',
  './js/entities/playerController.js',
  './js/systems/audio.js',
  './js/systems/storage.js',
  './js/systems/mapGenerator.js',
  './js/systems/resourceManager.js',
  './js/systems/craftingSystem.js',
  './js/systems/missionSystem.js',
  './js/systems/buildingSystem.js',
  './js/systems/survivalSystem.js',
  './js/scenes/BootScene.js',
  './js/scenes/GameScene.js',
  './js/ui/hudController.js',
  './js/ui/menuController.js',
  './js/ui/modalController.js',
  './js/ui/uiManager.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return res;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
