# Mise à jour V4.9 (contient aussi la V4.8)

Contenu : tes réglages (thème, langue, son des notifications) suivent ton compte sur **tous tes appareils** ; un appareil resté ouvert est prévenu quand une nouvelle version du site est en ligne. Ce zip contient aussi tout le contenu de la V4.8 : un seul envoi suffit.

## 1. Supabase (À FAIRE EN PREMIER, dans cet ordre)
SQL Editor > exécuter :
1. `supabase/mise-a-jour-alertes-produits.sql` (V4.8, si pas déjà fait)
2. `supabase/mise-a-jour-reglages-synchro.sql` (V4.9)
Les deux peuvent être relancés sans risque.

## 2. Fichiers
Envoyer le zip sur GitHub avec **Add file > Upload files** (ne pas modifier les fichiers un par un dans l'éditeur : GitHub refuse si un autre commit est passé entre-temps). **Fichiers NOUVEAUX** (sinon le build Vercel échoue) :
- `src/lib/prefs.ts`
- `src/components/PrefsSync.tsx`
- `src/components/UpdateWatcher.tsx`
- `src/app/api/version/route.ts`
- `supabase/mise-a-jour-reglages-synchro.sql`
- `supabase/tests/192_reglages_synchro.sql`
- `MISE-A-JOUR-V4-9.md`
- (V4.8, si pas encore envoyés) `src/lib/aiAlert.ts`, `src/app/admin/ia/page.tsx`, `src/app/admin/ia/actions.ts`, `supabase/mise-a-jour-alertes-produits.sql`, `supabase/tests/191_alertes_produits.sql`, `MISE-A-JOUR-V4-8.md`

## 3. Comment ça marche
- **Réglages** : quand tu es connecté et que tu changes le thème, la langue ou le mode silencieux, le choix est enregistré sur ton compte. Les autres appareils le reprennent à l'ouverture du site, au retour sur l'application et toutes les 2 minutes (la langue recharge la page). En cas de désaccord, le changement le plus récent gagne. Sans compte connecté, les réglages restent propres à l'appareil.
- **Mises à jour** : après un déploiement Vercel, un appareil resté ouvert affiche « Une nouvelle version est disponible » avec un bouton **Actualiser** (vérification toutes les 5 minutes et au retour sur l'application). Un appareil qui rouvre le site reçoit déjà la nouvelle version tout seul.
- **Ce qui reste propre à chaque appareil** : le panier (invités), l'autorisation des alertes téléphone (chaque téléphone doit accepter), le « ne plus afficher » de l'invitation à installer.
