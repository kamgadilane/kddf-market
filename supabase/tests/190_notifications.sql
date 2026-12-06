-- Tests V4.5 : alertes de l'administrateur + abonnements push. À lancer APRÈS 10 (schema.sql déjà exécuté).
\set ON_ERROR_STOP off
\pset tuples_only on
\pset format unaligned
create or replace function tests.rows(p_sql text) returns text language plpgsql security definer as $$
declare n integer;
begin execute p_sql; get diagnostics n = row_count; return n::text; end $$;
select tests.as_db();
-- Faux « pg_net » : enregistre les appels pour vérifier ce que la base envoie au site
create schema if not exists net;
create table if not exists net.calls (url text, body jsonb, headers jsonb);
create or replace function net.http_post(url text, body jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as
  $$ insert into net.calls values (url, body, headers) returning 1::bigint $$;
delete from public.user_notifications; delete from public.push_subscriptions; delete from net.calls;
delete from public.products where id in ('dddddddd-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000002');
delete from public.support_messages; delete from public.wholesale_applications where user_id = '77777777-7777-7777-7777-777777777777';
insert into auth.users (id, email) values ('77777777-7777-7777-7777-777777777777', 'notif7@test.cm') on conflict (id) do nothing;
insert into auth.users (id, email) values ('88888888-8888-8888-8888-888888888888', 'notif8@test.cm') on conflict (id) do nothing;
update public.commission_settings set identity_required = false;

\echo ===== N1 : administrateur prévenu =====
select tests.eq('Produit en attente => alerte admin', tests.rows($$insert into public.products (id, seller_id, product_type, digital_kind, title, slug, price, is_published) values ('dddddddd-0000-0000-0000-000000000001', '77777777-7777-7777-7777-777777777777', 'digital', 'file', 'Guide notif', 'guide-notif', 5000, false)$$), '1');
select tests.eq('Alerte « Produit à valider » reçue par l''admin', (select count(*)::text from public.user_notifications where user_id = '44444444-4444-4444-4444-444444444444' and link = '/admin/products'), '1');
select tests.eq('Le vendeur ne reçoit pas l''alerte admin', (select count(*)::text from public.user_notifications where user_id = '77777777-7777-7777-7777-777777777777' and link = '/admin/products'), '0');
update public.products set title = 'Guide notif v2' where id = 'dddddddd-0000-0000-0000-000000000001';
select tests.eq('Modifier le titre ne renvoie pas d''alerte', (select count(*)::text from public.user_notifications where link = '/admin/products'), '1');
insert into public.products (id, seller_id, product_type, digital_kind, title, slug, price, is_published) values ('dddddddd-0000-0000-0000-000000000002', '44444444-4444-4444-4444-444444444444', 'digital', 'file', 'Produit admin', 'produit-admin', 5000, false);
select tests.eq('Produit de l''admin lui-même : pas d''alerte', (select count(*)::text from public.user_notifications where link = '/admin/products'), '1');
select tests.eq('Message d''assistance => alerte', tests.rows($$insert into public.support_messages (name, email, category, message) values ('Paul', 'paul@test.cm', 'bug', 'Le bouton ne marche pas du tout')$$), '1');
select tests.eq('Alerte « assistance » reçue par l''admin', (select count(*)::text from public.user_notifications where user_id = '44444444-4444-4444-4444-444444444444' and link = '/admin/support'), '1');
select tests.eq('Demande grossiste => alerte', tests.rows($$insert into public.wholesale_applications (user_id, cni_path, shop_photo_path, whatsapp) values ('77777777-7777-7777-7777-777777777777', 'a', 'b', '+237600000000')$$), '1');
select tests.eq('Alerte grossiste reçue par l''admin', (select count(*)::text from public.user_notifications where user_id = '44444444-4444-4444-4444-444444444444' and link = '/admin/validation'), '1');

\echo ===== N2 : abonnement push =====
select tests.as_anon();
select tests.raises('Anonyme ne peut pas s''abonner', $$select public.push_save_subscription('https://push.example.com/abcdefghij', 'BPkey1234567890', 'authkey123', false, 'ua')$$, 'permission');
select tests.as_user('77777777-7777-7777-7777-777777777777');
select public.push_save_subscription('https://push.example.com/abcdefghij', 'BPkey1234567890', 'authkey123', false, 'ua');
select tests.raises('Lecture directe interdite', $$select * from public.push_subscriptions$$, 'permission');
select tests.raises('Adresse non https refusée', $$select public.push_save_subscription('http://push.example.com/abcdefghij', 'BPkey1234567890', 'authkey123', false, 'ua')$$, 'check');
select tests.as_db();
select tests.eq('Abonnement enregistré pour le vendeur', (select user_id::text from public.push_subscriptions where endpoint = 'https://push.example.com/abcdefghij'), '77777777-7777-7777-7777-777777777777');
-- on change de compte sur le même appareil : l'abonnement suit le compte connecté
select tests.as_user('44444444-4444-4444-4444-444444444444');
select public.push_save_subscription('https://push.example.com/abcdefghij', 'BPkey1234567890', 'authkey123', true, 'ua');
select tests.as_db();
select tests.eq('Même appareil => rattaché à l''admin, un seul abonnement', (select count(*) || '/' || bool_and(user_id = '44444444-4444-4444-4444-444444444444') || '/' || bool_and(silent) from public.push_subscriptions), '1/true/true');
select tests.as_user('44444444-4444-4444-4444-444444444444');
select public.push_set_silent('https://push.example.com/abcdefghij', false);
select tests.as_db();
select tests.eq('Mode silencieux désactivé', (select silent::text from public.push_subscriptions), 'false');
select tests.as_user('77777777-7777-7777-7777-777777777777');
select public.push_set_silent('https://push.example.com/abcdefghij', true);
select tests.as_db();
select tests.eq('Un autre compte ne peut pas changer ce réglage', (select silent::text from public.push_subscriptions), 'false');

\echo ===== N3 : envoi au site =====
delete from net.calls;
update public.push_config set app_url = 'https://kddf-market.com', secret = 'abcdefghijklmnopqrstuvwxyz012345';
select public.notify_user('44444444-4444-4444-4444-444444444444', 'Test', 'Message de test', '/admin');
select tests.eq('Admin abonné => 1 appel vers /api/push/send', (select count(*) || '/' || min(url) || '/' || min(body->>'kind') from net.calls), '1/https://kddf-market.com/api/push/send/user');
delete from net.calls;
select public.notify_user('77777777-7777-7777-7777-777777777777', 'Test', 'Sans abonnement', '/');
select tests.eq('Personne sans abonnement => aucun appel', (select count(*)::text from net.calls), '0');
delete from net.calls;
update public.push_config set secret = null;
select public.notify_user('44444444-4444-4444-4444-444444444444', 'Test2', 'Sans réglage', '/');
select tests.eq('Sans secret réglé => aucun appel et la notification est quand même créée', (select count(*)::text from net.calls) || '/' || (select count(*)::text from public.user_notifications where title = 'Test2'), '0/1');
update public.push_config set secret = 'abcdefghijklmnopqrstuvwxyz012345';
delete from net.calls;
select tests.as_user('44444444-4444-4444-4444-444444444444');
select public.admin_send_announcement('Annonce test', 'Bonjour à tous', 'all', null, null);
select tests.as_db();
select tests.eq('Annonce => 1 appel « announcement »', (select count(*) || '/' || min(body->>'kind') from net.calls), '1/announcement');
-- l'envoi HTTP ne doit jamais bloquer : si pg_net plante, la notification est créée
create or replace function net.http_post(url text, body jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language plpgsql as $$ begin raise exception 'panne réseau'; end $$;
select public.notify_user('44444444-4444-4444-4444-444444444444', 'Panne', 'Ça passe', '/');
select tests.eq('Panne de pg_net : la notification est créée quand même', (select count(*)::text from public.user_notifications where title = 'Panne'), '1');

\echo ===== N4 : détacher =====
select tests.as_anon();
select public.push_detach('https://push.example.com/abcdefghij');
select tests.as_db();
select tests.eq('Déconnecté : l''appareil est détaché', (select count(*)::text from public.push_subscriptions), '0');
select tests.eq('RÉSULTAT : échecs', tests.fail_count()::text, '0');
