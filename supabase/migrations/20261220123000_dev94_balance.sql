-- Preserve the effective column consumed by older clients and snapshot triggers.
alter table public.decks add column imported_bracket text,
  add column manual_bracket smallint check (manual_bracket between 1 and 5);

create function private.resolve_deck_bracket() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.imported_bracket := new.bracket;
    if new.manual_bracket is not null and auth.uid() is distinct from new.user_id then
      raise exception 'Owner required' using errcode = '42501';
    end if;
  elsif new.manual_bracket is distinct from old.manual_bracket then
    if auth.uid() is distinct from old.user_id or new.user_id is distinct from old.user_id then
      raise exception 'Owner required' using errcode = '42501';
    end if;
    new.imported_bracket := case when old.manual_bracket is null then old.bracket else old.imported_bracket end;
  elsif tg_argv[0] = 'import' then
    new.imported_bracket := new.bracket;
  else
    new.imported_bracket := case when old.manual_bracket is null then old.bracket else old.imported_bracket end;
  end if;
  new.bracket := coalesce(new.manual_bracket::text, new.imported_bracket);
  return new;
end $$;
create trigger deck_bracket_import before insert or update of bracket on public.decks
for each row execute function private.resolve_deck_bracket('import');
create trigger deck_bracket_override before update of manual_bracket, imported_bracket on public.decks
for each row execute function private.resolve_deck_bracket('override');

-- A cleared vote retains its revision so late offline edits cannot resurrect it.
create table public.match_balance_feedback (
  match_id uuid primary key references public.matches(id) on delete cascade,
  rating smallint check (rating between 1 and 5),
  author_id uuid not null references auth.users(id) on delete cascade,
  revision bigint not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.match_balance_feedback enable row level security;
revoke all on public.match_balance_feedback from anon, authenticated, public;
grant select on public.match_balance_feedback to authenticated;
create policy balance_read on public.match_balance_feedback for select to authenticated
using (exists (select 1 from public.matches m join public.group_members gm on gm.group_id=m.group_id
  where m.id=match_id and gm.user_id=(select auth.uid())));

create function public.save_match_balance(p_group uuid, p_match uuid, p_rating integer, p_revision bigint)
returns bigint language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid(); saved bigint;
begin
  if actor is null or not exists (
    select 1 from public.matches m join public.group_members gm on gm.group_id=m.group_id
    where m.id=p_match and m.group_id=p_group and m.created_by=actor and gm.user_id=actor
  ) then raise exception 'Match recorder required' using errcode='42501'; end if;
  if p_rating is not null and p_rating not between 1 and 5 then raise exception 'Invalid rating'; end if;
  if p_revision=0 then
    insert into public.match_balance_feedback(match_id,rating,author_id)
    values(p_match,p_rating,actor) on conflict do nothing returning revision into saved;
  else
    update public.match_balance_feedback set rating=p_rating, revision=revision+1, updated_at=now()
      where match_id=p_match and author_id=actor and revision=p_revision returning revision into saved;
  end if;
  if saved is null then
    select revision into saved from public.match_balance_feedback
      where match_id=p_match and author_id=actor and rating is not distinct from p_rating and revision=p_revision+1;
    if saved is null then raise exception 'BALANCE_REVISION_CONFLICT'; end if;
  end if;
  return saved;
end $$;
revoke all on function public.save_match_balance(uuid,uuid,integer,bigint) from public, anon;
grant execute on function public.save_match_balance(uuid,uuid,integer,bigint) to authenticated;
notify pgrst, 'reload schema';
