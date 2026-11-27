create table if not exists news (
  id bigint generated always as identity primary key,
  tag text not null default 'Annonce',
  title text not null,
  text text not null,
  author text,
  created_at timestamptz not null default now()
);

alter table news enable row level security;

drop policy if exists "Lecture publique des actualites" on news;
drop policy if exists "Publication reservee aux dirigeants" on news;
drop policy if exists "Suppression reservee aux dirigeants" on news;

create policy "Lecture publique des actualites"
  on news for select
  using (true);

create policy "Publication reservee aux dirigeants"
  on news for insert
  with check (
    (auth.jwt() -> 'raw_user_meta_data' ->> 'pseudo') in ('Meyz_', 'Rafael123soleil')
  );

create policy "Suppression reservee aux dirigeants"
  on news for delete
  using (
    (auth.jwt() -> 'raw_user_meta_data' ->> 'pseudo') in ('Meyz_', 'Rafael123soleil')
  );

grant select on table news to anon, authenticated;
grant insert, delete on table news to authenticated;
grant usage on sequence news_id_seq to authenticated;
