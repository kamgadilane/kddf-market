# KDDF Market V4.1 : la caméra partout (photo et vidéo)

## Ce qui change
Partout où l'on pouvait envoyer une photo, on peut maintenant **prendre une photo avec la caméra**, **filmer** (là où la vidéo est utile) **ou importer** un fichier de l'appareil. Trois boutons : « 📷 Prendre une photo », « 🎥 Filmer », « 📁 Importer ».

| Où | Photo | Vidéo |
|---|---|---|
| Photo de profil (caméra avant) | oui | non |
| Logo et bannière de la boutique | oui | non |
| Photos du produit, image de couverture | oui | non |
| **Vidéo du produit** (produit physique, facultative) | non | **oui, nouveau** (30 s, 25 Mo max) |
| **Preuve d'un litige / d'une commande** (acheteur et vendeur connectés) | oui | **oui, nouveau** |
| Avis sur un produit, support, demande « Grossiste vérifié » (CNI, boutique) | oui | non |
| Suivi de commande sans compte (litige) | oui | non |
| Vérification d'identité (V3.9) | inchangée : caméra directe | inchangée |

- **La caméra s'ouvre dans la page** (ordinateur et téléphone). Si le navigateur ne le permet pas, le site bascule sur l'appareil photo natif du téléphone.
- **Vidéos légères** : enregistrées à faible débit (environ 4 Mo pour 30 secondes), 30 secondes maximum, 25 Mo maximum. Une vidéo importée plus lourde ou plus longue est refusée avec un message clair.
- **Vidéo du produit** : lecteur sur la fiche du produit. **Preuves de litige** : l'administrateur les lit directement dans Admin > Litiges (espace privé, liens temporaires).
- **Important** : `next.config.mjs` interdisait la caméra et le micro (`Permissions-Policy`). C'est corrigé (`camera=(self), microphone=(self)` : seulement votre site).

## Installation (site déjà en ligne en V4.0) : SQL d'abord, code ensuite
1. **Supabase > SQL Editor** : coller `supabase/mise-a-jour-camera.sql` > **Run** (« Success »). Sans danger si lancé deux fois. Il ajoute la colonne `products.video_url`, crée le bucket public `product-videos` et autorise les vidéos dans le bucket privé `disputes`.
2. Si un message « STOCKAGE » apparaît : dans Storage, créez à la main un bucket **public** `product-videos` (25 Mo, types video/mp4, video/webm, video/quicktime), et dans le bucket `disputes` autorisez ces trois types vidéo et 25 Mo.
3. `supabase/verifier-installation.sql` : toutes les lignes « OK ».
4. **GitHub** : remplacer les fichiers par ceux du zip (surtout `src`, `supabase`, `next.config.mjs`, `package.json`). Vercel redéploie.
5. Test : `TEST-REEL.md`, section G.

Nouvelle installation : `schema.sql` en entier (contient tout).

## Limites à connaître
- La caméra exige **HTTPS** (Vercel le fournit) et l'**autorisation** de l'utilisateur. Si elle est refusée, un message explique quoi faire et « Importer » reste possible.
- Une vidéo filmée sur ordinateur/Android est en WebM ; sur iPhone en MP4 ou MOV. Les MOV importés se lisent surtout sur Safari. Le format conseillé est « Filmer » depuis le site.
- Les vidéos de produit ne sont pas supprimées du stockage si le produit est supprimé (elles restent comptées dans le plan gratuit de 1 Go) : à nettoyer de temps en temps dans Supabase > Storage > product-videos.
- La vidéo des produits n'est pas modérée automatiquement : l'administrateur peut masquer un produit comme aujourd'hui.
- Vérifié dans un vrai Chromium avec une fausse caméra (photo, vidéo, arrêt automatique, annulation, refus d'accès, import) et 15 vérifications SQL. Pas de vrai `next build` possible dans l'atelier : le premier build réel est celui de Vercel, et le test sur un vrai téléphone (surtout un iPhone) reste à faire par vous.
