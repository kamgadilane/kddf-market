# Mise à jour V4.3 : Paramètres de l'application + choix de la langue

## Ce qui change
- **Bouton ⚙️ dans le menu** (à gauche de la croix ✕, à l'endroit entouré) : ouvre la page **Paramètres**. Sur ordinateur, un bouton ⚙️ est ajouté dans la barre du haut, et un lien « Paramètres » dans le pied de page.
- **Page Paramètres** (`/parametres`) :
  - **Mon compte** : profil, sécurité du compte, mes achats, espace créateur, déconnexion (ou Connexion / Créer un compte si non connecté).
  - **Langue** : Français / English (mémorisée un an).
  - **Thème** : sombre, clair, automatique (le bouton rond du thème suit aussi ce choix).
  - **Pays et devise** (Cameroun actif, autres pays : liste d'attente).
  - **Application** : installer sur l'écran d'accueil ; vider la mémoire de l'application (utile si une mise à jour n'apparaît pas).
  - **Autorisations** : état de la caméra et du micro.
  - **Partager et découvrir** : partager le site, revoir le guide de bienvenue.
  - **Aide** : aide et support, suivre ma commande, remboursement et litiges.
  - **À propos de KDDF Market** : logo, version (lue dans `package.json`), description, éditeur, pays, contact (email, WhatsApp), pages légales.
- **Langue anglaise** : le menu, la barre du haut, le pied de page, le bouton « Aide », le panier, la page Grossistes (titres), le choix du pays et toute la page Paramètres sont traduits. `<html lang>` suit la langue. **Les autres pages** (fiches produit, paiement, tableaux de bord, e-mails) **restent en français pour l'instant** : la page Paramètres le dit clairement à l'utilisateur.
- Pour ajouter des textes en anglais plus tard : tout est dans `src/lib/translations.ts` (une clé = un texte FR + un texte EN).

## À faire
**Aucun SQL.** Remplacer les fichiers du zip sur GitHub (Vercel redéploie). Facultatif : renseigner `NEXT_PUBLIC_SUPPORT_EMAIL` et `NEXT_PUBLIC_SUPPORT_WHATSAPP` dans Vercel pour qu'ils apparaissent dans « À propos ».

## À vérifier sur le téléphone (2 minutes)
1. Menu ☰ → ⚙️ → la page Paramètres s'ouvre.
2. Langue → English : le titre devient « Settings », le menu passe en anglais ; Français : retour.
3. Thème → Clair / Sombre : change tout de suite ; le bouton rond (en bas à gauche) suit.
4. À propos : la version affichée est 4.3.0.

## Correctifs V4.3.1 (5 déc.)
- **Admin > Commissions** : le bloc « Prévenir les vendeurs ? » est lisible en thème clair. Plusieurs autres couleurs de texte pâles (rouge, ambre, vert) étaient aussi illisibles en thème clair : corrigées pour tout le site.
- **Admin > Produits à valider, Retraits, Comptes exemptés** : le champ « Motif du refus » / « Note » et le bouton ne dépassent plus de l'écran du téléphone.
- **Pages d'erreur** (« Oups », 404) : « Réessayer » recharge vraiment la page depuis le serveur ; « Accueil » et « Signaler ce problème » sont de vrais liens du navigateur (ils marchent même si la page est bloquée).
- **Supprimer mon compte** : bouton rouge ; au clic, une fenêtre d'avertissement (« Cette action est irréversible »), la liste des conséquences, et la confirmation en tapant SUPPRIMER. Le focus est sur « Annuler ».
- Pied de page : plus de liens cachés derrière le bouton « Aide ».
- **Aucun SQL.** Version 4.3.1.

