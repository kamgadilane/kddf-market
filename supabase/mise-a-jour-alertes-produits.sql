-- =====================================================================
-- V4.8 : « PRODUIT INVISIBLE » ARRIVE DANS LES NOTIFICATIONS (cloche)
-- À exécuter dans Supabase > SQL Editor AVANT de mettre le code en ligne. Sans risque : on peut le relancer.
-- (Identique à la section 39 de supabase/schema.sql.)
-- =====================================================================

-- 39.1 Les alertes « produit invisible » ne sont plus des bandeaux orange sur le tableau de bord :
--      la cloche appelle cette fonction à l'ouverture de l'application ; elle crée (au plus 3 à la fois, 1 par produit tous les 3 jours)
--      une notification pour chaque produit publié depuis 3 jours ou plus qui a eu moins de 10 vues, ou ni vente ni partage.
create or replace function public.sync_inactivity_notifications()
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  r record;
  v_n integer := 0;
begin
  if v_uid is null then return 0; end if;
  -- Le vendeur est déjà dans l'application : pas de notification « téléphone » en plus (la cloche suffit)
  perform set_config('kddf.skip_push', '1', true);
  for r in
    select a.product_id, a.title, a.views_3d
      from public.seller_product_activity a
     where a.seller_id = v_uid
       and a.is_published
       and a.created_at <= now() - interval '3 days'
       and ((a.sales_3d = 0 and a.shares_3d = 0) or a.views_3d < 10)
     order by a.views_3d asc, a.created_at asc
     limit 3
  loop
    if not exists (
      select 1 from public.user_notifications n
       where n.user_id = v_uid and n.link = '/dashboard/promote#p-' || r.product_id::text and n.created_at > now() - interval '3 days'
    ) then
      insert into public.user_notifications (user_id, title, body, link)
      values (
        v_uid,
        'Produit invisible',
        left('« ' || left(r.title, 60) || ' » n''a eu que ' || r.views_3d::text || ' vue' || case when r.views_3d > 1 then 's' else '' end || ' en 3 jours. Partage-le sur WhatsApp ou booste-le !', 300),
        '/dashboard/promote#p-' || r.product_id::text
      );
      v_n := v_n + 1;
    end if;
  end loop;
  return v_n;
exception when others then
  raise warning 'sync_inactivity_notifications ignoré : %', sqlerrm;
  return 0;
end $$;
revoke all on function public.sync_inactivity_notifications() from public, anon;
grant execute on function public.sync_inactivity_notifications() to authenticated;

-- 39.2 L'envoi « téléphone » (push) respecte l'interrupteur ci-dessus
create or replace function public.trg_push_user_notification() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('kddf.skip_push', true), '') = '1' then return null; end if;
  if exists (select 1 from public.push_subscriptions s where s.user_id = new.user_id) then
    perform public.push_dispatch('user', new.id);
  end if;
  return null;
end $$;
revoke all on function public.trg_push_user_notification() from public, anon, authenticated;

notify pgrst, 'reload schema';
