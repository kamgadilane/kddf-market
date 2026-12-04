# KDDF Market V4.1 : la caméra partout (photo et vidéo)

## Ce qui change
Partout où l'on pouvait envoyer une photo, on peut maintenant **prendre une photo avec la caméra**, **filmer** (là où la vidéo est utile) **ou importer** un fichier de l'appareil. Trois boutons : « 📷 Prendre une photo », « 🎥 Filmer », « 📁 Importer ».

| Où | Photo | Vidéo |
|---|---|---|
| Photo de profil (caméra avant) | oui | non |
| Logo et bannière de la boutique | oui | non |
| Photos du produit, image de couverture | oui | non |
| **Vidéo du produit** (produit physique, facultative) | non | **oui, nouveau** (30 s, 50 Mo max) |
| **Preuve d'un litige / d'une commande** (acheteur et vendeur connectés) | oui | **oui, nouveau** |
| Avis sur un produit, support, demande « Grossiste vérifié » (CNI, boutique) | oui | non |
| Suivi de commande sans compte (litige) | oui | non |
| Vérification d'identité (V3.9) : recto, verso, vous avec la carte | oui (caméra OU import, au choix) | oui pour « vous avec la carte » (15 s, 25 Mo max) |

- **Sur téléphone et tablette** : « Prendre une photo » et « Filmer » ouvrent **directement l'application caméra de l'appareil**. Après la prise de vue, c'est l'application caméra elle-même qui propose la coche ✓ pour valider (« Utiliser la photo » sur iPhone) et qui ramène sur le site.
- **Sur ordinateur** : la webcam s'ouvre dans la page, avec un aperçu, une **coche ✓ verte en haut à droite pour valider** (ou « Refaire »). Rien n'est envoyé avant la validation.
- **Vidéos** : 30 secondes maximum et **50 Mo maximum** (plafond d'un fichier sur le plan gratuit de Supabase). Avec l'application caméra du téléphone, une vidéo de 30 secondes en haute définition peut dépasser 50 Mo : le site la refuse avec un message clair ; il suffit de filmer plus court ou en qualité standard. Avec la webcam, la vidéo est automatiquement légère (environ 4 Mo pour 30 secondes).
- **Vidéo du produit** : lecteur sur la fiche du produit. **Preuves de litige** : l'administrateur les lit directement dans Admin > Litiges (espace privé, liens temporaires).
- **Important** : `next.config.mjs` interdisait la caméra et le micro (`Permissions-Policy`). C'est corrigé (`camera=(self), microphone=(self)` : seulement votre site).

## Installation (site déjà en ligne en V4.0) : SQL d'abord, code ensuite
1. **Supabase > SQL Editor** : coller `supabase/mise-a-jour-camera.sql` > **Run** (« Success »). Sans danger si lancé deux fois. **Si vous l'aviez déjà lancé : relancez-le**, il passe la limite des vidéos de 25 à 50 Mo. Il ajoute la colonne `products.video_url`, crée le bucket public `product-videos` et autorise les vidéos dans le bucket privé `disputes`.
2. Si un message « STOCKAGE » apparaît : dans Storage, créez à la main un bucket **public** `product-videos` (50 Mo, types video/mp4, video/webm, video/quicktime), et dans le bucket `disputes` autorisez ces trois types vidéo et 50 Mo.
3. `supabase/verifier-installation.sql` : toutes les lignes « OK ».
4. **GitHub** : remplacer les fichiers par ceux du zip (surtout `src`, `supabase`, `next.config.mjs`, `package.json`). Vercel redéploie.
5. Test : `TEST-REEL.md`, section G.

Nouvelle installation : `schema.sql` en entier (contient tout).

## Limites à connaître
- La caméra exige **HTTPS** (Vercel le fournit) et l'**autorisation** de l'utilisateur. Si elle est refusée, un message explique quoi faire et « Importer » reste possible.
- Une vidéo filmée sur ordinateur/Android est en WebM ; sur iPhone en MP4 ou MOV. Les MOV importés se lisent surtout sur Safari. Le format conseillé est « Filmer » depuis le site.
- Les vidéos de produit ne sont pas supprimées du stockage si le produit est supprimé (elles restent comptées dans le plan gratuit de 1 Go) : à nettoyer de temps en temps dans Supabase > Storage > product-videos.
- La vidéo des produits n'est pas modérée automatiquement : l'administrateur peut masquer un produit comme aujourd'hui.
- Vérifié dans un vrai Chromium avec une fausse caméra (webcam : photo, vidéo, validation par la coche, « Refaire », arrêt automatique, annulation, refus d'accès, import ; téléphone simulé : ouverture directe de l'application caméra) et 15 vérifications SQL. Pas de vrai `next build` possible dans l'atelier : le premier build réel est celui de Vercel, et le test sur un vrai téléphone (surtout un iPhone) reste à faire par vous.

## Correctifs V4.1.1 (4 déc.)
- **Bouton « Aide »** : texte blanc sur fond sombre dans les deux thèmes (il devenait illisible en thème clair).
- **Catalogue vendeur** : l'administrateur n'a plus la bannière « Plan gratuit : 11 / 10 … Limite atteinte » (le serveur l'exemptait déjà, la page l'ignorait).
- **Hors connexion** : nouvelle page autonome `public/offline.html` (logo, thème clair/sombre, bouton « Réessayer ») et service worker `kddf-v4` qui garde le logo en cache. Aucun SQL à exécuter.
- À vérifier sur le téléphone : ouvrir le site EN LIGNE une fois (2 visites), puis couper Internet et ouvrir une page autre que l'accueil.
