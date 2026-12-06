-- =====================================================================
-- KDDF Market V4.5 : MISE À JOUR « Notifications : alertes de l'administrateur + alertes sur le téléphone (push) »
-- À lancer UNE FOIS dans Supabase > SQL Editor, AVANT d'envoyer le nouveau code (sans danger si vous le lancez deux fois).
-- Prérequis : le site est déjà en V4.4 (schema.sql ou les mises à jour précédentes déjà exécutés).
-- Ce fichier est AUSSI inclus dans schema.sql (section 37) : en installation neuve, ne lancez que schema.sql.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 37.1 L'ADMINISTRATEUR EST PRÉVENU (cloche) : produit à valider, demande de retrait, litige, message d'assistance, demande grossiste
--   Avant, l'administrateur n'était prévenu que pour les identités et les erreurs.
-- ---------------------------------------------------------------------
create or replace function public.trg_notify_admin_product() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.moderation_status = 'pending'
     and (tg_op = 'INSERT' or old.moderation_status is distinct from 'pending')
     and not coalesce((select role = 'admin' from public.profiles where id = new.seller_id), false) then
    perform public.notify_admins('Produit à valider', '« ' || left(new.title, 60) || ' » attend votre validation.', '/admin/products');
  end if;
  return null;
end $$;
drop trigger if exists notify_admin_product_trg on public.products;
create trigger notify_admin_product_trg after insert or update of moderation_status on public.products
  for each row execute function public.trg_notify_admin_product();

create or replace function public.trg_notify_admin_withdrawal() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'pending' then
    perform public.notify_admins('Demande de retrait', 'Un vendeur demande un retrait de ' || new.amount || ' FCFA.', '/admin/withdrawals');
  end if;
  return null;
end $$;
drop trigger if exists notify_admin_withdrawal_trg on public.withdrawals;
create trigger notify_admin_withdrawal_trg after insert on public.withdrawals
  for each row execute function public.trg_notify_admin_withdrawal();

create or replace function public.trg_notify_admin_dispute() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify_admins('Nouveau litige', 'Un acheteur a ouvert un litige : à examiner dans Admin > Litiges.', '/admin/litiges');
  return null;
end $$;
drop trigger if exists notify_admin_dispute_trg on public.disputes;
create trigger notify_admin_dispute_trg after insert on public.disputes
  for each row execute function public.trg_notify_admin_dispute();

create or replace function public.trg_notify_admin_support() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify_admins('Nouveau message d''assistance', 'Catégorie : ' || new.category || ' · de ' || left(new.name, 40), '/admin/support');
  return null;
end $$;
drop trigger if exists notify_admin_support_trg on public.support_messages;
create trigger notify_admin_support_trg after insert on public.support_messages
  for each row execute function public.trg_notify_admin_support();

create or replace function public.trg_notify_admin_wholesale() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'pending' then
    perform public.notify_admins('Demande « Grossiste vérifié »', 'Un vendeur demande à vendre en gros : à examiner dans Admin > Validation.', '/admin/validation');
  end if;
  return null;
end $$;
drop trigger if exists notify_admin_wholesale_trg on public.wholesale_applications;
create trigger notify_admin_wholesale_trg after insert on public.wholesale_applications
  for each row execute function public.trg_notify_admin_wholesale();

revoke all on function public.trg_notify_admin_product(), public.trg_notify_admin_withdrawal(), public.trg_notify_admin_dispute(),
  public.trg_notify_admin_support(), public.trg_notify_admin_wholesale() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 37.2 ALERTES SUR LE TÉLÉPHONE (notifications push, même application fermée)
--   - push_subscriptions : un appareil = une ligne (liée au compte connecté sur cet appareil ; elle suit le compte quand on en change).
--   - push_config : adresse du site + secret, pour que la base prévienne le site dès qu'une notification est créée.
--   - Aucun accès direct aux tables : tout passe par les fonctions ci-dessous.
-- ---------------------------------------------------------------------
create table if not exists public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  endpoint    text not null unique check (char_length(endpoint) between 20 and 1000 and endpoint ~ '^https://'),
  p256dh      text not null check (char_length(p256dh) between 10 and 200),
  auth        text not null check (char_length(auth) between 6 and 100),
  silent      boolean not null default false,          -- mode silencieux : la notification s'affiche, sans son ni vibration
  user_agent  text check (user_agent is null or char_length(user_agent) <= 300),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
