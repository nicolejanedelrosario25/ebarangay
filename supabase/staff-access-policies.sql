-- Staff request management for the existing eBarangay tables.
-- This adds two workflow tables and policies but preserves all existing
-- resident policies on document_requests and complaints.
--
-- Before running this script, confirm that the existing resident policies are
-- still present. Assign staff roles using trusted Supabase Auth app_metadata;
-- never use user_metadata for access control.
-- Read-only policy check:
-- select schemaname, tablename, policyname, roles, cmd, qual, with_check
-- from pg_policies
-- where schemaname = 'public'
--   and tablename in ('document_requests', 'complaints');

begin;

alter table public.document_requests enable row level security;
alter table public.complaints enable row level security;

create table if not exists public.document_request_status_history (
  id uuid primary key default gen_random_uuid(),
  request_id text not null,
  actor_id uuid references auth.users(id) on delete set null,
  actor_role text not null,
  previous_status text,
  new_status text not null,
  staff_note text,
  created_at timestamptz not null default now()
);

create index if not exists document_request_status_history_request_idx
  on public.document_request_status_history (request_id, created_at desc);

create table if not exists public.resident_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id text,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists resident_notifications_user_created_idx
  on public.resident_notifications (user_id, created_at desc);

alter table public.document_request_status_history enable row level security;
alter table public.resident_notifications enable row level security;

revoke all on public.document_request_status_history from anon, authenticated;
grant select on public.document_request_status_history to authenticated;
revoke all on public.resident_notifications from anon, authenticated;
grant select on public.resident_notifications to authenticated;

drop policy if exists ebarangay_staff_read_document_requests
  on public.document_requests;
create policy ebarangay_staff_read_document_requests
  on public.document_requests
  for select
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('staff', 'admin'));

drop policy if exists ebarangay_staff_read_complaints
  on public.complaints;
create policy ebarangay_staff_read_complaints
  on public.complaints
  for select
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('staff', 'admin'));

drop policy if exists ebarangay_staff_update_complaints
  on public.complaints;
create policy ebarangay_staff_update_complaints
  on public.complaints
  for update
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('staff', 'admin'))
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') in ('staff', 'admin'));

drop policy if exists ebarangay_staff_read_request_history
  on public.document_request_status_history;
create policy ebarangay_staff_read_request_history
  on public.document_request_status_history
  for select
  to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') in ('staff', 'admin'));

drop policy if exists ebarangay_resident_read_notifications
  on public.resident_notifications;
create policy ebarangay_resident_read_notifications
  on public.resident_notifications
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.log_document_request_submission()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.document_request_status_history (
    request_id,
    actor_id,
    actor_role,
    previous_status,
    new_status,
    created_at
  ) values (
    new.id::text,
    new.user_id,
    'resident',
    null,
    coalesce(new.status, 'Pending'),
    coalesce(new.created_at, now())
  );
  return new;
end;
$$;

drop trigger if exists ebarangay_log_document_request_submission
  on public.document_requests;
create trigger ebarangay_log_document_request_submission
  after insert on public.document_requests
  for each row execute function public.log_document_request_submission();

-- Backfill a starting status event for requests submitted before this workflow
-- was added. IDs are stored as text so this works with the existing ID type.
-- Legacy requests with a missing Auth user keep their history with no actor ID.
insert into public.document_request_status_history (
  request_id,
  actor_id,
  actor_role,
  previous_status,
  new_status,
  created_at
)
select
  request.id::text,
  resident.id,
  'resident',
  null,
  coalesce(request.status, 'Pending'),
  coalesce(request.created_at, now())
from public.document_requests as request
left join auth.users as resident on resident.id = request.user_id
where not exists (
  select 1
  from public.document_request_status_history as history
  where history.request_id = request.id::text
);

create or replace function public.staff_update_document_request(
  p_request_id text,
  p_status text,
  p_staff_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_user_id uuid;
  request_document_type text;
  old_status text;
  staff_role text;
begin
  staff_role := auth.jwt() -> 'app_metadata' ->> 'role';
  if auth.uid() is null or coalesce(staff_role, '') not in ('staff', 'admin') then
    raise exception 'Staff access required' using errcode = '42501';
  end if;

  if nullif(btrim(p_status), '') is null then
    raise exception 'A request status is required' using errcode = '22023';
  end if;

  select request.user_id, request.document_type, request.status
    into request_user_id, request_document_type, old_status
  from public.document_requests as request
  where request.id::text = p_request_id
  for update;

  if not found then
    raise exception 'Document request not found' using errcode = 'P0002';
  end if;

  if old_status is distinct from p_status and request_user_id is null then
    raise exception 'The request does not have a resident account to notify';
  end if;

  if old_status is not distinct from p_status
    and nullif(btrim(coalesce(p_staff_note, '')), '') is null then
    raise exception 'Change the status or add a staff note before saving'
      using errcode = '22023';
  end if;

  update public.document_requests as request
  set status = p_status
  where request.id::text = p_request_id;

  insert into public.document_request_status_history (
    request_id,
    actor_id,
    actor_role,
    previous_status,
    new_status,
    staff_note
  ) values (
    p_request_id,
    auth.uid(),
    staff_role,
    old_status,
    p_status,
    nullif(btrim(coalesce(p_staff_note, '')), '')
  );

  if old_status is distinct from p_status and request_user_id is not null then
    insert into public.resident_notifications (
      user_id,
      request_id,
      title,
      message
    ) values (
      request_user_id,
      p_request_id,
      'Document request update',
      format(
        'Your %s request status is now %s. View My Document Requests for the latest update.',
        request_document_type,
        p_status
      )
    );
  end if;
end;
$$;

revoke all on function public.log_document_request_submission() from public;
revoke all on function public.staff_update_document_request(text, text, text)
  from public;
grant execute on function public.staff_update_document_request(text, text, text)
  to authenticated;

commit;
