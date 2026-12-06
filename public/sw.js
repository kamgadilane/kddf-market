// Service worker KDDF Market : site installable + mode hors ligne de base (page d'accueil + page « hors ligne »).
// Règles de sécurité :
//  - on ne met JAMAIS en cache les pages privées ni les API (paiements, téléchargements, comptes) ;
//  - la copie de la page d'accueil est TOUJOURS récupérée SANS cookies (credentials: "omit") : jamais de données d'un compte connecté dans le cache.
const VERSION = "kddf-v5";
const STATIC_CACHE = `${VERSION}-static`;
const PAGES_CACHE = `${VERSION}-pages`;
const OFFLINE_URL = "/offline.html"; // page autonome (HTML + CSS intégrés) : s'affiche correctement même sans réseau
const LOGO_URL = "/logo.png";
const HOME_URL = "/";
const PRIVATE_PREFIXES = ["/api", "/auth", "/dashboard", "/library", "/admin", "/download", "/login", "/checkout", "/panier", "/litige", "/reset-password", "/mot-de-passe-oublie"];

// Copie anonyme d'une page publique (sans cookies) dans le cache des pages.
function cacheAnonymous(url) {
  return fetch(url, { credentials: "omit", redirect: "follow" })
    .then((res) => (res.ok && res.type === "basic" ? caches.open(PAGES_CACHE).then((c) => c.put(url, res)) : undefined))
    .catch(() => undefined);
}

self.addEventListener("install", (event) => {
  // Page d'accueil + page hors ligne mises en cache dès l'installation. Si le réseau est coupé à ce moment-là,
  // le service worker s'installe quand même (la copie sera refaite à la première visite en ligne).
  event.waitUntil(Promise.all([
    cacheAnonymous(HOME_URL),
    cacheAnonymous(OFFLINE_URL),
    caches.open(STATIC_CACHE).then((c) => c.add(LOGO_URL)).catch(() => undefined), // logo : affiché hors ligne
  ]).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (PRIVATE_PREFIXES.some((p) => url.pathname === p || url.pathname.startsWith(p + "/"))) return;

  // Fichiers statiques : cache d'abord
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(STATIC_CACHE).then((c) => c.put(req, copy));
        return res;
      }))
    );
    return;
  }

  // Logo et images optimisées du site (/_next/image) : on montre la copie en cache tout de suite et on la rafraîchit en arrière-plan,
  // pour qu'elles s'affichent aussi hors ligne (le logo de l'en-tête restait cassé sans réseau).
  if (url.pathname === LOGO_URL || url.pathname === "/favicon.ico" || url.pathname === "/_next/image") {
    event.respondWith(
      caches.open(STATIC_CACHE).then((c) =>
        c.match(req).then((hit) => {
          const net = fetch(req).then((res) => {
            if (res.ok) c.put(req, res.clone());
            return res;
          }).catch(() => hit || Response.error());
          return hit || net;
        })
      )
    );
    return;
  }

  // Pages : réseau d'abord ; hors ligne -> page d'accueil en cache (pour "/") sinon page « hors ligne »
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (url.pathname === HOME_URL) event.waitUntil(cacheAnonymous(HOME_URL)); // garde la copie d'accueil à jour
          return res;
        })
        .catch(() =>
          caches.open(PAGES_CACHE).then((c) =>
            (url.pathname === HOME_URL ? c.match(HOME_URL) : Promise.resolve(undefined))
              .then((home) => home || c.match(OFFLINE_URL))
              .then((r) => r || Response.error())
          )
        )
    );
  }
});

// ---------------------------------------------------------------------
// ALERTES PUSH (V4.5) : une notification arrive même quand le site est fermé.
// Le message est envoyé par le serveur (/api/push/send) : { title, body, link, tag, silent }.
//  - site ouvert et visible : on prévient la page (qui joue la cloche et affiche un bandeau) au lieu d'afficher une alerte en double ;
//  - sur iPhone/iPad : une alerte doit TOUJOURS s'afficher (règle d'Apple), sinon l'abonnement est retiré ;
//  - mode silencieux (choix de la personne) : l'alerte s'affiche sans son ni vibration.
// ---------------------------------------------------------------------
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = String(data.title || "KDDF Market").slice(0, 80);
  const body = String(data.body || "").slice(0, 300);
  const link = typeof data.link === "string" ? data.link : null;
  const silent = data.silent === true;
  const ios = /iPad|iPhone|iPod/.test(self.navigator.userAgent || "");

  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    wins.forEach((w) => w.postMessage({ type: "kddf-push", title, body, link }));
    if (!ios && wins.some((w) => w.visibilityState === "visible")) return;
    await self.registration.showNotification(title, {
      body,
      icon: "/icons/icon-192.png",
      tag: typeof data.tag === "string" ? data.tag : "kddf",
      renotify: true,
      silent,
      vibrate: silent ? undefined : [180, 90, 180],
      lang: "fr",
      data: { link },
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const raw = event.notification.data && event.notification.data.link;
  let target = self.location.origin + "/";
  try {
    const u = new URL(raw || "/", self.location.origin);
    if (u.protocol === "https:" || u.protocol === "http:") target = u.href; // jamais javascript: ni autre schéma
  } catch (e) {
    /* lien illisible : accueil */
  }
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const same = new URL(target).origin === self.location.origin;
    if (same) {
      for (const w of wins) {
        if (new URL(w.url).origin === self.location.origin && "focus" in w) {
          await w.focus();
          if ("navigate" in w) await w.navigate(target).catch(() => undefined);
          return;
        }
      }
    }
    await self.clients.openWindow(target);
  })());
});
