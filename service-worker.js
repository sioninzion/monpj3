const CACHE_NAME = 'mongol-player-v1';

// 앱 실행에 필수인 파일들 — 설치 시 즉시 캐시
const CORE_ASSETS = [
  './index.html',
  './manifest.json',
  './service-worker.js',
  './icon.svg'
];

// ── 설치: 코어 파일 선 캐시 ──────────────────────────────
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

// ── 활성화: 구버전 캐시 삭제 ─────────────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// ── 요청 처리: Cache-First 전략 ─────────────────────────
// 캐시에 있으면 캐시 반환 (오프라인 포함)
// 없으면 네트워크 요청 후 캐시에 저장 (mp3 포함)
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;

      return fetch(event.request)
        .then(response => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache =>
              cache.put(event.request, clone)
            );
          }
          return response;
        })
        .catch(() => {
          // 네비게이션 실패 시 index.html 반환
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('', { status: 503 });
        });
    })
  );
});
