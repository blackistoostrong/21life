create function public.table_balance_calibration(p_group uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
with eligible as (
  select m.id, m.win_condition, coalesce(m.tracking_version,0)=0 as manual,
    f.rating, p.prediction,
    (select count(*) from public.match_participants part where part.match_id=m.id) as seats
  from public.matches m
  left join public.match_balance_feedback f on f.match_id=m.id
  left join public.live_games l on l.match_id=m.id and l.group_id=m.group_id and l.status='ended'
  left join public.table_predictions p on p.live_id=l.id and p.group_id=m.group_id
  where m.group_id=p_group
), rated as (
  select *, (prediction->>'v2')::double precision as v2, (prediction->>'v4')::double precision as v4,
    case when prediction->>'limited' ~ '^[0-9]+$' then (prediction->>'limited')::int end as limited
  from eligible
  where rating is not null and jsonb_typeof(prediction->'v2')='number' and jsonb_typeof(prediction->'v4')='number'
    and (prediction->>'v2')::numeric between 0 and 100 and (prediction->>'v4')::numeric between 0 and 100
), by_segment as (
  select seats,win_condition,limited,count(*) as sample,
    case when count(*)>=5 then corr(v2,rating) end as v2,
    case when count(*)>=5 then corr(v4,rating) end as v4
  from rated group by seats,win_condition,limited
)
select jsonb_build_object(
  'eligible',count(*),'rated',count(rating),'manual',count(*) filter(where manual),
  'manualRated',count(rating) filter(where manual),'paired',(select count(*) from rated),
  'distribution',(select array_agg((select count(*) from eligible where rating=g.value) order by g.value) from generate_series(1,5) g(value)),
  'segments',(select coalesce(jsonb_agg(to_jsonb(s) order by seats,win_condition,limited),'[]') from by_segment s)
) from eligible
having exists (select 1 from public.group_members where group_id=p_group and user_id=auth.uid())
$$;
revoke all on function public.table_balance_calibration(uuid) from public,anon;
grant execute on function public.table_balance_calibration(uuid) to authenticated;
notify pgrst,'reload schema';
