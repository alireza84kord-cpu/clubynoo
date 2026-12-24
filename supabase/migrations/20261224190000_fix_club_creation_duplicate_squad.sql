CREATE OR REPLACE FUNCTION public.create_club_with_squad(
  p_name text,
  p_city text DEFAULT NULL,
  p_stadium text DEFAULT 'ورزشگاه اختصاصی'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_club uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'برای ساخت باشگاه ابتدا وارد حساب شو.';
  END IF;
  IF length(trim(coalesce(p_name, ''))) < 3 OR length(trim(p_name)) > 32 THEN
    RAISE EXCEPTION 'نام باشگاه باید بین ۳ تا ۳۲ نویسه باشد.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.clubs WHERE owner_id = v_uid) THEN
    RAISE EXCEPTION 'برای هر حساب فقط یک باشگاه مجاز است.';
  END IF;
  INSERT INTO public.clubs (
    owner_id, name, country, city, stadium_name, home_color, away_color
  ) VALUES (
    v_uid, trim(p_name), 'ایران',
    nullif(trim(coalesce(p_city, '')), ''),
    coalesce(nullif(trim(coalesce(p_stadium, '')), ''), 'ورزشگاه اختصاصی'),
    '#168eea', '#f0f4f8'
  ) RETURNING id INTO v_club;

  -- The clubs AFTER INSERT trigger creates the initial 26-player squad.
  -- Keep player generation in one place to prevent duplicate rosters.
  INSERT INTO public.club_tactics (club_id) VALUES (v_club);
  INSERT INTO public.club_fan_metrics (club_id, fan_count) VALUES (v_club, 1000);
  INSERT INTO public.club_reputation (club_id) VALUES (v_club);
  RETURN v_club;
END;
$$;

REVOKE ALL ON FUNCTION public.create_club_with_squad(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_club_with_squad(text, text, text) TO authenticated;
