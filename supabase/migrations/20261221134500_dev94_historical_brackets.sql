-- Preserve unknown historical brackets. Reuse each installed definition to retain
-- visibility, filters, ownership and grants. Fail atomically on incompatible drift.
do $migration$
declare
  target regprocedure;
  original text;
  replacement text;
begin
  foreach target in array array[
    'public.get_arena_analytics_bundle_base(uuid,timestamptz,timestamptz)'::regprocedure,
    'public.get_arena_analytics_bundle_v2(uuid,timestamptz,timestamptz,text)'::regprocedure,
    'public.get_public_arena_analytics_bundle(uuid,timestamptz,timestamptz)'::regprocedure,
    'public.get_personal_analytics_facts(uuid)'::regprocedure,
    'public.get_global_analytics_facts()'::regprocedure
  ] loop
    original := pg_get_functiondef(target);
    replacement := regexp_replace(original,
      'coalesce[(]participant[.]deck_bracket_snapshot, deck[.]bracket(, guest_deck[.]bracket)?[)]',
      'participant.deck_bracket_snapshot', 'gi');
    if replacement = original then
      raise exception 'Unexpected historical bracket expression in %', target;
    end if;
    execute replacement;
  end loop;
end
$migration$;
notify pgrst, 'reload schema';
