/* ============================================================================
   PDC WelfarePay — Service Worker (PWA Shell Caching & Native Notifications)
   ตำแหน่งไฟล์: วางไว้ในโฟลเดอร์หลักชั้นเดียวกับ index.html และ manifest.json
   ============================================================================ */

const CACHE_NAME = 'pdc-welfarepay-v9';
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

// 1. ติดตั้ง Service Worker และเก็บแคชโครงสร้างแอปหลัก (แยกแคชทีละไฟล์เพื่อไม่ให้ล้มเหลวหากยังไม่ได้วางไฟล์ PNG)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(APP_SHELL_FILES.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

// 2. ล้างแคชเวอร์ชันเก่าทั้งหมดทันทีเมื่อมีการอัปเดต
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 3. กลยุทธ์ Network-First (ดึงไฟล์ใหม่ล่าสุดจากเซิร์ฟเวอร์เสมอ และข้าม API ของ Supabase)
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // ห้ามแคชคำขอฐานข้อมูล Supabase หรือ API ภายนอก
  if (url.hostname.includes('supabase.co') || url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    fetch(req)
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
