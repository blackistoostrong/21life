-- Keep existing ratings and revision tombstones. Each account owns its revision.
alter table public.match_balance_feedback
  drop constraint match_balance_feedback_pkey,
  add primary key (match_id, author_id),
  add column first_rated_at timestamptz;
update public.match_balance_feedback set first_rated_at=updated_at where rating is not null;

alter policy balance_read on public.match_balance_feedback using (
  author_id=(select auth.uid()) and exists (
    select 1 from public.matches m join public.group_members gm on gm.group_id=m.group_id
    where m.id=match_id and gm.user_id=(select auth.uid())
  )
);

-- The recorder keeps the existing recap workflow. Other voters must have played.
create or replace function public.save_match_balance(p_group uuid,p_match uuid,p_rating integer,p_revision bigint)
returns bigint language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid(); saved bigint;
begin
  if actor is null or not exists (
    select 1 from public.matches m join public.group_members gm on gm.group_id=m.group_id
    where m.id=p_match and m.group_id=p_group and gm.user_id=actor
      and (m.created_by=actor or exists (
        select 1 from public.match_participants p where p.match_id=m.id and p.user_id=actor
      ))
  ) then raise exception 'Match participant required' using errcode='42501'; end if;
  if p_rating is not null and p_rating not between 1 and 5 then raise exception 'Invalid rating'; end if;
  if p_revision=0 then
    insert into public.match_balance_feedback(match_id,rating,author_id,first_rated_at)
    values(p_match,p_rating,actor,case when p_rating is not null then now() end)
    on conflict do nothing returning revision into saved;
  else
    update public.match_balance_feedback set rating=p_rating, revision=revision+1, updated_at=now(),
      first_rated_at=coalesce(first_rated_at,case when p_rating is not null then now() end)
      where match_id=p_match and author_id=actor and revision=p_revision
        and (first_rated_at is null or first_rated_at > now()-interval '24 hours')
      returning revision into saved;
  end if;
  if saved is null then
    select revision into saved from public.match_balance_feedback
      where match_id=p_match and author_id=actor and rating is not distinct from p_rating and revision=p_revision+1;
    if saved is null then raise exception 'BALANCE_REVISION_CONFLICT'; end if;
  end if;
  return saved;
end $$;

-- Existing match_completed notifications already carry the match id.
-- History is queried on demand, without retroactive sends or more push traffic.
create function public.balance_inbox(p_match uuid default null,p_offset integer default 0)
returns table(match_id uuid, group_id uuid, group_name text, played_at timestamptz,
  commander text, rating smallint, revision bigint, editable boolean, average numeric, responses bigint, spread numeric)
language sql stable security definer set search_path = '' as $$
  with page as materialized (
    select m.id,m.group_id,g.name,m.played_at,
      (select p.commander_snapshot from public.match_participants p
       where p.match_id=m.id and p.user_id=auth.uid() limit 1) commander
    from public.matches m join public.groups g on g.id=m.group_id
    join public.group_members gm on gm.group_id=m.group_id and gm.user_id=auth.uid()
    where (p_match is null or m.id=p_match)
      and (m.created_by=auth.uid() or exists (
        select 1 from public.match_participants p where p.match_id=m.id and p.user_id=auth.uid()))
    order by m.played_at desc nulls last,m.id desc
    limit 11 offset greatest(0,p_offset)
  )
  select m.id,m.group_id,m.name::text,m.played_at,m.commander::text,
    mine.rating,coalesce(mine.revision,0),
    mine.first_rated_at is null or mine.first_rated_at > now()-interval '24 hours',
    summary.average,summary.responses,summary.spread
  from page m left join public.match_balance_feedback mine
    on mine.match_id=m.id and mine.author_id=auth.uid()
  left join lateral (
    select round(avg(v.rating),2) average,count(v.rating) responses,round(stddev_pop(v.rating),2) spread
    from public.match_balance_feedback v where v.match_id=m.id and v.rating is not null
    having max(v.first_rated_at)<=now()-interval '24 hours'
  ) summary on mine.rating is not null
  order by m.played_at desc nulls last,m.id desc
$$;
revoke all on function public.balance_inbox(uuid,integer) from public,anon;
grant execute on function public.balance_inbox(uuid,integer) to authenticated;

-- One observation per match. Use the exact mean for correlation, and bin
-- individual responses for the existing 1..5 distribution.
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
  'distribution',(select array_agg((select count(*) from eligible e join public.match_balance_feedback v on v.match_id=e.id where e.rating is not null and v.rating=g.value) order by g.value) from generate_series(1,5) g(value)),
  'segments',(select coalesce(jsonb_agg(to_jsonb(s) order by seats,win_condition,limited),'[]') from by_segment s)
) from eligible
having exists (select 1 from public.group_members where group_id=p_group and user_id=auth.uid())
$$;
revoke all on function public.table_balance_calibration(uuid) from public,anon;
grant execute on function public.table_balance_calibration(uuid) to authenticated;
notify pgrst,'reload schema';
