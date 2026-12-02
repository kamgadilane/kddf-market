# Test automatique de la caméra (facultatif)
Vérifie `src/components/CameraInput.tsx` dans un vrai Chromium avec une fausse caméra : photo, vidéo (arrêt automatique), annulation, import refusé (> 25 Mo), import .MOV.
Après `npm install`, avec `esbuild` et `playwright` installés :
1. `npx esbuild scripts/test-camera/entry.tsx --bundle --outfile=scripts/test-camera/out.js --alias:@=./src --jsx=automatic --define:process.env.NODE_ENV='"production"'`
2. Adaptez le chemin `/tmp/cam` dans `run.mjs`, puis `node scripts/test-camera/run.mjs`.
Ce test n'est PAS nécessaire pour déployer le site.
