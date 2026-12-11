-- Tests V4.8 : les alertes « produit invisible » deviennent des notifications. À lancer APRÈS 10 et 190.
\set ON_ERROR_STOP off
\pset tuples_only on
\pset format unaligned
select tests.as_db();
delete from public.user_notifications; delete from public.product_views;
delete from public.products where id in ('eeeeeeee-0000-0000-0000-000000000001','eeeeeeee-0000-0000-0000-000000000002','eeeeeeee-0000-0000-0000-000000000003','eeeeeeee-0000-0000-0000-000000000004');
insert into auth.users (id, email) values ('99999999-9999-9999-9999-999999999991', 'inact1@test.cm') on conflict (id) do nothing;
insert into auth.users (id, email) values ('99999999-9999-9999-9999-999999999992', 'inact2@test.cm') on conflict (id) do nothing;
update public.commission_settings set identity_required = false;
-- A : vieux (5 j), publié, 0 vue  => alerte | B : vieux, publié, 12 vues mais 0 vente 0 partage => alerte | C : tout neuf => rien | D : non publié => rien
insert into public.products (id, seller_id, product_type, digital_kind, title, slug, price, is_published, created_at) values ('eeeeeeee-0000-0000-0000-000000000001', '99999999-9999-9999-9999-999999999991', 'digital', 'file', 'Produit A invisible', 'prod-a-inv', 1000, true, now() - interval '5 days');
insert into public.products (id, seller_id, product_type, digital_kind, title, slug, price, is_published, created_at) values ('eeeeeeee-0000-0000-0000-000000000002', '99999999-9999-9999-9999-999999999991', 'digital', 'file', 'Produit B peu vendu', 'prod-b-inv', 1000, true, now() - interval '6 days');
insert into public.products (id, seller_id, product_type, digital_kind, title, slug, price, is_published, created_at) values ('eeeeeeee-0000-0000-0000-000000000003', '99999999-9999-9999-9999-999999999991', 'digital', 'file', 'Produit C neuf', 'prod-c-inv', 1000, true, now());
insert into public.products (id, seller_id, product_type, digital_kind, title, slug, price, is_published, created_at) values ('eeeeeeee-0000-0000-0000-000000000004', '99999999-9999-9999-9999-999999999991', 'digital', 'file', 'Produit D brouillon', 'prod-d-inv', 1000, false, now() - interval '9 days');
insert into public.product_views (product_id) select 'eeeeeeee-0000-0000-0000-000000000002' from generate_series(1, 12);

\echo ===== A1 : la cloche crée les alertes =====
select tests.as_anon();
select tests.raises('Anonyme : refusé', $$select public.sync_inactivity_notifications()$$, 'permission');
select tests.as_user('99999999-9999-9999-9999-999999999992');
select tests.eq('Un autre utilisateur (sans produit) : 0 alerte', public.sync_inactivity_notifications()::text, '0');
select tests.as_user('99999999-9999-9999-9999-999999999991');
select tests.eq('Vendeur : 2 produits invisibles => 2 notifications', public.sync_inactivity_notifications()::text, '2');
select tests.eq('Relancer tout de suite ne double rien', public.sync_inactivity_notifications()::text, '0');
select tests.as_db();
select tests.eq('2 notifications enregistrées (A et B, pas C ni D)', (select count(*)::text from public.user_notifications where user_id = '99999999-9999-9999-9999-999999999991' and title = 'Produit invisible'), '2');
select tests.eq('Texte de A correct', (select body from public.user_notifications where link like '%eeeeeeee-0000-0000-0000-000000000001'), '« Produit A invisible » n''a eu que 0 vue en 3 jours. Partage-le sur WhatsApp ou booste-le !');
select tests.eq('Texte de B au pluriel', (select (body like '%n''a eu que 12 vues en 3 jours%')::text from public.user_notifications where link like '%eeeeeeee-0000-0000-0000-000000000002'), 'true');
select tests.eq('Lien vers la page Promouvoir', (select count(*)::text from public.user_notifications where link like '/dashboard/promote#p-%'), '2');
select tests.as_user('99999999-9999-9999-9999-999999999991');
select tests.eq('Le compteur de la cloche voit les alertes', (public.my_unread_notifications() >= 2)::text, 'true');
select tests.eq('La cloche les liste', (select count(*)::text from public.my_notifications(30) where kind = 'perso'), '2');
select tests.as_db();
-- 3 jours plus tard (alerte vieillie) : elle revient
update public.user_notifications set created_at = now() - interval '4 days' where link like '%eeeeeeee-0000-0000-0000-000000000001';
select tests.as_user('99999999-9999-9999-9999-999999999991');
select tests.eq('Après 3 jours, l''alerte de A revient (B non)', public.sync_inactivity_notifications()::text, '1');
select tests.as_db();
select tests.eq('Autre vendeur : aucune alerte sur les produits d''autrui', (select count(*)::text from public.user_notifications where user_id = '99999999-9999-9999-9999-999999999992'), '0');
-- Pas de notification « téléphone » en plus (faux pg_net du test 190)
select tests.eq('Aucun envoi push pour ces alertes', (select count(*)::text from net.calls where body->>'kind' = 'user' and (body->>'id')::uuid in (select id from public.user_notifications where title = 'Produit invisible')), '0');
delete from public.user_notifications where user_id in ('99999999-9999-9999-9999-999999999991');
delete from public.product_views where product_id = 'eeeeeeee-0000-0000-0000-000000000002';
delete from public.products where id::text like 'eeeeeeee-%';
