-- THE CASTLE WALL'S LEADERBOARD: Rain Girl's own table (public.scores), with a LABEL on every row saying which game it is from.
-- Run this once in the Supabase project's SQL editor (running it again is safe). It changes nothing for Rain Girl:
--   * every score already there is labelled 'rain-girl', and so is every score Rain Girl sends from now on (the label's default);
--   * reading the table itself still gives Rain Girl's scores only - its game and its README's picture need no change;
--   * The Castle Wall's scores are labelled 'castle-wall' and are read through a view of their own, public.wall_scores.
-- Anyone may read the boards and add a score; nobody may change or delete one. What a game sends is checked here, not trusted.

alter table public.scores add column if not exists game text not null default 'rain-girl';
create index if not exists scores_game_top   on public.scores (game, score desc, created_at);
create index if not exists scores_game_month on public.scores (game, created_at, score desc);

-- the table's own limits were Rain Girl's (10 rounds, 40000); they become the widest any game needs, and each game's own are in score_in below
do $$ declare c record; begin
  for c in select conname from pg_constraint
           where conrelid = 'public.scores'::regclass and contype = 'c'
             and (pg_get_constraintdef(oid) ilike '%round%' or pg_get_constraintdef(oid) ilike '%score%') loop
    execute format('alter table public.scores drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.scores add constraint scores_round_check check (round between 1 and 60);
alter table public.scores add constraint scores_score_check check (score between 0 and 400000);
alter table public.scores drop constraint if exists scores_game_check;
alter table public.scores add constraint scores_game_check check (game in ('rain-girl', 'castle-wall'));

-- what a score may be: filled in and checked by the database itself (Rain Girl's part is as it was)
create or replace function public.score_in() returns trigger language plpgsql security definer set search_path = public as $$
declare who text;
begin
  new.game := coalesce(nullif(btrim(new.game), ''), 'rain-girl');
  new.user_id := auth.uid();
  who := case when auth.uid() is null then null
              else coalesce(auth.jwt() -> 'user_metadata' ->> 'user_name', auth.jwt() -> 'user_metadata' ->> 'preferred_username') end;
  new.github := who;
  if who is not null then new.name := left(who, 12); end if;                         -- (signed in: their own name, always)
  new.name := btrim(regexp_replace(new.name, '[[:cntrl:]]', '', 'g'));
  if new.name = '' then new.name := '???'; end if;
  new.created_at := now();                                                           -- (not the game's clock)
  if new.game = 'rain-girl' then
    if new.round > 10 or new.score > 40000 then raise exception 'ten rounds, 40000 at most'; end if;
    if new.won and new.round <> 10 then raise exception 'a won game ends in round 10'; end if;
    if new.score > new.round * 3200 then raise exception 'more than % rounds can score', new.round; end if;
    if new.stars > new.round * 3 then raise exception 'three stars a round at most'; end if;
  else
    -- The Castle Wall: rounds until she is worn out. Twelve to catch a round, each worth at most 150 in the first round and a fifth more
    -- each round after, an elite two and a half times that; a round cleared is worth 200 a round and 5 a second left of its 100
    new.stars := 0; new.burnt := 0; new.won := false;
    if new.score > new.round * 5000 * (1 + 0.2 * new.round) then raise exception 'more than % rounds can score', new.round; end if;
  end if;
  -- (a brake: one score every 20 s from one signed-in player)
  if new.user_id is not null and exists (select 1 from public.scores where user_id = new.user_id and created_at > now() - interval '20 seconds') then
    raise exception 'one score at a time';
  end if;
  return new;
end $$;
drop trigger if exists score_in on public.scores;
create trigger score_in before insert on public.scores for each row execute function public.score_in();

-- reading the table: Rain Girl's scores (so its game, unchanged, shows its own board and nothing else)
alter table public.scores enable row level security;
drop policy if exists "read the board" on public.scores;
create policy "read the board" on public.scores for select to anon, authenticated using (game = 'rain-girl');
drop policy if exists "add a score" on public.scores;
create policy "add a score" on public.scores for insert to anon, authenticated with check (true);
grant select, insert on public.scores to anon, authenticated;
revoke update, delete on public.scores from anon, authenticated;

-- The Castle Wall's board: the same table's rows with its label (a view reads with its owner's rights, so the rule above does not hide them)
create or replace view public.wall_scores as
  select id, name, github, score, round, created_at from public.scores where game = 'castle-wall';
grant select on public.wall_scores to anon, authenticated;
