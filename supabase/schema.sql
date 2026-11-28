-- THE CASTLE WALL'S LEADERBOARD (Supabase: run this once in the project's SQL editor; running it again is safe).
-- Anyone may read the board and add a score; nobody may change or delete one (only the project's owner, from the dashboard).
-- What the game sends is checked here, not trusted: a score has to be one a played game can make.
-- A game is rounds, each stronger than the last, until she is worn out: a catch is worth 50-150 in the first round and a fifth more each
-- round after (an elite two and a half times that); a round cleared is worth 200 a round and 5 a second left of its 100.

create table if not exists public.wall_scores (
  id         bigint generated always as identity primary key,
  name       text    not null check (char_length(name) between 1 and 12),
  score      integer not null check (score between 0 and 30000),
  caught     integer not null check (caught between 0 and 400),
  level      integer not null check (level between 1 and 40),
  round      integer not null check (round between 1 and 60),
  created_at timestamptz not null default now()
);
create index if not exists wall_scores_top   on public.wall_scores (score desc, created_at);
create index if not exists wall_scores_month on public.wall_scores (created_at, score desc);

create or replace function public.wall_score_in() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.name := btrim(regexp_replace(new.name, '[[:cntrl:]]', '', 'g'));
  if new.name = '' then new.name := '???'; end if;
  new.created_at := now();                                                           -- (not the game's clock)
  if new.score > new.caught * 375 * (1 + 0.2 * new.round) + new.round * (200 * new.round + 500) then raise exception 'more than % catches in % rounds can score', new.caught, new.round; end if;
  if new.caught > new.round * 12 then raise exception 'twelve to catch a round'; end if;
  if new.caught < (new.round - 1) * 12 then raise exception 'round % is reached by clearing those before it', new.round; end if;
  return new;
end $$;
drop trigger if exists wall_score_in on public.wall_scores;
create trigger wall_score_in before insert on public.wall_scores for each row execute function public.wall_score_in();

alter table public.wall_scores enable row level security;
drop policy if exists "read the wall's board" on public.wall_scores;
create policy "read the wall's board" on public.wall_scores for select to anon, authenticated using (true);
drop policy if exists "add a wall score" on public.wall_scores;
create policy "add a wall score" on public.wall_scores for insert to anon, authenticated with check (true);
grant select, insert on public.wall_scores to anon, authenticated;
revoke update, delete on public.wall_scores from anon, authenticated;
