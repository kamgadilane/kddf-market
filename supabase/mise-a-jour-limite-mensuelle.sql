-- =====================================================================
-- KDDF Market V4.2 : plan gratuit = 15 produits publiés PAR MOIS (au lieu de 10 au total)
-- À lancer UNE FOIS dans Supabase > SQL Editor (sans danger si relancé). Prérequis : V4.1 installée.
-- À lancer AVANT d'envoyer le nouveau code sur GitHub.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 36.2 PLAN GRATUIT : 15 PRODUITS PUBLIÉS PAR MOIS (V4.2) au lieu de 10 produits publiés au total
--   - Chaque publication (nouveau produit publié, ou brouillon / produit dépublié que l'on publie) est datée dans products.published_at.
--   - Le compteur est celui du MOIS CALENDAIRE (heure de Douala) : il repart à zéro le 1er de chaque mois. Les produits des mois
--     précédents restent en ligne, ils ne comptent plus.
--   - Dépublier un produit ne libère pas sa place du mois (sinon on pourrait publier / dépublier sans fin) ; republier le MÊME produit
--     dans le même mois ne consomme pas une deuxième place.
--   - Inchangé : brouillons non comptés ; Pro, compte exempté, administrateur et limite 0 = sans limite ; limite réglable dans Admin > Commissions.
-- ---------------------------------------------------------------------
alter table public.products add column if not exists published_at timestamptz;
-- Rattrapage des produits déjà publiés : leur date de création tient lieu de date de publication
update public.products set published_at = created_at where is_published and published_at is null;
grant select (published_at) on public.products to anon, authenticated;     -- lecture seule : le vendeur ne peut pas la modifier

alter table public.commission_settings alter column free_product_limit set default 15;
update public.commission_settings set free_product_limit = 15 where id = 1;

create or replace function public.products_free_limit_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_limit integer; v_count integer; v_start timestamptz;
begin
  if not new.is_published then return new; end if;
  if tg_op = 'UPDATE' and old.is_published then return new; end if;     -- déjà publié : modification normale
  new.published_at := now();                                            -- date de cette publication
  select free_product_limit into v_limit from public.commission_settings where id = 1;
  v_limit := coalesce(v_limit, 15);
  if v_limit = 0 then return new; end if;                               -- 0 = illimité
  if coalesce((select commission_exempt from public.profiles where id = new.seller_id), false)
     or coalesce((select role = 'admin' from public.profiles where id = new.seller_id), false)
     or public.is_pro(new.seller_id) then
    return new;
  end if;
  v_start := (date_trunc('month', now() at time zone 'Africa/Douala') at time zone 'Africa/Douala');
  select count(*) into v_count from public.products
   where seller_id = new.seller_id and id <> new.id and published_at >= v_start;
  if v_count >= v_limit then raise exception 'limite_produits_gratuit'; end if;
  return new;
end $$;
revoke all on function public.products_free_limit_guard() from public, anon, authenticated;
drop trigger if exists products_free_limit_trg on public.products;
create trigger products_free_limit_trg before insert or update of is_published on public.products
  for each row execute function public.products_free_limit_guard();

-- Nombre de produits que le vendeur connecté a publiés ce mois-ci (pour le compteur du catalogue)
create or replace function public.my_published_this_month()
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::integer from public.products
   where seller_id = auth.uid()
     and published_at >= (date_trunc('month', now() at time zone 'Africa/Douala') at time zone 'Africa/Douala');
$$;
revoke all on function public.my_published_this_month() from public, anon;
grant execute on function public.my_published_this_month() to authenticated;

notify pgrst, 'reload schema';
