-- Allow trusted staff/admin Auth accounts to be created without a resident
-- profile. Resident signups keep the existing required-field validation.
--
-- This patch reads the existing trigger function definition and inserts an
-- early return while preserving its current security/search_path settings.
-- Run this once in the Supabase SQL Editor before using the provisioning script.

begin;

do $$
declare
  function_definition text;
  original_definition text;
  old_role_check constant text := $old$NEW.raw_app_meta_data ->> 'role'$old$;
  saved_role_check constant text := $saved$(SELECT u.raw_app_meta_data ->> 'role' FROM auth.users AS u WHERE u.id = NEW.id)$saved$;
  metadata_assignment constant text := $anchor$profile_name := nullif(trim(new.raw_user_meta_data ->> 'full_name'), '');$anchor$;
  staff_guard constant text := $guard$-- eBarangay staff profile bypass
  IF coalesce(NEW.raw_app_meta_data ->> 'role', '') IN ('staff', 'admin') THEN
    RETURN NEW;
  END IF;$guard$;
begin
  original_definition := pg_get_functiondef(
    'public.handle_new_resident()'::regprocedure
  );

  if position('-- eBarangay staff profile bypass' in original_definition) > 0 then
    function_definition := original_definition;
  else
    if cardinality(string_to_array(original_definition, metadata_assignment)) <> 2 then
      raise exception
        'Expected one full_name assignment in public.handle_new_resident(); no changes made.';
    end if;

    function_definition := replace(
      original_definition,
      metadata_assignment,
      staff_guard || E'\n\n  ' || metadata_assignment
    );
  end if;

  if position(saved_role_check in function_definition) = 0 then
    if cardinality(string_to_array(function_definition, old_role_check)) <> 2 then
      raise exception 'Expected one staff role check in public.handle_new_resident().';
    end if;
    execute replace(function_definition, old_role_check, saved_role_check);
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'auth.users'::regclass
      and tgname = 'on_auth_user_created'
      and tgfoid = 'public.handle_new_resident()'::regprocedure
      and tgtype = 5 -- AFTER INSERT FOR EACH ROW
      and tgqual is null
      and tgenabled = 'O'
  ) then
    raise exception 'The existing Auth signup trigger differs from the expected definition.';
  end if;
end;
$$;

-- Auth writes custom app_metadata after inserting the user, in the same transaction.
drop trigger on_auth_user_created on auth.users;
create constraint trigger on_auth_user_created
after insert on auth.users
deferrable initially deferred
for each row execute function public.handle_new_resident();

commit;
