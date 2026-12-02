-- Tests V4.1 : caméra partout (colonne video_url, droits par colonne, espaces de stockage vidéo).
-- À lancer APRÈS 10 à 170 (schema.sql déjà exécuté).
\set ON_ERROR_STOP off
\pset tuples_only on
\pset format unaligned
select tests.as_db();

\echo ===== V0 : structure =====
select tests.eq('Colonne products.video_url', (select count(*)::text from information_schema.columns where table_schema='public' and table_name='products' and column_name='video_url'), '1');
select tests.eq('Contrainte de longueur', (select count(*)::text from pg_constraint where conname='products_video_url_len'), '1');
select tests.eq('Bucket product-videos : public, 25 Mo, vidéos seulement', (select (public and file_size_limit = 26214400 and allowed_mime_types @> array['video/mp4','video/webm','video/quicktime'] and not (allowed_mime_types && array['image/jpeg','image/png']))::text from storage.buckets where id='product-videos'), 'true');
select tests.eq('Bucket disputes : privé, 25 Mo, photos + vidéos', (select (not public and file_size_limit = 26214400 and allowed_mime_types @> array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime'])::text from storage.buckets where id='disputes'), 'true');
select tests.eq('Bucket identity toujours privé', (select (not public)::text from storage.buckets where id='identity'), 'true');
select tests.eq('3 politiques du bucket vidéo', (select count(*)::text from pg_policies where schemaname='storage' and tablename='objects' and policyname in ('product_videos_read','product_videos_insert','product_videos_delete')), '3');

\echo ===== V1 : droits par colonne =====
select tests.eq('Visiteur peut lire video_url', has_column_privilege('anon','public.products','video_url','SELECT')::text, 'true');
select tests.eq('Vendeur peut écrire video_url', (has_column_privilege('authenticated','public.products','video_url','INSERT') and has_column_privilege('authenticated','public.products','video_url','UPDATE'))::text, 'true');
select tests.eq('Visiteur ne peut PAS écrire video_url', (has_column_privilege('anon','public.products','video_url','INSERT') or has_column_privilege('anon','public.products','video_url','UPDATE'))::text, 'false');
select tests.eq('Vendeur ne peut toujours pas s''auto-approuver', (has_column_privilege('authenticated','public.products','moderation_status','UPDATE') or has_column_privilege('authenticated','public.products','moderation_status','INSERT'))::text, 'false');
select tests.eq('Colonnes privées (WhatsApp vendeur) toujours illisibles pour un visiteur', has_column_privilege('anon','public.products','whatsapp_seller','SELECT')::text, 'false');

\echo ===== V2 : un vendeur crée un produit avec vidéo, puis la retire =====
delete from public.products where id = 'eeeeeeee-0000-0000-0000-000000000001';
select tests.as_user('11111111-1111-1111-1111-111111111111');
insert into public.products (id, seller_id, product_type, title, slug, price, is_published, stock, images, whatsapp_seller, delivery_options, category, video_url)
values ('eeeeeeee-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'physical', 'Produit vidéo', 'produit-video', 5000, false, 5,
        array['https://img/a.jpg'], '699000111', '{"pickup_douala":{"enabled":true,"price":0}}'::jsonb, 'Mode', 'https://x.supabase.co/storage/v1/object/public/product-videos/u/v.webm');
select tests.eq('Vendeur : produit créé avec sa vidéo', (select (video_url like '%v.webm')::text from public.products where id='eeeeeeee-0000-0000-0000-000000000001'), 'true');
update public.products set video_url = null where id = 'eeeeeeee-0000-0000-0000-000000000001';
select tests.eq('Vendeur : vidéo retirée', (select (video_url is null)::text from public.products where id='eeeeeeee-0000-0000-0000-000000000001'), 'true');
select tests.raises('URL de vidéo trop longue refusée', $$update public.products set video_url = repeat('x', 501) where id='eeeeeeee-0000-0000-0000-000000000001'$$, 'products_video_url_len');
select tests.as_user('33333333-3333-3333-3333-333333333333');
update public.products set video_url = 'https://pirate' where id='eeeeeeee-0000-0000-0000-000000000001';
select tests.as_db();
select tests.eq('Un autre utilisateur ne peut pas modifier la vidéo d''un produit', (select coalesce(video_url,'(vide)') from public.products where id='eeeeeeee-0000-0000-0000-000000000001'), '(vide)');
delete from public.products where id = 'eeeeeeee-0000-0000-0000-000000000001';
