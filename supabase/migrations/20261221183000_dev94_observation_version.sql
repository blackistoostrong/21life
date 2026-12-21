-- Version the observation independently from each pre-game prediction.
-- Preserve the invoker rights and the original computation.
do $migration$
declare
  original text := pg_get_functiondef('public.table_balance_data(uuid)'::regprocedure);
  revised text;
begin
  if position('observed-2026-12-v1' in original) > 0 then return; end if;
  revised := replace(original, $old$'observations',(select$old$,
      $new$'observationFormula','observed-2026-12-v1','observations',(select$new$);
  if revised = original then raise exception 'Unexpected balance data format'; end if;
  original := revised;
  revised := replace(original, $old$jsonb_object_agg(id,to_jsonb(o)-'id')$old$,
      $new$jsonb_object_agg(id,(to_jsonb(o)-'id') || jsonb_build_object('formula','observed-2026-12-v1'))$new$);
  if revised = original then raise exception 'Unexpected observation format'; end if;
  execute revised;
end
$migration$;
