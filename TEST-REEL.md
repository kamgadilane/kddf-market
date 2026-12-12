# TEST-REEL : 12 vérifications à faire à la main après la mise à jour V3.8

Faites-les avec `FAPSHI_ENV=sandbox` (argent fictif). Comptes : Vendeur (V), Client (C), Admin (vous). Cochez au fur et à mesure.

## A. Frais de service
- [ ] Admin > Commissions : la section « Frais de service payés par l'acheteur » affiche Fapshi 0 %, Cartes 3 %, Crypto 1 %, PayPal 5 % + 300 FCFA.
- [ ] Page d'un produit à 10 000 FCFA : en choisissant PayPal, le total annoncé est 10 800 FCFA ; avec Mobile Money 10 000 FCFA.
- [ ] Payer en Mobile Money (sandbox) : la vente est « payée » ; V voit son gain calculé sur 10 000 (commission 8 % ou 0 % pendant le lancement), jamais sur 10 800.
- [ ] Admin > Tableau de bord : la carte « Frais de service acheteurs » monte seulement pour les paiements PayPal / cartes / crypto.

## B. Plan gratuit
- [ ] Un vendeur de test (plan gratuit) publie 15 produits dans le mois ; le 16e est refusé avec le message « limite du mois atteinte » (Pro, ou attendre le 1er du mois). Le compteur du Catalogue affiche « 15 / 15 produits publiés ce mois-ci ».
- [ ] Dépublier un produit ne libère pas de place ; republier le même produit ne coûte rien de plus.
- [ ] Admin > Commissions : passer la limite à 0 → le 16e produit se publie.
- [ ] Un compte administrateur ne voit pas la bannière « Plan gratuit » dans son Catalogue.

## C. Cloche et annonces
- [ ] Après une vente de test, V voit « Nouvelle vente » dans la cloche (point rouge).
- [ ] Admin > Annonces : envoyer un message à « tous » → il apparaît dans la cloche de C.

## D. Pages et compte
- [ ] Pied de page : les 4 pages légales s'ouvrent et affichent vos informations d'éditeur ; `/robots.txt` et `/sitemap.xml` répondent ; une adresse inventée affiche la page 404 de KDDF Market.
- [ ] Mon profil : « Télécharger mes données » donne un fichier ; pour un compte vide de test, « Supprimer mon compte » (mot SUPPRIMER) fonctionne ; pour un compte avec un retrait en attente il est refusé avec une explication.
- [ ] Espace créateur > Tableau de bord : « Exporter mes ventes (Excel) » télécharge un fichier lisible dans Excel ; Admin > Tableau de bord : « Exporter les ventes » et « Exporter les retraits ».
- [ ] Admin > Erreurs : la page s'ouvre (vide au début est normal).

## E. Identité, 2FA, téléphone, alertes, affiches (V3.9)
- [ ] Nouveau compte vendeur de test : bandeau « Vérifiez votre identité » ; créer un produit en brouillon fonctionne ; tenter de le **publier** affiche « identité non vérifiée » avec la solution.
- [ ] Ce compte : `/dashboard/verification` > envoyer recto, verso, vidéo (ou photo) > message « Documents envoyés ». Votre cloche d'admin affiche « Vérification d'identité à traiter ».
- [ ] Admin > Identités : vous voyez les 3 fichiers ; **Refuser** sans motif est impossible ; refuser avec motif prévient le vendeur (cloche) ; il renvoie ; vous **validez** ; il reçoit le badge et peut publier.
- [ ] Un ancien vendeur (avec produits déjà publiés) publie toujours sans rien envoyer.
- [ ] `/securite` : activer la **2FA** avec une application d'authentification ; se déconnecter, se reconnecter : le code à 6 chiffres est demandé ; un faux code affiche « Cause + Solution » ; sans 2FA tout fonctionne comme avant.
- [ ] Compte avec 2FA : désactiver demande un code valide.
- [ ] Téléphone (seulement si un fournisseur SMS est configuré) : le code arrive par SMS et le numéro passe à « confirmé » ; sans fournisseur, un message clair explique la cause.
- [ ] Navigateur privé : à la première visite les **affiches de bienvenue** s'ouvrent ; glisser / Suivant / points fonctionnent ; **Quitter** ferme ; au rechargement elles ne reviennent pas ; le pied de page « Revoir le guide » les rouvre. Application installée : elles s'affichent une fois à la première ouverture.
- [ ] Alertes : `ADMIN_ALERT_EMAIL` est renseignée dans Vercel ; Admin > Erreurs s'ouvre ; une erreur listée affiche « que faire ? » avec des étapes (un vrai bug de test n'est pas nécessaire).

