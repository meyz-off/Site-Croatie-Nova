-- INSTALL V3 — Site de la Croatie (Nova)
-- Verification : a la fin du Run, la case "resultat" doit afficher INSTALL V3 OK

drop function if exists public.register_member(text, text);

create extension if not exists pgcrypto with schema extensions;

create or replace function public.register_member(p_pseudo text, p_password text)
returns text
language plpgsql
security definer
set search_path = public, extensions, auth
as $fn$
declare
  v_id uuid;
  v_email text;
  v_has_provider_id boolean;
begin
  if p_pseudo !~ '^[A-Za-z0-9_]{3,20}$' then
    raise exception 'PSEUDO_INVALIDE';
  end if;
  if char_length(p_password) < 8 then
    raise exception 'MOT_DE_PASSE_COURT';
  end if;
  v_email := lower(p_pseudo) || '@croatie-ng.site';
  if exists (select 1 from auth.users where lower(email) = v_email) then
    raise exception 'PSEUDO_PRIS';
  end if;

  insert into auth.users (
    id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at,
    confirmation_token, email_change, email_change_token_new,
    email_change_token_current, recovery_token,
    phone_change, phone_change_token
  ) values (
    gen_random_uuid(), 'authenticated', 'authenticated', v_email,
    crypt(p_password, gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('pseudo', p_pseudo),
    now(), now(),
    '', '', '', '', '', '', ''
  ) returning id into v_id;

  v_has_provider_id := exists (
    select 1 from information_schema.columns
    where table_schema = 'auth' and table_name = 'identities' and column_name = 'provider_id'
  );

  if v_has_provider_id then
    insert into auth.identities (
      id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
    ) values (
      v_id, v_id,
      jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
      'email', v_id::text, now(), now(), now()
    );
  else
    insert into auth.identities (
      id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
    ) values (
      v_id, v_id,
      jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
      'email', now(), now(), now()
    );
  end if;

  return v_id::text;
end;
$fn$;

revoke all on function public.register_member(text, text) from public;
grant execute on function public.register_member(text, text) to anon, authenticated;

delete from auth.refresh_tokens where user_id::text in (select id::text from auth.users where email like '%@croatie-ng.site');
delete from auth.sessions where user_id::text in (select id::text from auth.users where email like '%@croatie-ng.site');
delete from auth.identities where user_id::text in (select id::text from auth.users where email like '%@croatie-ng.site');
delete from auth.users where email like '%@croatie-ng.site';

select public.register_member('Meyz_', 'Meyz!Croatie-Nova25');
select public.register_member('Rafael123soleil', 'Rafael!Croatie-Nova25');
select 'INSTALL V3 OK' as resultat;
