/* ==========================================================================
   Dijital Seyyah — Anadolu Seyahatnamesi Service Worker
   Cache Versioning: dijital-seyyah-v3
   Strategy:
     - Network-first for HTML documents, JS scripts, and JSON data
     - Cache-first for static assets (CSS, SVG, images, fonts, manifest)
   ========================================================================== */

const CACHE_VERSION = 'dijital-seyyah-v111';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './css/anadolu-atlas.css?v=78',
  './css/anadolu-atlas-ext.css?v=83',
  './css/anadolu-atlas-masterpiece.css?v=92',
  './css/anadolu-atlas-utopia.css?v=104',
  './css/anadolu-atlas-redesign.css?v=105',
  './css/anadolu-atlas-noble.css?v=111',
  './web_data.js?v=75',
  './js/anadolu-atlas.js?v=111',
  './js/monuments-catalog.js?v=70',
  './js/atlas/atlas-playback-poster.js?v=70',
  './js/atlas/atlas-spotlight.js?v=111',
  './js/atlas/atlas-dossier-pro.js?v=70',
  './js/atlas/atlas-scrollytelling.js?v=70',
  './js/atlas/atlas-heritage-curator.js?v=70',
  './js/atlas/atlas-culture-libraries.js?v=70',
  './js/atlas/atlas-compare-matrix.js?v=70',
  './js/atlas/atlas-analytics-ledger.js?v=70',
  './js/atlas/atlas-data-studio.js?v=70',
  './js/atlas/atlas-manifesto-rank.js?v=71',
  './js/atlas/atlas-personal-identity.js?v=77',
  './js/atlas/atlas-passport-certificate.js?v=73',
  './js/atlas/atlas-anatolia-quiz.js?v=73',
  './js/atlas/atlas-library-pomodoro.js?v=77',
  './js/atlas/atlas-visit-tracker.js?v=76',
  './js/atlas/atlas-five-day-planner.js?v=76',
  './js/atlas/atlas-ontology-prologue.js?v=79',
  './js/atlas/atlas-philosophy-sanctuary.js?v=78',
  './js/atlas/atlas-chapter-router.js?v=103',
  './js/atlas/atlas-ux-chrome.js?v=89',
  './js/ai-core.js?v=80',
  './js/atlas/atlas-seyyah-ai.js?v=102',
  './js/atlas/atlas-community.js?v=92',
  './js/atlas/utopia-live-telemetry.js?v=100',
  './js/atlas/utopia-celestial-sky.js?v=111',
  './js/atlas/utopia-soundscape.js?v=100',
  './js/atlas/utopia-3d-globe.js?v=100',
  './js/atlas/utopia-timeline-atlas.js?v=100',
  './js/atlas/utopia-voice-narrator.js?v=100',
  './js/atlas/utopia-postcard-studio.js?v=100',
  './js/atlas/utopia-expedition-sim.js?v=100',
  './js/atlas/utopia-cursor-kinematics.js?v=100',
  './js/github-portfolio-data.js?v=110',
  './js/repo-deep-archive.js?v=110',
  './js/repo-full-readmes.js?v=110',
  './js/repo-extended-readmes.js?v=110',
  './js/atlas/utopia-github-ecosystem.js?v=111',
  './js/atlas/utopia-architect-hq.js?v=111',
  './js/atlas/utopia-curriculum-lab.js?v=105',
  './js/atlas/utopia-kulliyat-nexus.js?v=111',
  './js/atlas/utopia-vision-orchestrator.js?v=103',
  './js/atlas/utopia-noble-stage.js?v=111',
  './manifest.json',
  './assets/svg-turkiye-haritasi.svg',
  './assets/logo.svg',
  './assets/logo.png',
  './assets/favicon.png',
  './assets/banner.jpg',
  './assets/og-cover.jpg'
];

/**
 * Determine whether a request should use network-first strategy
 * (HTML navigations, CSS stylesheets, JavaScript modules/data, JSON files).
 */
function isNetworkFirstRequest(request, url) {
  if (request.mode === 'navigate') {
    return true;
  }
  const pathname = url.pathname.toLowerCase();
  return (
    pathname.endsWith('/') ||
    pathname.endsWith('.html') ||
    pathname.endsWith('.htm') ||
    pathname.endsWith('.css') ||
    pathname.endsWith('.js') ||
    pathname.endsWith('.mjs') ||
    pathname.endsWith('.json')
  );
}

/**
 * Determine whether a response is safe to store in the cache.
 */
function isCacheableResponse(response) {
  return (
    response &&
    response.status === 200 &&
    (response.type === 'basic' || response.type === 'cors')
  );
}

/**
 * Install: Pre-cache core shell assets resiliently and activate immediately.
 */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_ASSETS.map((assetUrl) =>
            cache.add(new Request(assetUrl, { cache: 'reload' }))
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

/**
 * Activate: Remove all outdated caches and claim active clients.
 */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_VERSION)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

/**
 * Network-first strategy with cache fallback.
 */
async function networkFirst(request) {
  const cache = await caches.open(CACHE_VERSION);
  try {
    const networkResponse = await fetch(request);
    if (isCacheableResponse(networkResponse)) {
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (err) {
    const cachedResponse = await cache.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    if (request.mode === 'navigate') {
      const fallback = await cache.match('./index.html');
      if (fallback) {
        return fallback;
      }
    }
    throw err;
  }
}

/**
 * Cache-first strategy with background/network fill on miss.
 */
async function cacheFirst(request) {
  const cache = await caches.open(CACHE_VERSION);
  const cachedResponse = await cache.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }
  const networkResponse = await fetch(request);
  if (isCacheableResponse(networkResponse)) {
    cache.put(request, networkResponse.clone());
  }
  return networkResponse;
}

/**
 * Fetch: Intercept GET requests on http/https same-origin URLs.
 */
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') {
    return;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch (_) {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return;
  }

  if (url.origin !== self.location.origin) {
    return;
  }

  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/.netlify/')) {
    return;
  }

  if (isNetworkFirstRequest(request, url)) {
    event.respondWith(networkFirst(request));
  } else {
    event.respondWith(cacheFirst(request));
  }
});

/**
 * Optional message channel for controlled updates.
 */
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
