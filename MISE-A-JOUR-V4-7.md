# Mise à jour V4.7 — Assistant IA, recherche par image, raccourcis

## Ce qui change
1. **Assistant IA KDDF** : un assistant spécialisé qui connaît le site (acheter, vendre, paiements, litiges, retraits, boost, Pro, affiliation, grossistes…). Il peut **chercher de vrais produits** du catalogue et lire les **tarifs à jour** (ceux réglés dans Admin > Commissions). Il ne voit aucun compte ni aucune commande : pour un cas personnel il renvoie vers le suivi de commande ou le support.
2. **Recherche par image** : icône 📷 dans la barre de recherche de l'accueil. L'utilisateur prend une photo ou en importe une depuis sa galerie ; l'IA reconnaît le produit et le site montre les produits qui lui ressemblent. La photo n'est pas conservée.
3. **Raccourcis** : le bouton « Aide » ouvre maintenant un panneau : Assistant IA, Recherche par image, Suivre ma commande, Demander un devis (grossistes), Contacter l'équipe, Haut de page.
4. La page **Confidentialité** mentionne le prestataire d'IA (Anthropic).

## Étapes (dans cet ordre)
### 1. Supabase
**Aucun SQL à exécuter** pour cette mise à jour.

### 2. Clé de l'IA (Vercel)
1. Créer un compte sur **console.anthropic.com**, ajouter un moyen de paiement (petit crédit suffisant pour commencer) puis **API Keys > Create Key**.
2. Dans la console, régler une **limite de dépense mensuelle** (Limits) : c'est votre protection.
3. Vercel > Settings > Environment Variables : ajouter `ANTHROPIC_API_KEY` = la clé (Production). Facultatifs : `ANTHROPIC_MODEL` (laisser vide = modèle par défaut, voir V4.8), `AI_DAILY_LIMIT` (messages par jour pour tout le site, 4000 par défaut).
4. **Redeploy**.

Sans clé, rien ne casse : l'assistant répond avec sa FAQ intégrée, et la recherche par image affiche « pas encore activée ».

### 3. GitHub
Envoyer les fichiers du zip (dossiers conservés). **Fichiers NOUVEAUX** :
`src/components/FabHub.tsx`, `src/components/AssistantChat.tsx`, `src/components/VisualSearch.tsx`, `src/components/VisualSearchButton.tsx`, `src/components/CameraGlyph.tsx`, `src/components/MiniProduct.tsx`, `src/components/RichText.tsx`, `src/lib/ai.ts`, `src/lib/assistantKnowledge.ts`, `src/lib/catalogSearch.ts`, `src/lib/liteProduct.ts`, `src/lib/fabEvents.ts`, `src/app/api/assistant/route.ts`, `src/app/api/visual-search/route.ts`, `MISE-A-JOUR-V4-7.md`.

## Protections intégrées
- Limite par visiteur (30 messages / 10 min pour l'assistant, 10 photos / 10 min) et plafond journalier global : le coût ne peut pas s'envoler.
- Photos : format vérifié dans le fichier, réduites sur le téléphone avant l'envoi, jamais enregistrées.
- L'assistant refuse les sujets hors site, ne demande jamais de mot de passe/code/carte, ne promet aucun remboursement.
- Les réponses sont affichées sans HTML : seuls les liens du site et https sont cliquables.

## À savoir
- Si les règles du site changent (page Conditions ou Remboursement), mettre à jour `src/lib/assistantKnowledge.ts` ; les tarifs, eux, sont lus automatiquement.
- Pour qu'un produit ressemble à une photo, son **titre** doit être clair (ex. « Porte-épices rotatif en verre ») : la recherche compare le titre et la description.
