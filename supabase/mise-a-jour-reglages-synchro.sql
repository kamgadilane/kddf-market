-- V4.9 : tes réglages (thème, langue, son des notifications) suivent ton compte sur TOUS tes appareils.
-- À exécuter dans le SQL Editor de Supabase. Peut être relancé sans risque.

create table if not exists public.user_preferences (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  theme      text check (theme in ('dark', 'light', 'system')),
  lang       text check (lang in ('fr', 'en')),
  notif_mode text check (notif_mode in ('sound', 'silent')),
  updated_at timestamptz not null default now()
);
alter table public.user_preferences enable row level security;
revoke all on table public.user_preferences from public, anon, authenticated;

-- Lire mes réglages (null si je n'en ai jamais enregistré)
create or replace function public.get_my_preferences()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.user_preferences;
begin
  if auth.uid() is null then raise exception 'non_connecte' using errcode = '42501'; end if;
  select * into r from public.user_preferences where user_id = auth.uid();
  if not found then return null; end if;
  return jsonb_build_object('theme', r.theme, 'lang', r.lang, 'notif_mode', r.notif_mode, 'updated_at', r.updated_at);
end $$;

-- Enregistrer mes réglages : une valeur vide ou inconnue laisse l'ancienne valeur en place
create or replace function public.save_my_preferences(p_theme text, p_lang text, p_notif text)
returns timestamptz
language plpgsql security definer set search_path = public as $$
declare t timestamptz;
begin
  if auth.uid() is null then raise exception 'non_connecte' using errcode = '42501'; end if;
  insert into public.user_preferences (user_id, theme, lang, notif_mode, updated_at)
  values (auth.uid(),
          case when p_theme in ('dark', 'light', 'system') then p_theme end,
          case when p_lang in ('fr', 'en') then p_lang end,
          case when p_notif in ('sound', 'silent') then p_notif end,
          now())
  on conflict (user_id) do update set
    theme      = coalesce(case when p_theme in ('dark', 'light', 'system') then p_theme end, public.user_preferences.theme),
    lang       = coalesce(case when p_lang in ('fr', 'en') then p_lang end, public.user_preferences.lang),
    notif_mode = coalesce(case when p_notif in ('sound', 'silent') then p_notif end, public.user_preferences.notif_mode),
    updated_at = now()
  returning updated_at into t;
  return t;
end $$;

revoke all on function public.get_my_preferences() from public, anon;
revoke all on function public.save_my_preferences(text, text, text) from public, anon;
grant execute on function public.get_my_preferences() to authenticated;
grant execute on function public.save_my_preferences(text, text, text) to authenticated;

notify pgrst, 'reload schema';
