-- Local-development demo account only. Never reuse this password for a hosted or production project.
-- Sign in in the app with username: admin, password: ai_dec.

do $$
declare
  demo_user_id uuid;
  demo_email constant text := 'admin@aisec.local';
begin
  select id into demo_user_id from auth.users where email = demo_email;

  if demo_user_id is null then
    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000',
      '00000000-0000-4000-8000-000000000001',
      'authenticated',
      'authenticated',
      demo_email,
      extensions.crypt('ai_dec', extensions.gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Amelia Rahman"}'::jsonb,
      now(),
      now(),
      '',
      '',
      '',
      ''
    ) returning id into demo_user_id;
  else
    -- Keep repeated local seed runs usable and restore the documented demo password.
    update auth.users
    set encrypted_password = extensions.crypt('ai_dec', extensions.gen_salt('bf')),
        email_confirmed_at = coalesce(email_confirmed_at, now()),
        updated_at = now()
    where id = demo_user_id;
  end if;

  if not exists (
    select 1 from auth.identities
    where provider = 'email' and provider_id = demo_email
  ) then
    insert into auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      gen_random_uuid(),
      demo_user_id,
      jsonb_build_object('sub', demo_user_id::text, 'email', demo_email),
      'email',
      demo_email,
      now(),
      now(),
      now()
    );
  end if;
end
$$;
