begin;
-- Run inside a rolled-back transaction against a populated development database.
do $test$
declare
  gid uuid; mid uuid; players uuid[]; outsider uuid; item record; report jsonb; before_count integer;
begin
  select m.group_id,m.id,array_agg(distinct p.user_id) into strict gid,mid,players
  from public.matches m join public.match_participants p on p.match_id=m.id
  join public.group_members gm on gm.user_id=p.user_id and gm.group_id=m.group_id
  where not exists(select from public.match_balance_feedback f where f.match_id=m.id)
  group by m.group_id,m.id having count(distinct p.user_id)>=3 limit 1;
  select id into strict outsider from public.profiles where id not in
    (select user_id from public.group_members where group_id=gid) limit 1;
  perform set_config('request.jwt.claim.sub',outsider::text,true);
  if exists(select from public.balance_inbox(mid)) then raise exception 'Outsider read'; end if;
  begin
    perform public.save_match_balance(gid,mid,5,0);
    raise exception 'Outsider write';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub',players[1]::text,true);
  before_count:=(public.table_balance_calibration(gid)->>'rated')::integer;
  perform public.save_match_balance(gid,mid,4,0);
  perform public.save_match_balance(gid,mid,4,0);
  perform public.save_match_balance(gid,mid,5,1);
  perform set_config('request.jwt.claim.sub',players[2]::text,true);
  perform public.save_match_balance(gid,mid,1,0);
  perform public.save_match_balance(gid,mid,null,1);
  perform public.save_match_balance(gid,mid,2,2);
  execute 'set local role authenticated';
  if (select count(*) from public.match_balance_feedback where match_id=mid)<>1 then raise exception 'Private votes'; end if;
  select * into strict item from public.balance_inbox(mid);
  if item.average is not null or item.rating is distinct from 2 or item.revision<>3 then raise exception 'Visibility'; end if;
  execute 'reset role';
  update public.match_balance_feedback set first_rated_at=now()-interval '25 hours' where match_id=mid;
  select * into strict item from public.balance_inbox(mid);
  if item.average is distinct from 3.5 or item.spread is distinct from 1.5 or item.responses<>2 or item.editable then raise exception 'Average'; end if;
  report:=public.table_balance_calibration(gid);
  if (report->>'rated')::integer is distinct from before_count+1 then raise exception 'Duplicate observation'; end if;
  begin
    perform public.save_match_balance(gid,mid,1,3);
    raise exception 'Late edit';
  exception when raise_exception then
    if sqlerrm<>'BALANCE_REVISION_CONFLICT' then raise; end if;
  end;
  perform set_config('request.jwt.claim.sub',players[3]::text,true);
  select * into strict item from public.balance_inbox(mid);
  if item.rating is not null or not item.editable or item.average is not null then raise exception 'Abstention'; end if;
end
$test$;
select 'privacy, idempotency, edits, removal, average, dispersion, expiry, abstention and calibration OK';
rollback;
