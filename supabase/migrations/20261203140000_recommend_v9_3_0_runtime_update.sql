DO $$
DECLARE current_recommended text;
BEGIN
  SELECT recommended_version INTO current_recommended
  FROM public.app_runtime_configuration WHERE id = true FOR UPDATE;
  IF current_recommended IS NULL THEN
    RAISE EXCEPTION 'Runtime configuration row is missing';
  END IF;
  IF string_to_array(current_recommended, '.')::integer[] > ARRAY[9, 3, 0]::integer[] THEN
    RAISE EXCEPTION 'Refusing to downgrade runtime recommendation';
  END IF;
  UPDATE public.app_runtime_configuration
  SET recommended_version = '9.3.0',
      release_notes = CASE WHEN EXISTS (
        SELECT 1 FROM jsonb_array_elements(COALESCE(release_notes, '[]'::jsonb)) AS entries(note)
        WHERE note ->> 'version' = '9.3.0'
      ) THEN COALESCE(release_notes, '[]'::jsonb)
      ELSE COALESCE(release_notes, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
        'version', '9.3.0',
        'it', 'Nuova interfaccia e identità 21Life, accesso rapido ai Playgroup e ripresa della partita. Migliorati tastiera, logout, caricamento artwork e comandi al tavolo. Storico e statistiche più completi, preset e riepiloghi del Playgroup.',
        'en', 'Refreshed 21Life interface and identity, faster access to Playgroups and game resume. Improved keyboard handling, sign-out, artwork loading and table controls. More complete history and analytics, table presets and Playgroup recaps.'
      )) END,
      updated_at = now()
  WHERE id = true;
END;
$$;
