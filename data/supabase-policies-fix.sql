-- POLICIES V6 — corrige la règle de publication (nom du champ dans le jeton)

drop policy if exists "Publication reservee aux dirigeants" on news;
drop policy if exists "Suppression reservee aux dirigeants" on news;

create policy "Publication reservee aux dirigeants"
  on news for insert
  with check (
    coalesce(
      auth.jwt() -> 'user_metadata' ->> 'pseudo',
      auth.jwt() -> 'raw_user_meta_data' ->> 'pseudo'
    ) in ('Meyz_', 'Rafael123soleil')
  );

create policy "Suppression reservee aux dirigeants"
  on news for delete
  using (
    coalesce(
      auth.jwt() -> 'user_metadata' ->> 'pseudo',
      auth.jwt() -> 'raw_user_meta_data' ->> 'pseudo'
    ) in ('Meyz_', 'Rafael123soleil')
  );

grant select on table news to anon, authenticated;
grant insert, delete on table news to authenticated;
grant usage on sequence news_id_seq to authenticated;

select 'POLICIES V6 OK' as resultat;
