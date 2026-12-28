-- Con Google o GitHub el nombre llega en otros campos que con correo y contraseña.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'display_name'), ''), -- formulario propio
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),    -- Google / GitHub
      nullif(trim(new.raw_user_meta_data->>'name'), ''),
      nullif(trim(new.raw_user_meta_data->>'user_name'), ''),    -- GitHub sin nombre
      split_part(new.email, '@', 1),
      'Sin nombre'
    )
  );
  return new;
end;
$$;
