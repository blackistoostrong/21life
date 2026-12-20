alter table public.live_game_telemetry add column recovered_operations integer
  check (recovered_operations >= 0);
create function public.get_admin_recovered_live_operations() returns bigint
language sql stable security invoker set search_path = '' as $$
  select coalesce(sum(recovered_operations),0)::bigint from public.live_game_telemetry
  where updated_at >= statement_timestamp()-interval '14 days'
$$;
revoke all on function public.get_admin_recovered_live_operations() from public,anon,authenticated;
grant execute on function public.get_admin_recovered_live_operations() to service_role;
notify pgrst,'reload schema';