## F. Commande de gros (V4.0)
Préparation : un compte vendeur avec identité validée et badge « Grossiste Vérifié », un produit physique proposé en gros (prix dès 10 et dès 50 pièces, stock gros). Un second compte acheteur (autre email).
- [ ] `/grossistes` : la fiche affiche **Commander et payer en sécurité** ; le texte vendeur explique 3 % / 5 % / le reste.
- [ ] Sans compte : la page de commande affiche « Créez un compte gratuit » (pas de paiement possible) ; le paiement à la livraison n'est pas proposé.
- [ ] Acheteur connecté, **9 pièces** : refus clair (minimum 10). **10 pièces** : le prix unitaire de gros et le total s'affichent ; **50 pièces** : le prix du palier 50 s'applique.
- [ ] Plus que le stock gros : refus avec la quantité disponible.
- [ ] Payer (petit montant, Mobile Money) : l'argent est « en attente » chez le vendeur (jamais libérable avant 7 jours) ; le stock gros diminue après le paiement confirmé ; l'acheteur reçoit son code KDDF-XXXX.
- [ ] Vendeur : `/dashboard/orders` montre la commande avec le badge **GROS**. Portefeuille : montant = prix des marchandises − 3 % (0 % en lancement) − 5 % si affilié, + livraison.
- [ ] Le vendeur ne peut pas commander son propre produit en gros (message clair).

## G. Caméra photo et vidéo (V4.1)
À faire sur un VRAI téléphone (Android ET iPhone si possible) avec le site en HTTPS, puis sur ordinateur.
- [ ] **Téléphone** : Profil > « 📷 Prendre une photo » ouvre **directement l'application caméra du téléphone** (caméra avant). Prendre la photo, valider avec la coche de l'application : retour sur le site avec l'aperçu. Enregistrer : la photo s'affiche. « 📁 Importer » marche aussi.
- [ ] **Téléphone** : Nouveau produit physique > photos par l'application caméra (arrière) ; **Vidéo du produit** > « 🎥 Filmer » ouvre le caméscope du téléphone ; filmer, valider avec la coche : le lecteur d'aperçu apparaît ; « Retirer la vidéo » l'enlève.
- [ ] **Ordinateur** : « 📷 Prendre une photo » ouvre la webcam en plein écran ; « Prendre la photo » ; **coche ✓ verte en haut à droite** pour valider, ou « ↺ Refaire ». Même chose pour « 🎥 Filmer » (arrêt automatique à 30 s).
- [ ] Publier le produit : la **fiche produit** affiche la vidéo sous les photos et elle se lit.
- [ ] Vidéo de plus de 30 s ou de plus de 50 Mo : refusée avec un message qui dit quoi faire.
- [ ] Commande payée > litige : « Filmer » (ou photo) puis « Envoyer » : « Vidéo enregistrée. Merci. » ; côté **Admin > Litiges**, le lecteur vidéo apparaît et se lit.
- [ ] Refuser l'accès à la caméra (ordinateur) : message clair + « Importer un fichier à la place ».
- [ ] Demande « Grossiste vérifié » : CNI et photo de boutique par caméra ou import.
- [ ] Vérification d'identité (téléphone) : pour le recto, le verso et « vous avec la carte », **« 📁 Importer » ouvre bien le choix des fichiers/galerie** et « 📷 Prendre une photo » ouvre l'application caméra. Le message « Il manque : … » disparaît quand tout est rempli.

## Si un test échoue
Notez le message exact (et la capture) : Admin > Erreurs et Vercel > Logs donnent la cause. Le contrôle `supabase/verifier-installation.sql` doit afficher « OK » partout.

