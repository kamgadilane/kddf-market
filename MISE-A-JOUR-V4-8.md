# Mise à jour V4.8

Contenu : alertes « produit invisible » dans la cloche (plus de bandeaux), assistant **KDDF IA** général et plus avancé, diagnostic de l'IA et de la recherche par image.

## 1. Supabase (À FAIRE EN PREMIER)
SQL Editor > coller et exécuter `supabase/mise-a-jour-alertes-produits.sql` (peut être relancé sans risque).

## 2. Fichiers
Remplacer les fichiers du zip dans GitHub. **Fichiers NOUVEAUX à ajouter** (sinon le build Vercel échoue) :
- `src/lib/aiAlert.ts`
- `src/app/admin/ia/page.tsx`
- `src/app/admin/ia/actions.ts`
- `supabase/mise-a-jour-alertes-produits.sql`
- `supabase/tests/191_alertes_produits.sql`
- `MISE-A-JOUR-V4-8.md`

## 3. Variables Vercel (facultatives)
- `ANTHROPIC_MODEL` : modèle de l'assistant (vide = `claude-sonnet-5-5`). Pour payer moins : `claude-haiku-5-5`.
- `ANTHROPIC_VISION_MODEL` : recherche par image (vide = `claude-haiku-5-5`).
- `AI_WEB_SEARCH` : `0` coupe la recherche web de l'assistant (≈ 10 $ les 1000 recherches).
- `AI_DAILY_LIMIT` : plafond de messages par jour.
Après modification : Redeploy.

## 4. Si la recherche par image ou l'IA ne marche pas
Ouvrir **Admin > ✨ IA > Tester l'IA maintenant**. La page écrit la cause exacte : clé absente ou refusée, crédit insuffisant (ajouter du crédit sur console.anthropic.com > Billing), nom de modèle invalide, limite atteinte. L'admin reçoit aussi une notification « L'IA ne répond plus » (1 maximum toutes les 6 h).

## 5. Alertes « produit invisible »
Elles apparaissent dans la cloche quand le vendeur ouvre le site (3 maximum à la fois, chaque produit revient après 3 jours), avec un lien vers Promouvoir. Pas de notification sur le téléphone pour elles. Le fichier `src/components/InactivityAlerts.tsx` n'est plus utilisé (inutile de le supprimer).
