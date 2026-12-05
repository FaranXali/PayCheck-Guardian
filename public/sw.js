const CACHE_NAME = 'paycheck-guardian-v2';
const SHARE_TEMP_CACHE = 'paycheck-share-temp-v1';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon.svg',
  '/icon-192.png',
  '/icon-512.png',
];

const memoryShareStore = new Map();

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey)),
        ),
      ),
  );
  self.clients.claim();
});

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function storeTransientShare(shareId, payload) {
  memoryShareStore.set(shareId, payload);
  try {
    const cache = await caches.open(SHARE_TEMP_CACHE);
    const key = `/_share-payload?id=${encodeURIComponent(shareId)}`;
    await cache.put(
      key,
      new Response(JSON.stringify(payload), {
        headers: { 'Content-Type': 'application/json' },
      }),
    );
  } catch {
    // Keep memoryShareStore fallback if Cache API is unavailable.
  }
}

async function consumeTransientShare(shareId) {
  const fromMemory = memoryShareStore.get(shareId) || null;
  memoryShareStore.delete(shareId);

  try {
    const cache = await caches.open(SHARE_TEMP_CACHE);
    const key = `/_share-payload?id=${encodeURIComponent(shareId)}`;
    const matched = await cache.match(key);
    await cache.delete(key);
    if (matched) {
      return await matched.json();
    }
  } catch {
    // Ignore cache errors and return memory fallback.
  }

  return fromMemory;
}

async function handleShareTargetPost(request) {
  const shareId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  try {
    const formData = await request.formData();
    const title = String(formData.get('title') || '').trim();
    const text = String(formData.get('text') || '').trim();
    const url = String(formData.get('url') || '').trim();
    const mediaEntries = formData.getAll('media');
    const media =
      mediaEntries.find(
        (item) => item && typeof item === 'object' && 'arrayBuffer' in item && item.size > 0,
      ) || null;

    const payload = {
      title,
      text,
      url,
      fileName: '',
      fileType: '',
      fileBase64: '',
      unsupportedFile: false,
    };

    if (media && typeof media === 'object' && 'arrayBuffer' in media && media.size > 0) {
      const fileType = String(media.type || '');
      const fileName = String(media.name || 'shared-image');
      if (fileType && !fileType.startsWith('image/')) {
        payload.unsupportedFile = true;
        payload.fileName = fileName;
        payload.fileType = fileType;
      } else {
        const buffer = await media.arrayBuffer();
        payload.fileName = fileName;
        payload.fileType = fileType || 'image/png';
        payload.fileBase64 = arrayBufferToBase64(buffer);
      }
    }

    await storeTransientShare(shareId, payload);
  } catch {
    await storeTransientShare(shareId, {
      title: '',
      text: '',
      url: '',
      fileName: '',
      fileType: '',
      fileBase64: '',
      unsupportedFile: false,
      readError: true,
    });
  }

  return Response.redirect(`/?share=${encodeURIComponent(shareId)}`, 303);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    return;
  }

  // Handle incoming Android Share Target POST requests transiently.
  if (url.pathname === '/share-target' && request.method === 'POST') {
    event.respondWith(handleShareTargetPost(request));
    return;
  }

  // Handle one-time client retrieval of the transient share payload.
  if (url.pathname === '/_share-payload' && request.method === 'GET') {
    const shareId = url.searchParams.get('id') || '';
    event.respondWith(
      consumeTransientShare(shareId).then((payload) => {
        if (!payload) {
          return new Response(JSON.stringify({ empty: true }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(JSON.stringify(payload), {
          status: 200,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        });
      }),
    );
    return;
  }

  // Handle GET /share-target fallback cleanly by forwarding params to /.
  if (url.pathname === '/share-target' && request.method === 'GET') {
    const targetUrl = new URL('/', self.location.origin);
    for (const key of ['title', 'text', 'url']) {
      const value = url.searchParams.get(key);
      if (value) targetUrl.searchParams.set(key, value);
    }
    event.respondWith(Response.redirect(targetUrl.toString(), 303));
    return;
  }

  if (request.method !== 'GET' || url.pathname.startsWith('/api/')) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
          return response;
        })
        .catch(() => caches.match('/index.html')),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});