## H. Paramètres et langue (V4.3)
- [ ] Menu ☰ : le bouton ⚙️ est à gauche de la croix ✕ ; il ouvre la page Paramètres.
- [ ] Paramètres > Langue > English : titre « Settings », menu et pied de page en anglais ; retour en Français : tout revient. Le choix reste après avoir fermé puis rouvert le site.
- [ ] Paramètres > Thème : Sombre / Clair / Automatique s'appliquent immédiatement.
- [ ] Paramètres > À propos : version 4.9.0, éditeur, contact, liens légaux.
- [ ] Connecté : « Mon profil », « Sécurité du compte », « Mes achats », « Espace créateur » et « Se déconnecter » apparaissent.


## I. Photos en grand, recherche, boutons flottants (V4.4)
- [ ] Fiche produit : toucher la photo ouvre la visionneuse plein écran ; ✕ la ferme ; toucher le fond sombre la ferme aussi.
- [ ] Zoom + / − et pincement à deux doigts fonctionnent ; double toucher zoome puis revient ; on peut déplacer la photo zoomée.
- [ ] Produit avec plusieurs photos : glisser à gauche/droite ou ‹ › change de photo ; compteur correct ; la photo choisie devient la photo principale à la fermeture.
- [ ] Photo principale : visible en entier (pas rognée), thème sombre et clair.
- [ ] Accueil : le message du champ de recherche défile ; il s'arrête quand on touche le champ.
- [ ] Faire défiler une page vers le bas : ☀️ et 💬 Aide disparaissent ; en remontant, ils reviennent.

