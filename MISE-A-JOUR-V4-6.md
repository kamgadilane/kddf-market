# Mise à jour V4.6 — Cartes produits, page centrée, connexion Google/Facebook/LinkedIn, œil du mot de passe

## Ce qui change
1. **Fiche produit sur mobile** : la page ne se décale plus vers la droite (cause : la rangée de miniatures élargissait la colonne). Corrigé sur tout le site.
2. **Cartes produits** : nouvelle présentation professionnelle (grande photo, type, note, ville, disponibilité, prix, boutique vérifiée, flèche au survol, anneau lumineux au survol). Accueil et boutiques.
3. **Connexion sociale** : « Continuer avec Google / Facebook / LinkedIn ». Les boutons s'affichent automatiquement seulement pour les fournisseurs que vous activez.
4. **Œil** sur tous les champs mot de passe.

## Étapes (dans cet ordre)
### 1. Supabase > SQL Editor
Exécuter `supabase/mise-a-jour-connexion-sociale.sql` (le nom du compte Google/Facebook/LinkedIn est repris dans le profil).

### 2. Activer les fournisseurs (facultatif, au rythme que vous voulez)
Supabase > Authentication > Providers. Pour chacun, copier l'URL de rappel affichée par Supabase (`https://<votre-projet>.supabase.co/auth/v1/callback`) dans la console du fournisseur, puis coller l'identifiant et le secret dans Supabase :
- **Google** : console.cloud.google.com > APIs & Services > Credentials > OAuth client ID (Web).
- **Facebook** : developers.facebook.com > créer une app > Facebook Login.
- **LinkedIn** : linkedin.com/developers > créer une app > produit « Sign In with LinkedIn using OpenID Connect » (fournisseur **LinkedIn (OIDC)** dans Supabase).

Supabase > Authentication > URL Configuration : Site URL `https://kddf-market.com` et, dans Redirect URLs, `https://kddf-market.com/auth/callback`.

Aucune variable Vercel nouvelle.

### 3. GitHub
Envoyer les fichiers du zip (dossiers conservés). **Fichiers NOUVEAUX** : `src/components/PasswordInput.tsx`, `src/components/SocialLogin.tsx`, `supabase/mise-a-jour-connexion-sociale.sql`, `MISE-A-JOUR-V4-6.md`.

Vercel redéploie seul. Puis suivre la section K de `TEST-REEL.md`.
