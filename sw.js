const CACHE = 'tomato-v2';
const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './brain-fog.html',
  './brain-fog-manifest.json',
  './icon-brain.svg'
];

// 安装时预缓存核心文件
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

// 激活时清理旧缓存
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// 请求拦截：Cache First（优先缓存，CDN 资源也一并缓存）
self.addEventListener('fetch', e => {
  // 只处理 GET 请求
  if (e.request.method !== 'GET') return;

  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;

      return fetch(e.request).then(res => {
        // 只缓存成功的响应（包括 CDN 资源）
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => {
        // 离线时兜底返回主页
        if (e.request.destination === 'document') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
