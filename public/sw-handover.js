// One-time handover from the first release. That release's worker never asks a waiting worker to
// take over, so the first prompt-mode worker would wait until every window of the app closed,
// which phones rarely do. A worker installing where no prompt-mode worker has run yet (no marker
// cache) takes over at once and reloads the open windows into the new version. Later updates wait
// for the "New rules available" bar as usual.
const MARKER = 'thc-prompt-mode';
let handover = false;
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.has(MARKER).then((seen) => {
      // No marker and no worker in charge is a first install: nothing to hand over from.
      if (seen || !self.registration.active) return;
      handover = true;
      return self.skipWaiting();
    }),
  );
});
self.addEventListener('activate', (event) => {
  const ready = (async () => {
    await caches.open(MARKER);
    if (handover) await self.clients.claim();
  })();
  event.waitUntil(ready);
  // Reload after activation finishes: the reload's requests wait for this worker to be active, so
  // holding activation open for them would deadlock.
  if (handover)
    ready
      .then(() => new Promise((r) => setTimeout(r, 0)))
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then((windows) => Promise.all(windows.map((w) => w.navigate(w.url).catch(() => undefined))));
});
