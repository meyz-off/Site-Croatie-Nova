-- Script à exécuter dans Supabase : SQL Editor → New query → coller → Run

create table if not exists news (
  id bigint generated always as identity primary key,
  tag text not null default 'Annonce',
  title text not null,
  text text not null,
  author text,
  created_at timestamptz not null default now()
);

alter table news enable row level security;

create policy "Lecture publique des actualites"
  on news for select
  using (true);

create policy "Publication reservee aux dirigeants"
  on news for insert
  with check (
    (auth.jwt() -> 'raw_user_meta_data' ->> 'pseudo') in ('Meyz_', 'Rafael123soleil')
    and (auth.jwt() ->> 'email') = lower(auth.jwt() -> 'raw_user_meta_data' ->> 'pseudo') || '@croatie-ng.site'
  );

create policy "Suppression reservee aux dirigeants"
  on news for delete
  using (
    (auth.jwt() -> 'raw_user_meta_data' ->> 'pseudo') in ('Meyz_', 'Rafael123soleil')
    and (auth.jwt() ->> 'email') = lower(auth.jwt() -> 'raw_user_meta_data' ->> 'pseudo') || '@croatie-ng.site'
  );
