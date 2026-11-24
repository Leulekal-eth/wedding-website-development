create or replace function public.enforce_wedding_photo_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing_photo_count bigint;
begin
  if new.mime_type in (
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif'
  ) then
    perform 1
    from public.wedding_invitation_links
    where id = new.invitation_id
      and revoked_at is null
    for update;

    if not found then
      raise exception 'invitation_unavailable' using errcode = '23503';
    end if;

    select count(*)
    into existing_photo_count
    from public.wedding_uploads
    where invitation_id = new.invitation_id
      and mime_type in (
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/heic',
        'image/heif'
      )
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

drop trigger if exists wedding_uploads_enforce_photo_limit on public.wedding_uploads;
create trigger wedding_uploads_enforce_photo_limit
before insert on public.wedding_uploads
for each row
execute function public.enforce_wedding_photo_limit();
