begin;

create table public.wedding_public_rsvp_submissions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  response text not null check (response in ('accept', 'decline')),
  decline_reason text,
  created_at timestamptz not null default now(),
  constraint wedding_public_rsvp_submission_fields check (
    (response = 'accept' and decline_reason is null)
    or (response = 'decline' and nullif(btrim(decline_reason), '') is not null and length(btrim(decline_reason)) <= 1000)
  )
);

create table public.wedding_public_rsvp_attendees (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.wedding_public_rsvp_submissions(id) on delete cascade,
  guest_name text not null check (length(btrim(guest_name)) between 1 and 120),
  created_at timestamptz not null default now()
);

alter table public.wedding_public_rsvp_submissions enable row level security;
alter table public.wedding_public_rsvp_attendees enable row level security;
revoke all on public.wedding_public_rsvp_submissions from public, anon, authenticated;
revoke all on public.wedding_public_rsvp_attendees from public, anon, authenticated;
grant select, insert, update, delete on public.wedding_public_rsvp_submissions to service_role;
grant select, insert, update, delete on public.wedding_public_rsvp_attendees to service_role;

create or replace function public.submit_public_wedding_rsvp(
  p_token_hash text,
  p_guest_names text[],
  p_response text,
  p_decline_reason text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_submission_id uuid;
  v_guest_name text;
begin
  if p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception using errcode = '22023', message = 'invalid_submission_token';
  end if;

  if p_guest_names is null or pg_catalog.cardinality(p_guest_names) not between 1 and 2 then
    raise exception using errcode = '22023', message = 'invalid_guest_names';
  end if;

  foreach v_guest_name in array p_guest_names loop
    if v_guest_name is null or pg_catalog.length(pg_catalog.btrim(v_guest_name)) not between 1 and 120 then
      raise exception using errcode = '22023', message = 'invalid_guest_name';
    end if;
  end loop;

  if p_response = 'accept' then
    if p_decline_reason is not null then
      raise exception using errcode = '22023', message = 'invalid_acceptance_fields';
    end if;
  elsif p_response = 'decline' then
    if nullif(pg_catalog.btrim(p_decline_reason), '') is null or pg_catalog.length(pg_catalog.btrim(p_decline_reason)) > 1000 then
      raise exception using errcode = '22023', message = 'invalid_decline_fields';
    end if;
  else
    raise exception using errcode = '22023', message = 'invalid_response';
  end if;

  insert into public.wedding_public_rsvp_submissions (token_hash, response, decline_reason)
  values (
    p_token_hash,
    p_response,
    case when p_response = 'decline' then pg_catalog.btrim(p_decline_reason) else null end
  )
  returning id into v_submission_id;

  foreach v_guest_name in array p_guest_names loop
    insert into public.wedding_public_rsvp_attendees (submission_id, guest_name)
    values (v_submission_id, pg_catalog.btrim(v_guest_name));
  end loop;

  return v_submission_id;
end;
$$;

revoke all on function public.submit_public_wedding_rsvp(text, text[], text, text) from public, anon, authenticated;
grant execute on function public.submit_public_wedding_rsvp(text, text[], text, text) to service_role;

alter table public.wedding_uploads alter column invitation_id drop not null;
alter table public.wedding_uploads
  add column public_submission_id uuid references public.wedding_public_rsvp_submissions(id) on delete cascade,
  add constraint wedding_uploads_single_submission check ((invitation_id is null) <> (public_submission_id is null));

create or replace function public.enforce_wedding_photo_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing_photo_count bigint;
begin
  if new.mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif') then
    if new.invitation_id is not null then
      perform 1
      from public.wedding_invitation_links
      where id = new.invitation_id and revoked_at is null
      for update;

      if not found then
        raise exception 'invitation_unavailable' using errcode = '23503';
      end if;

      select count(*) into existing_photo_count
      from public.wedding_uploads
      where invitation_id = new.invitation_id
        and mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif')
        and status in ('pending', 'uploaded');
    else
      perform 1
      from public.wedding_public_rsvp_submissions
      where id = new.public_submission_id
      for update;

      if not found then
        raise exception 'submission_unavailable' using errcode = '23503';
      end if;

      select count(*) into existing_photo_count
      from public.wedding_uploads
      where public_submission_id = new.public_submission_id
        and mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif')
        and status in ('pending', 'uploaded');
    end if;

    if existing_photo_count >= 3 then
      raise exception 'photo_limit_reached' using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_wedding_photo_limit() from public, anon, authenticated;
grant execute on function public.enforce_wedding_photo_limit() to service_role;

commit;
