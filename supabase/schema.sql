-- Pay or Quit. Run once in the Supabase SQL editor.
-- Every table has RLS on with no policies: only the server-side service key can read or write.
create table if not exists games (id text primary key, play_id text unique, app_store_id text, data jsonb not null, created_at timestamptz default now());
create table if not exists reviews (id text primary key, game_id text not null references games(id) on delete cascade, platform text not null, date timestamptz not null, score int not null, version text, text text not null);
create index if not exists reviews_game_date on reviews (game_id, date desc);
create table if not exists classifications (review_id text primary key references reviews(id) on delete cascade, game_id text not null references games(id) on delete cascade, engine text not null, data jsonb not null);
create index if not exists classifications_game on classifications (game_id);
create table if not exists versions (game_id text not null references games(id) on delete cascade, platform text not null, label text not null, first_seen timestamptz not null, negatives int not null, data jsonb not null, primary key (game_id, platform, label));
create table if not exists reports (game_id text primary key references games(id) on delete cascade, built_at timestamptz not null, data jsonb not null);
create table if not exists scans (id text primary key, game_id text not null references games(id) on delete cascade, at timestamptz not null, data jsonb not null);
create table if not exists chat_logs (id bigint generated always as identity primary key, at timestamptz default now(), data jsonb not null);
create table if not exists usage_logs (id bigint generated always as identity primary key, at timestamptz default now(), data jsonb not null);
create table if not exists translations (key text primary key, text text not null);
create table if not exists counters (key text primary key, n int not null default 0, at timestamptz default now());

create or replace function bump_counter(k text) returns int language sql security definer set search_path = public as $$
  insert into counters (key, n) values (k, 1) on conflict (key) do update set n = counters.n + 1 returning n;
$$;
revoke execute on function bump_counter(text) from public, anon, authenticated;
grant execute on function bump_counter(text) to service_role;

do $$ declare t text; begin
  foreach t in array array['games','reviews','classifications','versions','reports','scans','chat_logs','usage_logs','translations','counters'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;
