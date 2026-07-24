
-- 1. Tabela invitation_phrases
CREATE TABLE IF NOT EXISTS public.invitation_phrases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text text NOT NULL CHECK (length(btrim(text)) BETWEEN 4 AND 300),
  category text NOT NULL CHECK (category IN ('Gestante','Família','Retratos','Feminino','Infantil','Moda','Corporativo','Geral')),
  active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.invitation_phrases TO authenticated;
GRANT ALL ON public.invitation_phrases TO service_role;

ALTER TABLE public.invitation_phrases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage invitation phrases"
  ON public.invitation_phrases
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_invitation_phrases_updated
  BEFORE UPDATE ON public.invitation_phrases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. phrase_text em testimonial_invites
ALTER TABLE public.testimonial_invites
  ADD COLUMN IF NOT EXISTS phrase_text text;

-- 3. Atualiza RPC get_invite_preview para incluir phrase_text
DROP FUNCTION IF EXISTS public.get_invite_preview(text);

CREATE OR REPLACE FUNCTION public.get_invite_preview(_token text)
 RETURNS TABLE(valid boolean, client_first_name text, session_type text, watermarked_path text, phrase_text text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _inv record;
  _wp text;
BEGIN
  SELECT i.client_label, i.session_type, i.media_item_id, i.used_at, i.phrase_text
    INTO _inv
    FROM public.testimonial_invites i
   WHERE i.token = _token
   LIMIT 1;

  IF _inv IS NULL OR _inv.used_at IS NOT NULL THEN
    RETURN QUERY SELECT false, NULL::text, NULL::text, NULL::text, NULL::text;
    RETURN;
  END IF;

  IF _inv.media_item_id IS NOT NULL THEN
    SELECT m.watermarked_path INTO _wp
      FROM public.media_items m
     WHERE m.id = _inv.media_item_id AND m.is_active = true
     LIMIT 1;
  END IF;

  RETURN QUERY SELECT
    true,
    COALESCE(split_part(btrim(_inv.client_label), ' ', 1), '')::text,
    COALESCE(_inv.session_type, '')::text,
    _wp,
    _inv.phrase_text;
END;
$function$;

-- 4. Seed inicial
INSERT INTO public.invitation_phrases (text, category, active) VALUES
('Você faz parte da nossa história.', 'Geral', true),
('Foi uma honra registrar um capítulo da sua história.', 'Geral', true),
('Cada fotografia guarda uma memória. Obrigado por permitir que fizéssemos parte desse momento.', 'Geral', true),
('Algumas histórias merecem ser eternizadas através da fotografia.', 'Geral', true),
('Mais do que uma imagem, registramos momentos que permanecem para sempre.', 'Geral', true),
('A espera por uma nova vida merece ser eternizada.', 'Gestante', true),
('Um dos momentos mais especiais da sua história foi transformado em memória.', 'Gestante', true),
('Antes mesmo de chegar, esse amor já tinha uma história para contar.', 'Gestante', true),
('Cada detalhe dessa fase única merece ser lembrado para sempre.', 'Gestante', true),
('Foi uma alegria registrar a beleza e a emoção desse momento tão especial.', 'Gestante', true),
('Histórias de amor e conexão merecem ser guardadas para sempre.', 'Família', true),
('Cada família tem uma história única. Foi uma honra registrar a sua.', 'Família', true),
('O tempo passa, mas as memórias construídas juntos permanecem.', 'Família', true),
('Pequenos momentos se transformam nas maiores lembranças.', 'Família', true),
('Registrar uma família é eternizar aquilo que realmente importa.', 'Família', true),
('Foi um prazer revelar uma nova versão sua através da fotografia.', 'Retratos', true),
('Cada pessoa possui uma essência única que merece ser valorizada.', 'Retratos', true),
('Mais do que um retrato, registramos sua presença e sua personalidade.', 'Retratos', true),
('Uma fotografia revela aquilo que muitas vezes as palavras não conseguem dizer.', 'Retratos', true),
('Foi uma honra transformar sua essência em imagem.', 'Retratos', true),
('Toda mulher carrega uma história que merece ser celebrada.', 'Feminino', true),
('Um momento para reconhecer sua beleza, sua força e sua essência.', 'Feminino', true),
('Fotografar você foi revelar uma nova forma de enxergar sua própria história.', 'Feminino', true),
('Sua beleza está nos detalhes que tornam você única.', 'Feminino', true),
('Uma experiência para guardar na memória e no coração.', 'Feminino', true),
('A infância passa rápido, mas suas memórias permanecem para sempre.', 'Infantil', true),
('Cada sorriso, descoberta e pequeno detalhe merece ser guardado.', 'Infantil', true),
('Pequenos momentos de hoje serão grandes lembranças amanhã.', 'Infantil', true),
('Foi uma alegria registrar uma fase tão especial dessa história.', 'Infantil', true),
('Porque algumas fases da vida merecem ser revisitadas para sempre.', 'Infantil', true),
('Uma expressão, um conceito e uma identidade transformados em imagem.', 'Moda', true),
('A fotografia também é uma forma de contar quem somos.', 'Moda', true),
('Cada detalhe constrói uma história visual única.', 'Moda', true),
('Foi um prazer transformar criatividade e personalidade em fotografia.', 'Moda', true),
('Imagens que traduzem estilo, atitude e presença.', 'Moda', true),
('Sua imagem comunica antes mesmo das palavras.', 'Corporativo', true),
('Foi um prazer transformar sua identidade profissional em fotografia.', 'Corporativo', true),
('Grandes marcas são construídas por pessoas e histórias.', 'Corporativo', true),
('Uma imagem profissional transmite confiança e propósito.', 'Corporativo', true),
('Registrar sua essência profissional também faz parte da sua história.', 'Corporativo', true);
