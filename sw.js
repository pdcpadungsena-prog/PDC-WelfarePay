/* ============================================================================
   PDC WelfarePay — Service Worker (Auto-Update PWA Caching & Notifications)
   ตำแหน่งไฟล์: วางไว้ในโฟลเดอร์หลักชั้นเดียวกับ index.html และ manifest.json
   เวอร์ชันแคช: v12 (รองรับ Auto-Update ตรวจสอบไฟล์ใหม่จากโฮสต์อัตโนมัติทุกครั้งที่ออนไลน์)
   ============================================================================ */

const CACHE_NAME = 'pdc-welfarepay-v12';
const APP_SHELL_FILES = [
  './',
  './index.html',
  './member.html',
  './admin.html',
  './chairman.html',
  './style.css',
  './api.js',
  './a4-templates.js',
  './manifest.json',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './icon.svg'
];

// 1. ติดตั้ง Service Worker โดยบังคับดึงไฟล์ใหม่จากเซิร์ฟเวอร์ (ไม่ใช้ HTTP Cache เก่า) แล้วเปิดใช้งานทันที
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(
        APP_SHELL_FILES.map((url) =>
          fetch(url, { cache: 'no-cache', credentials: 'same-origin' })
            .then((res) => (res && res.ok ? cache.put(url, res) : null))
        )
      ))
      .then(() => self.skipWaiting())
  );
});

// 2. ล้างแคชเวอร์ชันเก่าทั้งหมดทันที และเข้าควบคุมทุกแท็บที่เปิดอยู่โดยอัตโนมัติ
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 3. กลยุทธ์ Network-First + Revalidate (เช็กไฟล์ใหม่กับโฮสต์เสมอ แม้ไม่ได้เปลี่ยนเลขเวอร์ชันใน sw.js)
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') return;

  const url = new URL(req.url);
  // ห้ามแคชคำขอฐานข้อมูล Supabase หรือ API ภายนอก
  if (url.hostname.includes('supabase.co') || url.origin !== self.location.origin) {
    return;
  }

  // ใช้ cache: 'no-cache' กับไฟล์หน้าเว็บ/สคริปต์/สไตล์ เพื่อเช็กไฟล์อัปเดตล่าสุดกับโฮสต์เสมอ
  const isAssetFile = /\.(png|jpg|jpeg|webp|svg|ico|woff2?)$/i.test(url.pathname);
  const networkFetch = isAssetFile
    ? fetch(req)
    : fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' });

  event.respondWith(
    networkFetch
      .then((res) => {
        if (res && res.status === 200) {
          const cloned = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, cloned)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});

// 4. รองรับการกดเปิดหน้าต่างแอปเมื่อผู้ใช้แตะที่แถบแจ้งเตือนบนมือถือ/คอมพิวเตอร์
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './index.html';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});

// 5. รองรับ Web Push Event (สำหรับเชื่อมต่อ Supabase Edge Function Push ในอนาคต)
self.addEventListener('push', (event) => {
  let payload = {
    title: 'PDC WelfarePay',
    body: 'คุณมีการแจ้งเตือนใหม่จากระบบสวัสดิการครู',
    url: './index.html'
  };
  try {
    if (event.data) {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    }
  } catch (e) {
    if (event.data) payload.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: './icon-192.png',
      badge: './icon-192.png',
      vibrate: [150, 80, 150],
      data: { url: payload.url }
    })
  );
});

// 6. รองรับคำสั่งบังคับอัปเดตทันทีจากหน้าเว็บ (api.js)
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
