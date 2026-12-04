DO $$
DECLARE current_recommended text;
BEGIN
  SELECT recommended_version INTO current_recommended
  FROM public.app_runtime_configuration WHERE id = true FOR UPDATE;
  IF current_recommended IS NULL THEN
    RAISE EXCEPTION 'Runtime configuration row is missing';
  END IF;
  IF string_to_array(current_recommended, '.')::integer[] > ARRAY[9, 3, 1]::integer[] THEN
    RAISE EXCEPTION 'Refusing to downgrade runtime recommendation';
  END IF;
  UPDATE public.app_runtime_configuration
  SET recommended_version = '9.3.1',
      release_notes = CASE WHEN EXISTS (
        SELECT 1 FROM jsonb_array_elements(COALESCE(release_notes, '[]'::jsonb)) AS entries(note)
        WHERE note ->> 'version' = '9.3.1'
      ) THEN COALESCE(release_notes, '[]'::jsonb)
      ELSE COALESCE(release_notes, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
        'version', '9.3.1',
        'it', 'La nuova interfaccia 21Life: accesso rapido ai Playgroup e ripresa della partita, tastiera e logout migliorati, artwork su richiesta, storico e statistiche completi. Su tablet i comandi del tavolo sono visibili e distribuiti lungo la barra centrale; su telefono resta il menu compatto.',
        'en', 'The refreshed 21Life interface: faster Playgroup access and game resume, improved keyboard and sign-out, on-demand artwork, complete history and analytics. Tablet table controls are visible and spread across the center bar; phones keep the compact tools menu.'
      )) END,
      updated_at = now()
  WHERE id = true;
END;
$$;
