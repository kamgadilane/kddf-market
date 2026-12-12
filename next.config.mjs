import { readFileSync } from "node:fs";

/** @type {import('next').NextConfig} */

// En-têtes de sécurité appliqués à toutes les pages.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), payment=(self)" },
];

// Sur Vercel : numéro du commit (change à chaque mise à jour). Ailleurs : numéro de version du package.json.
const version = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")).version;

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Identifiant de cette version du site (même valeur dans le navigateur et sur le serveur) : sert à prévenir les appareils ouverts qu'une mise à jour est disponible.
  env: { NEXT_PUBLIC_BUILD_ID: process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || process.env.BUILD_ID_OVERRIDE || version },
  // Les erreurs TypeScript, elles, font échouer le build (voulu) ; ESLint n'est pas installé : on ne le lance pas pendant le build.
  typescript: { ignoreBuildErrors: false },
  eslint: { ignoreDuringBuilds: true },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**.supabase.co" }],
  },
  // Les URLs de webhooks « /api/webhooks/<passerelle> » (pluriel, celles à saisir chez Fapshi, Flutterwave, NOWPayments)
  // sont des alias des routes /api/webhook/<passerelle> : les deux écritures fonctionnent.
  async rewrites() {
    return [
      { source: "/api/webhooks/nowpayments", destination: "/api/webhook/crypto" },
      { source: "/api/webhooks/:provider", destination: "/api/webhook/:provider" },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // Le service worker ne doit jamais rester en cache : sinon une mise à jour du site n'arrive pas chez les utilisateurs.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        source: "/manifest.json",
        headers: [
          { key: "Content-Type", value: "application/manifest+json; charset=utf-8" },
          { key: "Cache-Control", value: "public, max-age=3600" },
        ],
      },
    ];
  },
};

export default nextConfig;
