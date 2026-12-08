-- =====================================================================
-- KDDF Market V4.6 : MISE À JOUR « Connexion avec Google / Facebook / LinkedIn »
-- À lancer UNE FOIS dans Supabase > SQL Editor (sans danger si lancé deux fois).
-- Ce fichier est AUSSI inclus dans schema.sql (section 38) : en installation neuve, ne lancez que schema.sql.
-- =====================================================================

-- 38.1 Un compte créé via Google / Facebook / LinkedIn arrive avec son nom dans « full_name » OU « name » selon le service :
--      on prend le premier qui existe (sinon la partie avant le @ de l'email, comme avant).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_local text := split_part(coalesce(new.email, 'user'), '@', 1);
begin
  insert into public.profiles (id, full_name, store_slug)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), nullif(trim(new.raw_user_meta_data->>'name'), ''), v_local), 100),
    lower(regexp_replace(v_local, '[^a-zA-Z0-9]', '', 'g')) || substr(new.id::text, 1, 4)
  )
  on conflict (id) do nothing;

  insert into public.wallets (user_id) values (new.id)
  on conflict (user_id) do nothing;

  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

notify pgrst, 'reload schema';
