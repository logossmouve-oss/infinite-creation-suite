-- Restreindre add_credits_from_payment au service role uniquement
REVOKE EXECUTE ON FUNCTION public.add_credits_from_payment(UUID) FROM PUBLIC, anon, authenticated;

-- Fixer search_path sur set_updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
