# Mise à jour V4.2 : plan gratuit = 15 produits publiés PAR MOIS

## Ce qui change
- **Avant** : un vendeur gratuit pouvait avoir 10 produits publiés en même temps (au total).
- **Maintenant** : un vendeur gratuit peut **publier 15 produits par mois** (mois calendaire, heure de Douala). Le compteur **repart à zéro le 1er de chaque mois**. Les produits des mois précédents restent en ligne et ne comptent plus.
- **Dépublier ne libère pas de place** dans le mois (sinon on publierait / dépublierait sans fin). Republier **le même** produit dans le même mois ne consomme pas une deuxième place.
- Inchangé : les brouillons ne comptent pas ; Pro, comptes exemptés et administrateur = sans limite ; la limite se règle dans **Admin > Commissions** (0 = illimité).
- Le Catalogue du vendeur affiche « Plan gratuit : 12 / 15 produits publiés ce mois-ci » ; la page Conditions, l'offre Pro et les messages d'erreur parlent maintenant de « par mois ».

## À faire (dans cet ordre)
1. **Supabase > SQL Editor** : coller `supabase/mise-a-jour-limite-mensuelle.sql` > **Run** (« Success »). Sans danger si lancé deux fois. Il ajoute la date de publication de chaque produit (les produits déjà publiés reçoivent leur date de création) et **passe le réglage à 15**.
2. Remplacer les fichiers du code sur GitHub (Vercel redéploie).
3. (Facultatif) `supabase/verifier-installation.sql` : la ligne « plan gratuit : 15 produits par mois » doit être « OK ».

## À savoir
- Un vendeur qui a déjà publié des produits ce mois-ci avant la mise à jour les voit comptés (selon leur date de création).
- Si tu veux un autre nombre : Admin > Commissions > « Plan gratuit : nombre de produits publiés par mois ».
- Supprimer un produit libère sa place du mois (le produit n'existe plus).
