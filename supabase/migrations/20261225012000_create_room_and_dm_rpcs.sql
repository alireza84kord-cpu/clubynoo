create or replace function public.create_social_room(p_room_type text, p_title text)
returns uuid
language plpgsql
security definer
set search_path = public, auth, private
as $$
declare
  v_me uuid := auth.uid();
  v_id uuid;
  v_title text := btrim(coalesce(p_title, ''));
  v_type text := lower(btrim(coalesce(p_room_type, '')));
begin
  if v_me is null or not private.social_is_active() then
    raise exception 'ابتدا وارد حساب فعال شو';
  end if;
  if v_type not in ('group','channel') then
    raise exception 'نوع گفتگو معتبر نیست';
  end if;
  if char_length(v_title) < 2 or char_length(v_title) > 60 then
    raise exception 'نام گروه یا کانال باید بین ۲ تا ۶۰ نویسه باشد';
  end if;

  insert into public.social_rooms(room_type,title,owner_id,visibility)
  values(v_type,v_title,v_me,'public')
  returning id into v_id;

  insert into public.social_room_members(room_id,user_id,member_role)
  values(v_id,v_me,'owner');

  return v_id;
end;
$$;

create or replace function public.create_social_dm(p_username text)
returns uuid
language plpgsql
security definer
set search_path = public, auth, private
as $$
declare
  v_me uuid := auth.uid();
  v_target uuid;
  v_room uuid;
  v_title text;
  v_low uuid;
  v_high uuid;
begin
  if v_me is null or not private.social_is_active() then
    raise exception 'ابتدا وارد حساب فعال شو';
  end if;

  select id, coalesce(nullif(display_name,''), username)
    into v_target, v_title
  from public.profiles
  where username = lower(btrim(coalesce(p_username,'')))
    and status = 'active'
  limit 1;

  if v_target is null then
    raise exception 'نام کاربری پیدا نشد یا حساب فعال نیست';
  end if;
  if v_target = v_me then
    raise exception 'نمی‌توانی با خودت گفتگوی خصوصی بسازی';
  end if;

  v_low := least(v_me,v_target);
  v_high := greatest(v_me,v_target);
  perform pg_advisory_xact_lock(hashtextextended(v_low::text || ':' || v_high::text, 0));

  select r.id into v_room
  from public.social_rooms r
  where r.room_type = 'dm'
    and (select count(*) from public.social_room_members m where m.room_id=r.id and m.user_id in (v_me,v_target)) = 2
    and (select count(*) from public.social_room_members m where m.room_id=r.id) = 2
  order by r.created_at
  limit 1;

  if v_room is not null then
    return v_room;
  end if;

  insert into public.social_rooms(room_type,title,owner_id,visibility)
  values('dm',v_title,v_me,'private')
  returning id into v_room;

  insert into public.social_room_members(room_id,user_id,member_role)
  values(v_room,v_me,'owner'),(v_room,v_target,'member');

  return v_room;
end;
$$;

revoke all on function public.create_social_room(text,text) from public;
revoke all on function public.create_social_dm(text) from public;
grant execute on function public.create_social_room(text,text) to authenticated;
grant execute on function public.create_social_dm(text) to authenticated;
