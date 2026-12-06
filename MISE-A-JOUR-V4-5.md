# Mise à jour V4.5 : notifications de l'administrateur, son de cloche, mode silencieux, alertes site fermé

## Ce qui change
### 1. Le compte Admin reçoit enfin ses notifications
Avant, l'administrateur n'était prévenu que pour les **identités** et les **erreurs**. Il est maintenant prévenu dans la cloche pour :
- un **produit à valider** (pas pour ses propres produits) ;
- une **demande de retrait** ;
- un **litige** ouvert ;
- un **message d'assistance** ;
- une demande **« Grossiste vérifié »**.
Chaque notification ouvre directement la bonne page Admin.

### 2. Son de cloche + vibration
Quand une nouvelle notification arrive pendant que le site est ouvert : **petite cloche à deux notes**, vibration du téléphone, cloche qui s'agite, point rouge et **bandeau « Nouvelle notification »** avec le message (touchez-le pour l'ouvrir). La cloche vérifie maintenant toutes les 45 secondes (au lieu de 2 minutes).

### 3. Mode silencieux (au choix de chacun, sur chaque appareil)
- Dans la cloche : bouton 🔔 / 🔕 en haut du panneau.
- Dans **Paramètres > Notifications** : « Son et vibration » ou « Silencieux », avec un bouton « Tester le son ».
- En mode silencieux : ni son ni vibration, mais le point rouge, le bandeau et les alertes restent visibles.

### 4. Alertes même quand le site est fermé (notifications push)
Chaque personne peut activer « **Alertes sur cet appareil** » (Paramètres > Notifications, ou le bouton en bas de la cloche). Le téléphone affiche alors une alerte avec le son du téléphone **même si le site n'est pas ouvert** ; toucher l'alerte ouvre la bonne page. Les **annonces** de l'admin partent aussi en alerte.
- L'appareil **suit le compte connecté** : quand vous basculez entre votre compte utilisateur et le compte Admin, les alertes de l'appareil passent au compte actif ; après une déconnexion, il ne reçoit plus les alertes de l'ancien compte.
- Chacun peut les désactiver à tout moment.
- **iPhone** : il faut d'abord installer le site (Partager > Sur l'écran d'accueil), ouvrir l'application installée, puis activer les alertes.

## ORDRE À SUIVRE (important)
1. **Supabase > SQL Editor** : coller et lancer `supabase/mise-a-jour-notifications.sql`. Si un message dit que `pg_net` est indisponible : Supabase > Database > Extensions > chercher **pg_net** > activer, puis relancer le fichier.
2. **Vercel > Settings > Environment Variables** : ajouter les 3 variables du fichier `CLES-ALERTES.txt` (fourni à part, ne pas le mettre sur GitHub). Vérifier que `CRON_SECRET` existe (32 caractères minimum).
3. **Supabase > SQL Editor** : régler l'adresse du site et le secret (remplacez par vos valeurs ; le secret = la valeur de `CRON_SECRET` dans Vercel) :
   ```sql
   update public.push_config
      set app_url = 'https://kddf-market.com',
          secret  = 'COLLEZ-ICI-LA-VALEUR-DE-CRON_SECRET',
          enabled = true
    where id = 1;
   ```
4. **GitHub** : envoyer les fichiers du zip (voir la liste ci-dessous) ; Vercel redéploie. Les 3 variables doivent être là AVANT ce déploiement (ou faire Redeploy ensuite).
5. Lancer `supabase/verifier-installation.sql` : les deux lignes « V4.5 » doivent afficher OK.

## Fichiers NOUVEAUX (à ajouter, ils n'existent pas encore sur GitHub)
- `src/lib/notifySound.ts`, `src/lib/pushClient.ts`, `src/lib/pushServer.ts`
- `src/components/PushSync.tsx`
- `src/app/api/push/send/route.ts`
- `supabase/mise-a-jour-notifications.sql`, `supabase/tests/190_notifications.sql`
- `MISE-A-JOUR-V4-5.md`
Et **`package.json` + `package-lock.json`** : ils ajoutent la bibliothèque `web-push`. Sans eux, Vercel échoue (« Can't resolve 'web-push' »).

## Limites honnêtes
- Les alertes site fermé dépendent du téléphone : si l'économiseur de batterie est très strict, ou si la personne a bloqué les notifications du navigateur, elles peuvent être retardées ou bloquées. Le point rouge dans la cloche reste toujours là.
- Le son de la cloche (site ouvert) ne peut retentir qu'après un premier toucher de l'écran dans la page (règle des navigateurs).
- WhatsApp automatique : non inclus (il demande l'API WhatsApp Business, payante).

## Correctif V4.5.1 : en-tête (logo et boutons qui se chevauchaient)
Quand on est connecté, la barre du haut contient beaucoup de boutons (pays, recherche, cloche, Grossistes, panier, Paramètres, Admin, Mes achats, sécurité, Espace créateur, Quitter). Sur un écran d'ordinateur de moins de ~1 200 px de large, ils débordaient vers la gauche et **« Cameroun » se superposait au nom « KDDF Market »** à côté du logo.
- La barre complète ne s'affiche plus qu'à partir de **1 280 px** de large (et elle est un peu plus large pour tout contenir).
- En dessous (petits écrans d'ordinateur, tablettes, téléphones) : l'en-tête compact avec le bouton menu ☰, où se trouvent le pays, Paramètres, etc.
- Vérifié de 360 à 1 600 px, en français et en anglais, connecté ou non : plus aucun chevauchement ni débordement.
