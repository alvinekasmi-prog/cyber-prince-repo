-- Cyber Prince : schéma Supabase (état appliqué le 24/12/2026 sur le projet « cyber-prince »)
create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade, created_at timestamptz not null default now());
alter table public.admins enable row level security;
create policy "admin_lit_sa_ligne" on public.admins for select to authenticated using (user_id = (select auth.uid()));
create or replace function public.is_admin() returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid())); $$;

create table public.cloud_docs (
  collection text not null, id text not null,
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  primary key (collection, id), constraint cloud_docs_taille check (pg_column_size(data) < 200000));
create index cloud_docs_owner_idx on public.cloud_docs (owner);
create index cloud_docs_coll_date_idx on public.cloud_docs (collection, created_at desc);
alter table public.cloud_docs enable row level security;
create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end $$;
create trigger cloud_docs_touch before update on public.cloud_docs for each row execute function public.touch_updated_at();

create policy "docs_lecture" on public.cloud_docs for select to anon, authenticated using (
  collection in ('products','posts','settings') or (collection = 'feedback' and data->>'pub' = 'true')
  or owner = (select auth.uid()) or public.is_admin());
create policy "docs_creation_client" on public.cloud_docs for insert to authenticated with check (
  public.is_admin() or (owner = (select auth.uid()) and collection in ('orders','files','docs','feedback','cards')));
create policy "docs_modification" on public.cloud_docs for update to authenticated
  using (public.is_admin() or (owner = (select auth.uid()) and collection in ('docs','feedback')))
  with check (public.is_admin() or (owner = (select auth.uid()) and collection in ('docs','feedback')));
create policy "docs_suppression_admin" on public.cloud_docs for delete to authenticated using (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit) values ('client-files','client-files',false,26214400) on conflict (id) do nothing;
create policy "fichiers_envoi_client" on storage.objects for insert to authenticated
  with check (bucket_id = 'client-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "fichiers_lecture" on storage.objects for select to authenticated
  using (bucket_id = 'client-files' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()));
create policy "fichiers_suppression_admin" on storage.objects for delete to authenticated using (bucket_id = 'client-files' and public.is_admin());

alter table public.cloud_docs replica identity full;
alter publication supabase_realtime add table public.cloud_docs;

-- Après création du compte administrateur (Authentication > Users) :
-- insert into public.admins(user_id) select id from auth.users where email = 'alvinekasmi@gmail.com';
