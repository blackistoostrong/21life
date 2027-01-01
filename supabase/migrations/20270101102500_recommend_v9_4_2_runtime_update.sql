-- Apply the production recommendation only after the public 9.4.2 assets exist.
DO $$
DECLARE current_recommended text;
BEGIN
  SELECT recommended_version INTO current_recommended
  FROM public.app_runtime_configuration WHERE id = true FOR UPDATE;
  IF current_recommended IS NULL THEN
    RAISE EXCEPTION 'Runtime configuration row is missing';
  END IF;
  IF string_to_array(current_recommended, '.')::integer[] > ARRAY[9, 4, 2]::integer[] THEN
    RAISE EXCEPTION 'Refusing to downgrade runtime recommendation';
  END IF;
  UPDATE public.app_runtime_configuration
  SET recommended_version = '9.4.2',
      release_notes = CASE WHEN EXISTS (
        SELECT 1 FROM jsonb_array_elements(COALESCE(release_notes, '[]'::jsonb)) AS entries(note)
        WHERE note ->> 'version' = '9.4.2'
      ) THEN COALESCE(release_notes, '[]'::jsonb)
      ELSE COALESCE(release_notes, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
        'version', '9.4.2',
        'it', 'Nuova classifica dei mazzi più giocati nelle stagioni precedenti e titolo per la barra di equilibrio tra i mazzi.',
        'en', 'See the most played decks in previous seasons and a clearer deck balance label during setup.'
      )) END,
      updated_at = now()
  WHERE id = true;
END;
$$;