drop policy if exists push_aucun_acces_direct on public.push_subscriptions;
create policy push_aucun_acces_direct on public.push_subscriptions for all using (false) with check (false);

create table if not exists public.push_config (
  id      integer primary key default 1 check (id = 1),
  app_url text check (app_url is null or app_url ~ '^https://[^/\s]+$'),   -- ex. https://kddf-market.com (sans « / » final)
  secret  text check (secret is null or char_length(secret) >= 24),        -- la même valeur que CRON_SECRET dans Vercel
  enabled boolean not null default true
);
insert into public.push_config (id) values (1) on conflict (id) do nothing;
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;
drop policy if exists push_config_aucun_acces_direct on public.push_config;
create policy push_config_aucun_acces_direct on public.push_config for all using (false) with check (false);

-- L'appareil s'abonne (ou se rattache au compte connecté s'il était déjà abonné avec un autre compte). 10 appareils maximum par compte.
create or replace function public.push_save_subscription(p_endpoint text, p_p256dh text, p_auth text, p_silent boolean default false, p_user_agent text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'connexion_requise'; end if;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, silent, user_agent)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, coalesce(p_silent, false), left(p_user_agent, 300))
  on conflict (endpoint) do update
    set user_id = auth.uid(), p256dh = excluded.p256dh, auth = excluded.auth, silent = excluded.silent,
        user_agent = excluded.user_agent, updated_at = now();
  delete from public.push_subscriptions
   where user_id = auth.uid()
     and id in (select id from public.push_subscriptions where user_id = auth.uid() order by updated_at desc offset 10);
end $$;

create or replace function public.push_set_silent(p_endpoint text, p_silent boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  update public.push_subscriptions set silent = coalesce(p_silent, false), updated_at = now()
   where endpoint = p_endpoint and user_id = auth.uid();
end $$;

-- Désabonner cet appareil. Utilisable sans être connecté : après une déconnexion, l'appareil ne reçoit plus les alertes de l'ancien compte.
create or replace function public.push_detach(p_endpoint text)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.push_subscriptions where endpoint = p_endpoint;
end $$;

revoke all on function public.push_save_subscription(text, text, text, boolean, text), public.push_set_silent(text, boolean), public.push_detach(text) from public, anon;
grant execute on function public.push_save_subscription(text, text, text, boolean, text), public.push_set_silent(text, boolean) to authenticated;
grant execute on function public.push_detach(text) to anon, authenticated;

-- Interne : prévient le site (/api/push/send) qu'une notification vient d'être créée. Ne bloque JAMAIS l'action qui l'a déclenchée.
-- Demande l'extension « pg_net » de Supabase (activée plus bas) ; sans elle ou sans réglage, il ne se passe rien (la cloche marche toujours).
create or replace function public.push_dispatch(p_kind text, p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare c record;
begin
  select app_url, secret into c from public.push_config where id = 1 and enabled;
  if c.app_url is null or c.secret is null then return; end if;
  begin
    execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 4000)'
      using rtrim(c.app_url, '/') || '/api/push/send',
            jsonb_build_object('kind', p_kind, 'id', p_id),
            jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', c.secret);
  exception when others then
    raise warning 'push_dispatch ignoré : %', sqlerrm;
  end;
end $$;
revoke all on function public.push_dispatch(text, uuid) from public, anon, authenticated;

create or replace function public.trg_push_user_notification() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.push_subscriptions s where s.user_id = new.user_id) then
    perform public.push_dispatch('user', new.id);
  end if;
  return null;
end $$;
drop trigger if exists push_user_notification_trg on public.user_notifications;
create trigger push_user_notification_trg after insert on public.user_notifications
  for each row execute function public.trg_push_user_notification();

create or replace function public.trg_push_announcement() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.push_subscriptions) then
    perform public.push_dispatch('announcement', new.id);
  end if;
  return null;
end $$;
drop trigger if exists push_announcement_trg on public.announcements;
create trigger push_announcement_trg after insert on public.announcements
  for each row execute function public.trg_push_announcement();

revoke all on function public.trg_push_user_notification(), public.trg_push_announcement() from public, anon, authenticated;

-- Extension d'envoi HTTP de Supabase (sans danger si elle est déjà active ; ignorée si indisponible)
do $pgnet$ begin
  create extension if not exists pg_net;
exception when others then
  raise notice 'pg_net indisponible : activez-la dans Supabase > Database > Extensions (pg_net).';
end $pgnet$;

notify pgrst, 'reload schema';
