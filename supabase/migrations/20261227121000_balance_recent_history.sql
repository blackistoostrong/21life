-- Preserve legacy aggregates, visibility and historical snapshots.
create or replace function public.table_balance_data(p_group uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
with access_ok as (
  select 1 from public.group_members where group_id=p_group and user_id=auth.uid()
), decks as (
  select d.id,d.bracket from public.decks d
  join public.group_members gm on gm.user_id=d.user_id and gm.group_id=p_group
  where d.group_id is null or d.group_id=p_group
  union all
  select d.id,d.bracket from public.arena_guest_decks d
  join public.arena_guests g on g.id=d.guest_id where g.group_id=p_group
), seats as (
  select m.id, coalesce(l.ended_at,m.played_at) as finished, m.is_draw, m.win_condition, m.tracking_version, m.duration_seconds as seconds,
    m.starting_life as life,l.started_at,l.ended_at,coalesce(p.deck_id,p.guest_deck_id) deck,
    p.is_winner, p.eliminated_at, p.final_life, p.final_infect, p.life_lost, p.life_gained,
    p.eliminations_caused kills, p.life_damage_dealt damage,p.infect_dealt poison,p.tracked_event_count events,
    count(*) over(partition by m.id) n,
    count(*) over(partition by m.id,coalesce(p.deck_id,p.guest_deck_id)) copies
  from public.matches m join public.match_participants p on p.match_id=m.id
  left join public.live_games l on l.match_id=m.id and l.group_id=m.group_id and l.status='ended'
  where m.group_id=p_group and coalesce(l.ended_at,m.played_at)<statement_timestamp()
), totals as (
  select *,damage+poison*life/10.0 attack,
    sum(damage+poison*life/10.0) over(partition by id) attacks,
    sum(kills) over(partition by id) eliminations
  from seats where n>=2
), components as (
  select id,
    max(least(1.0,greatest(0.0,final_infect/10.0,(life-final_life)::numeric/life,
      life_lost::numeric/nullif(life+life_gained,0)))) filter(where is_winner and final_life is not null
      and final_infect is not null and life_lost is not null and life_gained is not null) pressure,
    case when count(attack)=n and attacks>0 then
      1-sum(abs(attack/nullif(attacks,0)-1.0/n))/(2*(1-1.0/n)) end distribution,
    case when count(kills)=n and 2*eliminations>=n-1 then
      1-sum(abs(kills::numeric/nullif(eliminations,0)-1.0/n))/(2*(1-1.0/n)) end eliminations_score,
    case when seconds<=18000 and started_at is not null and ended_at is not null
      and abs(extract(epoch from ended_at-started_at)-seconds)<=2
      and bool_and(case when is_winner then eliminated_at is null else eliminated_at is not null
        and eliminated_at between started_at and ended_at+interval '2 seconds' end)
      then avg(least(1.0,extract(epoch from eliminated_at-started_at)/seconds)) filter(where not is_winner) end survival
  from totals
  where tracking_version>0 and win_condition='last_standing' and not is_draw and seconds>=180 and life>0
  group by id,n,attacks,eliminations,seconds,started_at,ended_at
  having count(*) filter(where is_winner)=1 and sum(events)>=10
    and ((sum(damage)>=20 and 2*sum(damage)>=sum(life_lost)) or sum(poison)>=10)
), observed as (
  select *, (coalesce(40*pressure,0)+coalesce(35*distribution,0)+coalesce(15*eliminations_score,0)+coalesce(10*survival,0))
    /nullif((case when pressure is null then 0 else 40 end)+(case when distribution is null then 0 else 35 end)
      +(case when eliminations_score is null then 0 else 15 end)+(case when survival is null then 0 else 10 end),0) score
  from components
), samples as (
  select deck,is_draw,is_winner,case when is_winner then 1 else 0 end-1.0/n delta,
    coalesce(1.5-score,1) weight,
    -- Keep older evidence in sparse groups, halve the recent bonus every 90 days.
    0.25 + 0.75 * power(0.5::double precision,
      extract(epoch from statement_timestamp()-finished)::double precision / 7776000) as freshness
    from totals left join observed using(id)
  where copies=1 and deck is not null
), history as (
  select deck,count(*) total,count(*) filter(where not is_draw) decisive,
    count(*) filter(where not is_draw and is_winner) wins,
    sum(delta) filter(where not is_draw) v2,sum(delta*weight) filter(where not is_draw) v4,
    sum(weight) filter(where not is_draw) weights,
    sum(freshness) filter(where not is_draw) recent_n,
    sum(weight*freshness) filter(where not is_draw) recent_weights,
    sum(delta*weight*freshness) filter(where not is_draw) recent_delta
  from samples group by deck
)
select jsonb_build_object('group',p_group,'asOf',statement_timestamp(),
  'decks', (select coalesce(jsonb_object_agg(d.id,jsonb_build_object(
    'bracket',case when d.bracket ~ '^[1-5]$' then d.bracket::int end,
    'total',coalesce(h.total,0),'n',coalesce(h.decisive,0),'wins',coalesce(h.wins,0),
    'v2',coalesce(h.v2,0),'v4',coalesce(h.v4,0),'weights',coalesce(h.weights,0),
    'recentN',coalesce(h.recent_n,0),'recentWeights',coalesce(h.recent_weights,0),
    'recentDelta',coalesce(h.recent_delta,0))),'{}')
    from decks d left join history h on h.deck=d.id),
  'observationFormula','observed-2026-12-v1','observations',(select coalesce(jsonb_object_agg(id,(to_jsonb(o)-'id') || jsonb_build_object('formula','observed-2026-12-v1')),'{}') from observed o where score is not null))
from access_ok
$$;

-- Compare V4 and V5 on the same mature, rated matches only.
create or replace function public.table_balance_calibration(p_group uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
with eligible as (
  select m.id, m.win_condition, coalesce(m.tracking_version,0)=0 as manual,
    f.rating, p.prediction,
    (select count(*) from public.match_participants part where part.match_id=m.id) as seats
  from public.matches m
  left join lateral (
    select avg(v.rating) rating from public.match_balance_feedback v
    where v.match_id=m.id and v.rating is not null
    having max(v.first_rated_at)<=now()-interval '24 hours'
  ) f on true
  left join public.live_games l on l.match_id=m.id and l.group_id=m.group_id and l.status='ended'
  left join public.table_predictions p on p.live_id=l.id and p.group_id=m.group_id
  where m.group_id=p_group and exists (
    select 1 from public.group_members gm where gm.group_id=p_group and gm.user_id=auth.uid()
  )
), rated as (
  select *, (prediction->>'v2')::double precision as v2, (prediction->>'v4')::double precision as v4,
    case when jsonb_typeof(prediction->'v5')='number' then
      case when (prediction->>'v5')::numeric between 0 and 100 then (prediction->>'v5')::double precision end
    end as v5,
    case when prediction->>'limited' ~ '^[0-9]+$' then (prediction->>'limited')::int end as limited
  from eligible
  where rating is not null and jsonb_typeof(prediction->'v2')='number' and jsonb_typeof(prediction->'v4')='number'
    and (prediction->>'v2')::numeric between 0 and 100 and (prediction->>'v4')::numeric between 0 and 100
), by_segment as (
  select seats,win_condition,limited,count(*) as sample,
    case when count(*)>=5 then corr(v2,rating) end as v2,
    case when count(*)>=5 then corr(v4,rating) end as v4,
    count(v5) as paired5,
    case when count(v5)>=5 then corr(v5,rating) end as v5,
    case when count(v5)>=5 then corr(v4,rating) filter(where v5 is not null) end as baseline4
  from rated group by seats,win_condition,limited
)
select jsonb_build_object(
  'eligible',count(*),'rated',count(rating),'manual',count(*) filter(where manual),
  'manualRated',count(rating) filter(where manual),'paired',(select count(*) from rated),
  'distribution',(select array_agg((select count(*) from eligible e join public.match_balance_feedback v on v.match_id=e.id where e.rating is not null and v.rating=g.value) order by g.value) from generate_series(1,5) g(value)),
  'segments',(select coalesce(jsonb_agg(to_jsonb(s) order by seats,win_condition,limited),'[]') from by_segment s)
) from eligible
having exists (select 1 from public.group_members where group_id=p_group and user_id=auth.uid())
$$;
notify pgrst,'reload schema';
