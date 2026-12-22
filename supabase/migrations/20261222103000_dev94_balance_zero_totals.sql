-- PostgreSQL evaluates aggregates before their enclosing CASE. A tracked
-- match with no attacks or no kills must not invalidate the entire group.
do $migration$
declare
  original text := pg_get_functiondef('public.table_balance_data(uuid)'::regprocedure);
  revised text;
begin
  revised := replace(original, 'attack/attacks', 'attack/nullif(attacks,0)');
  revised := replace(revised, 'kills::numeric/eliminations', 'kills::numeric/nullif(eliminations,0)');
  if position('attack/nullif(attacks,0)' in revised) = 0
     or position('kills::numeric/nullif(eliminations,0)' in revised) = 0 then
    raise exception 'Unexpected balance aggregate definitions';
  end if;
  if revised <> original then execute revised; end if;
end
$migration$;
