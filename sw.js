// OVREasy Idea Board phone app: keeps the app's own files on the phone so it opens offline,
// and swaps to a new version as soon as one is published. Board data never goes through here
// (that lives in the app's own storage and on GitHub), and GitHub requests always go to the network.
const CACHE = "ib-1.5.31-d090a9314d";
const FILES = [
 "./",
 "desktop-dialogs.html",
 "desktop-shim.js",
 "desktop.css",
 "desktop.js",
 "drafts.js",
 "fx/eggFx.css",
 "fx/eggFx.js",
 "icons/apple-touch-icon.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/maskable-512.png",
 "index.html",
 "manifest.webmanifest",
 "media/boardHistory.js",
 "media/boardOperations.js",
 "media/ideaGenerator.js",
 "media/lessonsView.js",
 "media/main.js",
 "media/styles.css",
 "mobile/app.js",
 "mobile/draco/draco_decoder.js",
 "mobile/draco/draco_decoder.wasm",
 "mobile/draco/draco_encoder.js",
 "mobile/draco/draco_wasm_wrapper.js",
 "mobile/mobile-ui.js",
 "mobile/mobile.css",
 "mobile/viewer.js",
 "ovi/eggward-brain.js",
 "ovi/eggward-eggs.js",
 "ovi/eggward-facts.js",
 "ovi/eggward-knowledge.js",
 "ovi/ovi-sprite.js",
 "ovi/ovi.css",
 "ovi/ovi.js",
 "ovi/pet-link.js",
 "setup-panel.html",
 "sounds/eggBoardSounds.js",
 "sounds/eggSounds.js"
];

self.addEventListener("install", event =>
    {
        event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
    });

self.addEventListener("activate", event =>
    {
        event.waitUntil(caches.keys()
            .then(keys => Promise.all(keys.filter(key => key.startsWith("ib-") && key !== CACHE).map(key => caches.delete(key))))
            .then(() => self.clients.claim()));
    });

self.addEventListener("message", event =>
    {
        if (event.data === "skip-waiting")
            {
                self.skipWaiting();
            }
    });

self.addEventListener("fetch", event =>
    {
        const url = new URL(event.request.url);

        if (event.request.method !== "GET" || url.origin !== self.location.origin || url.pathname.endsWith("/version.json"))
            {
                return;
            }

        // Models saved by the Models tab.
        if (url.pathname.includes("/__models/"))
            {
                event.respondWith(caches.open("ovreasy-models-v1").then(cache => cache.match(event.request)).then(hit => hit || new Response("", {status: 404})));
                return;
            }

        // The app's files: from the phone first (instant, offline), the network fills anything missing.
        event.respondWith(caches.open(CACHE).then(async cache =>
            {
                const hit = await cache.match(event.request, {ignoreSearch: true});
                if (hit)
                    {
                        return hit;
                    }
                try
                    {
                        return await fetch(event.request);
                    }
                catch
                    {
                        return (await cache.match("./")) || new Response("Offline", {status: 503});
                    }
            }));
    });
