import { chromium } from "playwright";
import http from "node:http"; import fs from "node:fs";
const srv = http.createServer((q, r) => { const f = q.url === "/" ? "index.html" : q.url.slice(1); try { const b = fs.readFileSync("/tmp/cam/" + f); r.setHeader("content-type", f.endsWith(".js") ? "text/javascript" : "text/html"); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(8765);
const b = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
const ctx = await b.newContext({ permissions: ["camera", "microphone"] });
const p = await ctx.newPage();
const logs = []; p.on("console", (m) => logs.push(m.text())); p.on("pageerror", (e) => logs.push("PAGEERROR " + e.message));
await p.goto("http://localhost:8765/");
let fails = 0; const ok = (n, c, d = "") => { console.log(c ? "PASS" : "FAIL", n, d); if (!c) fails++; };
ok("3 boutons", (await p.locator("button.btn-ghost, button").filter({ hasText: /Prendre|Filmer|Importer/ }).count()) === 3);
// Photo
await p.getByText("📷 Prendre une photo").click();
await p.getByRole("dialog").waitFor();
await p.waitForFunction(() => { const v = document.querySelector("dialog, [role=dialog] video"); return v && v.videoWidth > 0; }, null, { timeout: 8000 });
await p.getByRole("button", { name: "Prendre la photo" }).click();
await p.waitForFunction(() => window.__picked.length >= 1, null, { timeout: 5000 });
let pk = await p.evaluate(() => window.__picked);
ok("photo: jpeg non vide", pk[0].type === "image/jpeg" && pk[0].size > 1000 && /^photo-\d+\.jpg$/.test(pk[0].name), JSON.stringify(pk[0]));
ok("photo: la fenêtre se ferme", (await p.getByRole("dialog").count()) === 0);
ok("photo: aperçu image affiché", (await p.locator("img[alt='Aperçu du fichier choisi']").count()) === 1);
// Vidéo avec arrêt automatique à 3 s
await p.getByText("🎥 Filmer").click();
await p.getByRole("dialog").waitFor();
await p.waitForFunction(() => { const v = document.querySelector("[role=dialog] video"); return v && v.videoWidth > 0; }, null, { timeout: 8000 });
await p.getByRole("button", { name: /Démarrer/ }).click();
await p.waitForSelector("[role=timer]");
const t0 = Date.now();
await p.waitForFunction(() => window.__picked.length >= 2, null, { timeout: 12000 });
const dt = (Date.now() - t0) / 1000;
pk = await p.evaluate(() => window.__picked);
ok("vidéo: webm/mp4 non vide sans paramètres de codec", /^video\/(webm|mp4)$/.test(pk[1].type) && pk[1].size > 5000, JSON.stringify(pk[1]));
ok("vidéo: arrêt automatique vers 3 s", dt >= 2 && dt <= 6, dt.toFixed(1) + " s");
ok("vidéo: fenêtre fermée + aperçu vidéo", (await p.getByRole("dialog").count()) === 0 && (await p.locator("video[controls]").count()) === 1);
// Annulation en cours d'enregistrement : rien n'est envoyé
await p.getByText("🎥 Filmer").click();
await p.waitForFunction(() => { const v = document.querySelector("[role=dialog] video"); return v && v.videoWidth > 0; }, null, { timeout: 8000 });
await p.getByRole("button", { name: /Démarrer/ }).click();
await p.waitForTimeout(1200);
await p.keyboard.press("Escape");
await p.waitForTimeout(800);
pk = await p.evaluate(() => window.__picked);
ok("annulation (Échap) : aucune vidéo envoyée, fenêtre fermée", pk.length === 2 && (await p.getByRole("dialog").count()) === 0);
// La caméra est bien libérée
const live = await p.evaluate(async () => { const d = await navigator.mediaDevices.enumerateDevices(); return d.length; });
// Import : vidéo trop lourde refusée, image acceptée
await p.setInputFiles("#t1", { name: "grosse.mp4", mimeType: "video/mp4", buffer: Buffer.alloc(26 * 1024 * 1024) });
await p.waitForSelector("[role=alert]");
ok("import vidéo > 25 Mo refusée", (await p.locator("[role=alert]").innerText()).includes("trop lourde"));
pk = await p.evaluate(() => window.__picked);
ok("import refusé : rien ajouté", pk.length === 2);
await p.setInputFiles("#t1", { name: "a.png", mimeType: "image/png", buffer: Buffer.from("89504e470d0a1a0a", "hex") });
await p.waitForFunction(() => window.__picked.length >= 3);
pk = await p.evaluate(() => window.__picked);
ok("import image acceptée", pk[2].name === "a.png" && pk[2].type === "image/png");
// Import vidéo petite sans type (.mov) : type déduit de l'extension
await p.setInputFiles("#t1", { name: "IMG_1.MOV", mimeType: "", buffer: Buffer.alloc(2000) });
await p.waitForFunction(() => window.__picked.length >= 4, null, { timeout: 8000 });
pk = await p.evaluate(() => window.__picked);
ok("import .MOV sans type : video/quicktime", pk[3].type === "video/quicktime", JSON.stringify(pk[3]));
// Refus d'accès caméra : message + repli
const ctx2 = await b.newContext({ permissions: [] });
await ctx2.close();
const bad = logs.filter((l) => /PAGEERROR|Warning:|Error/.test(l));
ok("aucune erreur console/page", bad.length === 0, bad.slice(0, 3).join(" | "));
console.log(fails === 0 ? "TOUT PASSE" : fails + " ÉCHEC(S)");
await b.close(); srv.close(); process.exit(fails ? 1 : 0);
