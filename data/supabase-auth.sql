-- ============================================================
-- Site de la Croatie (Nova) - Systeme de comptes SANS email
-- A coller en UNE SEULE fois dans :
-- https://supabase.com/dashboard/project/oaumspkcxqomregstfen/sql/new
-- ============================================================

create extension if not exists pgcrypto with schema extensions;

-- Fonction d'inscription : cree un compte Supabase deja confirme,
-- sans envoyer le moindre email (pas de limite 429 possible).
create or replace function public.register_member(p_pseudo text, p_password text)
returns text
language plpgsql
security definer
set search_path = public, extensions, auth
as $$
declare
  v_id uuid;
  v_email text;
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

  insert into auth.identities (
    id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
  ) values (
    v_id, v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
    'email', now(), now(), now()
  );

  return v_id::text;
end;
$$;

revoke all on function public.register_member(text, text) from public;
grant execute on function public.register_member(text, text) to anon, authenticated;

-- Nettoyage des anciens comptes de test (domaine interne du site)
delete from auth.refresh_tokens where user_id::text in (select id::text from auth.users where email like '%@croatie-ng.site');
delete from auth.sessions where user_id::text in (select id::text from auth.users where email like '%@croatie-ng.site');
delete from auth.identities where user_id::text in (select id::text from auth.users where email like '%@croatie-ng.site');
delete from auth.users where email like '%@croatie-ng.site';

-- Comptes des deux dirigeants (mots de passe temporaires,
-- a changer ensuite dans la gestion du profil)
select public.register_member('Meyz_', 'Meyz!Croatie-Nova25');
select public.register_member('Rafael123soleil', 'Rafael!Croatie-Nova25');
