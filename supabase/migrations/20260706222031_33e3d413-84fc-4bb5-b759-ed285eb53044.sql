
-- 1) Coluna de opt-in por guia (padrão: desativado)
ALTER TABLE public.guides
  ADD COLUMN IF NOT EXISTS show_public_counter boolean NOT NULL DEFAULT false;

-- 2) Função pública somente-leitura: retorna apenas guias ativos que optaram por exibir
--    e apenas o número agregado de visitantes únicos concluídos.
CREATE OR REPLACE FUNCTION public.public_guide_completion_counts()
RETURNS TABLE(guide_id uuid, unique_completed_visitors bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT g.id AS guide_id,
         COUNT(DISTINCT a.visitor_token)::bigint AS unique_completed_visitors
  FROM public.guides g
  LEFT JOIN public.guide_unlock_attempts a
    ON a.guide_id = g.id AND a.completed_at IS NOT NULL
  WHERE g.active = true AND g.show_public_counter = true
  GROUP BY g.id;
$$;

REVOKE ALL ON FUNCTION public.public_guide_completion_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_guide_completion_counts() TO anon, authenticated;
