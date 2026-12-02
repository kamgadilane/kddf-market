-- =====================================================================
-- KDDF Market V4.1 : « Caméra partout » (vidéos de produit et de preuve)
-- À lancer UNE FOIS dans Supabase > SQL Editor (sans danger si relancé). Prérequis : V4.0 installée.
-- À lancer AVANT d'envoyer le nouveau code sur GitHub.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 36.1 CAMÉRA PARTOUT : vidéos de produit et vidéos de preuve (V4.1)
--   - Vidéo de présentation d'un produit physique (facultative) : colonne products.video_url + espace public « product-videos ».
--   - Vidéo de preuve dans un litige / sur une commande : l'espace privé « disputes » accepte maintenant aussi mp4, webm et mov.
--   - Les photos ne changent pas. Limite : 25 Mo par vidéo (30 secondes côté site).
-- ---------------------------------------------------------------------
alter table public.products add column if not exists video_url text;
do $v$ begin
  if not exists (select 1 from pg_constraint where conname = 'products_video_url_len') then
    alter table public.products add constraint products_video_url_len check (video_url is null or char_length(video_url) <= 500);
  end if;
end $v$;
grant select (video_url) on public.products to anon, authenticated;
grant insert (video_url) on public.products to authenticated;
grant update (video_url) on public.products to authenticated;

do $storage3$
begin
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('product-videos', 'product-videos', true, 26214400, array['video/mp4', 'video/webm', 'video/quicktime'])
  on conflict (id) do update
    set public = true, file_size_limit = 26214400, allowed_mime_types = array['video/mp4', 'video/webm', 'video/quicktime'];

  drop policy if exists product_videos_read on storage.objects;
  create policy product_videos_read on storage.objects for select using (bucket_id = 'product-videos');
  drop policy if exists product_videos_insert on storage.objects;
  create policy product_videos_insert on storage.objects for insert to authenticated
    with check (bucket_id = 'product-videos' and (storage.foldername(name))[1] = auth.uid()::text);
  drop policy if exists product_videos_delete on storage.objects;
  create policy product_videos_delete on storage.objects for delete to authenticated
    using (bucket_id = 'product-videos' and (storage.foldername(name))[1] = auth.uid()::text);

  -- Preuves de litige : photos ET vidéos (espace toujours privé)
  update storage.buckets
     set file_size_limit = 26214400,
         allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime']
   where id = 'disputes';
exception when others then
  raise notice 'STOCKAGE : dans Storage, créez un bucket PUBLIC "product-videos" (25 Mo, mp4/webm/quicktime) et autorisez les vidéos dans le bucket "disputes". Détail : %', sqlerrm;
end $storage3$;

notify pgrst, 'reload schema';
