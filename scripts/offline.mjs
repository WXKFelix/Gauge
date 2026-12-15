import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

// Cache only the immutable build and bundled public assets. No user data or API responses.
const files = ["/", "/land.svg", "/logo.svg", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png",
  ...readdirSync("dist/assets").map(file => "/assets/" + file)];
const hash = createHash("sha256");
for (const file of files) hash.update(readFileSync("dist" + (file === "/" ? "/index.html" : file)));
writeFileSync("dist/sw.js", `
const cacheName = "bearing-shell-${hash.digest("hex").slice(0,16)}";
const files = ${JSON.stringify(files)};
self.addEventListener("install", e => e.waitUntil(caches.open(cacheName).then(c => c.addAll(files))));
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith("bearing-shell-") && key !== cacheName) await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin || !files.includes(url.pathname)) return;
  e.respondWith(caches.open(cacheName).then(async c => (await c.match(url.pathname)) || fetch(e.request)));
});
`);
