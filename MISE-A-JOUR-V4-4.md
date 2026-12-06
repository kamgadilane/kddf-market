# Mise à jour V4.4 : visionneuse de photos, message de recherche défilant, boutons flottants

## Ce qui change
- **Photos du produit en grand** : sur la fiche produit, toucher la photo (ou une miniature) ouvre une **visionneuse plein écran**, comme dans votre exemple :
  - boutons **zoom +**, **zoom −** et **✕** en haut à droite ;
  - **pincer** avec deux doigts ou **toucher deux fois** pour zoomer (jusqu'à ×5), faire glisser la photo pour la déplacer ;
  - **glisser vers la gauche / la droite** (ou flèches ‹ ›) pour voir les autres photos, compteur « 1 / 3 » ;
  - fermer avec ✕, **en touchant le fond sombre**, ou avec la touche Échap (ordinateur : flèches du clavier, + et − aussi).
- **Photo principale entière** : elle n'est plus rognée (avant, le haut et le bas pouvaient être coupés) ; un fond flou comble les côtés.
- **Champ de recherche de l'accueil** : le message « Que cherchez-vous ? » **défile doucement** quand il est trop long pour le champ, afin qu'on puisse le lire en entier. Il s'arrête dès qu'on touche le champ ou qu'on écrit.
- **Boutons flottants (☀️ thème, 💬 Aide)** : ils **se cachent quand on fait défiler la page vers le bas** et réapparaissent quand on remonte (ou en bas de page), pour ne plus masquer le texte.

## Fichiers NOUVEAUX (à ajouter, ils n'existent pas encore sur GitHub)
- `src/components/ImageLightbox.tsx`
- `src/components/SearchInput.tsx`
- `src/components/ScrollDirection.tsx`

## À faire
**Aucun SQL.** Ajouter/remplacer les fichiers du zip sur GitHub (Vercel redéploie).

## À vérifier sur le téléphone
Fiche produit > toucher la photo > zoom +/−, pincement, glisser, ✕, toucher le fond. Accueil : le message du champ de recherche défile. Faire défiler une page : les boutons ☀️ et 💬 se cachent puis reviennent.
