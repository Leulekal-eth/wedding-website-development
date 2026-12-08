begin;

-- Guest records now live in the Google Sheet, so upload metadata can no longer
-- reference Supabase guest tables. Existing rows keep their ids.
alter table public.wedding_uploads drop constraint if exists wedding_uploads_invitation_id_fkey;
alter table public.wedding_uploads drop constraint if exists wedding_uploads_public_submission_id_fkey;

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
    select count(*)
    into existing_photo_count
    from public.wedding_uploads
    where (
        (new.invitation_id is not null and invitation_id = new.invitation_id)
        or (new.public_submission_id is not null and public_submission_id = new.public_submission_id)
      )
      and mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif')
      and status in ('pending', 'uploaded');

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