## J. Notifications, son et alertes (V4.5)
Faire d'abord les étapes 1 à 5 de `MISE-A-JOUR-V4-5.md`.
- [ ] **Admin** : depuis un autre compte, créer un produit (il passe « à valider »), faire une demande de retrait, envoyer un message d'assistance : la **cloche du compte Admin** reçoit une notification pour chacun, et elle ouvre la bonne page.
- [ ] Site ouvert : une nouvelle notification fait **tinter la cloche** (après avoir touché l'écran une fois), vibrer le téléphone, et affiche le bandeau « Nouvelle notification ».
- [ ] Cloche > bouton 🔕 : mode silencieux. Nouvelle notification : bandeau et point rouge, **sans son**. Retouchez 🔔 : la cloche tinte pour confirmer.
- [ ] Paramètres > Notifications : choisir « Silencieux » puis « Son et vibration » ; « Tester le son » joue la cloche.
- [ ] Paramètres > « Activer les alertes » : le téléphone demande l'autorisation ; accepter ; l'état passe à « Activées ».
- [ ] **Fermer complètement le site** (ou verrouiller l'écran) puis provoquer une notification depuis un autre compte : une **alerte arrive sur le téléphone** ; la toucher ouvre la bonne page.
- [ ] Basculer de votre compte utilisateur au compte Admin sur le même téléphone : les alertes suivent le compte actif (se déconnecter = plus d'alertes de l'ancien compte).
- [ ] Mode silencieux + site fermé : l'alerte s'affiche sans son ni vibration.
- [ ] Annonce Admin > Annonces : les personnes abonnées reçoivent l'alerte.
- [ ] Désactiver les alertes dans Paramètres : plus aucune alerte site fermé.

## K. Cartes produits, mobile, connexion sociale, œil (V4.6)
- [ ] Fiche produit sur téléphone : la page est **centrée**, marges égales à gauche et à droite, aucun défilement horizontal (tester aussi avec 5 photos).
- [ ] Accueil : cartes produits en grille (2 colonnes sur téléphone, jusqu'à 5 sur grand écran) avec photo, type, note, ville, disponibilité, prix et boutique. Thèmes sombre et clair.
- [ ] Page boutique d'un vendeur : mêmes cartes, aux couleurs de la boutique.
- [ ] Connexion : l'icône 👁 affiche/masque le mot de passe (aussi sur Inscription, Réinitialisation, Profil).
- [ ] Connexion : les boutons Google / Facebook / LinkedIn n'apparaissent **que pour les fournisseurs activés** dans Supabase. Cliquer ouvre la page du fournisseur ; au retour vous êtes connecté.
- [ ] Un compte créé avec Google a bien son nom dans le profil (après avoir lancé `supabase/mise-a-jour-connexion-sociale.sql`).
- [ ] Annuler sur la page Google : retour à la connexion avec un message clair.

## L. Assistant IA, recherche par image, raccourcis (V4.7)
Faire d'abord les étapes de `MISE-A-JOUR-V4-7.md` (clé IA sur Vercel).
- [ ] Bouton flottant **✨ Aide** (en bas à droite) : il ouvre un panneau avec Assistant IA, Recherche par image, Suivre ma commande, Demander un devis, Contacter l'équipe, Haut de page. Toucher à côté ou Échap le ferme.
- [ ] Le bouton Aide disparaît quand on fait défiler vers le bas et revient en remontant (comme avant) ; panneau ouvert, il reste affiché.
- [ ] **Assistant** : poser « Comment suivre ma commande ? » → réponse claire avec lien. « Trouve-moi un porte-épices » → l'assistant propose de vrais produits du catalogue (cartes cliquables). « Quels sont les frais ? » → chiffres identiques à la page Conditions.
- [ ] L'assistant refuse poliment un sujet sans rapport avec le site, et ne demande jamais de mot de passe.
- [ ] Fermer puis rouvrir l'assistant : la conversation est reprise ; ↺ la recommence.
- [ ] **Recherche par image** : sur l'accueil, l'icône 📷 dans la barre de recherche ouvre la fenêtre. « Prendre une photo » ouvre l'appareil photo du téléphone ; « Importer » ouvre la galerie. Après l'analyse : « J'ai reconnu : … », mots-clés cliquables, produits qui ressemblent, bouton « Voir tous les résultats ».
- [ ] Photo sans produit (paysage, personne) : message « Je n'ai pas reconnu de produit… », pas d'erreur.
- [ ] Sans clé IA sur Vercel : l'assistant répond quand même (FAQ) ; la recherche par image indique qu'elle n'est pas encore activée.
- [ ] Thème clair et sombre corrects ; aucun défilement horizontal sur téléphone.

## M. Alertes dans la cloche, IA avancée, diagnostic (V4.8)
Faire d'abord le SQL `supabase/mise-a-jour-alertes-produits.sql` (voir `MISE-A-JOUR-V4-8.md`).
- [ ] Tableau de bord vendeur : **plus aucun bandeau orange** « Ton produit … est invisible ».
- [ ] Avec un produit publié depuis 3 jours ou plus et peu de vues : la **cloche** reçoit « Produit invisible » (au plus 3 à la fois). Toucher ouvre Promouvoir avec le produit mis en évidence.
- [ ] La même alerte ne revient pas avant 3 jours pour le même produit. Pas d'alerte sur le téléphone (cloche seulement).
- [ ] **Assistant KDDF IA** : questions hors site (rédiger une description, traduire, calculer, idées de business, explication d'une notion) → réponse utile. Question d'actualité → réponse avec « Sources ».
- [ ] Réponses longues : bouton Copier ; code et titres bien affichés ; thèmes sombre et clair.
- [ ] Admin > ✨ IA : clé présente, modèles affichés ; « Tester l'IA maintenant » → deux ✅ (assistant, recherche par image). Sinon la cause exacte est écrite en français.
- [ ] Si l'IA tombe en panne (clé, crédit…) : l'admin reçoit une notification « L'IA ne répond plus » (1 maximum toutes les 6 h) ; les visiteurs voient « L'IA est momentanément indisponible » avec une réponse FAQ.
- [ ] Recherche par image (photo d'un produit) : produit reconnu, mots-clés et produits proches.

## N. Réglages sur tous les appareils, mise à jour (V4.9)
Faire d'abord le SQL `supabase/mise-a-jour-reglages-synchro.sql`. Utiliser deux appareils avec le même compte.
- [ ] Appareil 1 : Paramètres > thème **Clair**, mode **Silencieux**, langue **English**. Appareil 2 (déjà ouvert) : revenir sur l'application ; après quelques secondes, le thème clair et la langue anglaise sont appliqués (cloche en silencieux).
- [ ] Appareil 2 : changer le thème en **Sombre** ; appareil 1 : revenir sur l'application, il passe en sombre.
- [ ] Se connecter sur un 3e appareil neuf : il reprend directement les réglages du compte.
- [ ] Sans connexion : les réglages restent sur l'appareil et rien ne se synchronise.
- [ ] Après un nouveau déploiement : l'appareil resté ouvert affiche « Une nouvelle version est disponible » ; **Actualiser** recharge le site à jour.
