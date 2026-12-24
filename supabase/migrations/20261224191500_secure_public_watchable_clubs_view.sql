GRANT SELECT (id, name, logo_url) ON TABLE public.clubs TO anon;
CREATE POLICY "Public can read club identity for match viewing"
ON public.clubs
FOR SELECT
TO anon
USING (true);
ALTER VIEW public.watchable_clubs SET (security_invoker = true);
