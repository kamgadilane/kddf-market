-- Tests V4.9 : réglages synchronisés entre appareils. À lancer APRÈS 10.
\set ON_ERROR_STOP off
\pset tuples_only on
\pset format unaligned
select tests.as_db();
delete from public.user_preferences;
insert into auth.users (id, email) values ('99999999-9999-9999-9999-9999999999a1', 'pref1@test.cm') on conflict (id) do nothing;
insert into auth.users (id, email) values ('99999999-9999-9999-9999-9999999999a2', 'pref2@test.cm') on conflict (id) do nothing;

\echo ===== Réglages synchronisés =====
select tests.as_anon();
select tests.raises('Anonyme : lecture refusée', $$select public.get_my_preferences()$$, 'permission');
select tests.raises('Anonyme : écriture refusée', $$select public.save_my_preferences('dark','fr','sound')$$, 'permission');
select tests.as_user('99999999-9999-9999-9999-9999999999a1');
select tests.eq('Aucun réglage enregistré : null', coalesce(public.get_my_preferences()::text, 'null'), 'null');
select public.save_my_preferences('light', 'en', 'silent');
select tests.eq('Thème relu', public.get_my_preferences()->>'theme', 'light');
select tests.eq('Langue relue', public.get_my_preferences()->>'lang', 'en');
select tests.eq('Son relu', public.get_my_preferences()->>'notif_mode', 'silent');
select public.save_my_preferences('dark', null, null);
select tests.eq('Changer le thème seul garde la langue', public.get_my_preferences()->>'lang', 'en');
select tests.eq('Changer le thème seul garde le son', public.get_my_preferences()->>'notif_mode', 'silent');
select tests.eq('Le thème a bien changé', public.get_my_preferences()->>'theme', 'dark');
select public.save_my_preferences('rose', 'xx', 'bruit');
select tests.eq('Valeurs inconnues ignorées (thème)', public.get_my_preferences()->>'theme', 'dark');
select tests.eq('Valeurs inconnues ignorées (langue)', public.get_my_preferences()->>'lang', 'en');
select tests.as_user('99999999-9999-9999-9999-9999999999a2');
select tests.eq('Un autre compte ne voit pas mes réglages', coalesce(public.get_my_preferences()::text, 'null'), 'null');
select tests.raises('Accès direct à la table refusé', $$select * from public.user_preferences$$, 'permission');
select tests.as_db();
select tests.eq('Un seul enregistrement pour le premier compte', (select count(*)::text from public.user_preferences where user_id = '99999999-9999-9999-9999-9999999999a1'), '1');
