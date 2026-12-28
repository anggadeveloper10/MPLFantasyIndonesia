-- Fantasy MPL ID: skema dasar
create type lane as enum ('EXP','JG','MID','GOLD','ROAM');
create type chip_type as enum ('wc','tc','bb');

create table teams (
  code text primary key,
  name text not null,
  color text not null
);

create table players (
  id serial primary key,
  name text not null unique,
  team_code text not null references teams(code),
  role lane not null,
  price numeric(4,1) not null check (price >= 4),
  rating int,
  active boolean not null default true
);

create table scoring_rules (
  role lane primary key,
  kill_pts numeric(4,2) not null,
  assist_pts numeric(4,2) not null
);
insert into scoring_rules values ('EXP',0.6,0.2),('JG',0.6,0.2),('MID',0.5,0.2),('GOLD',0.5,0.2),('ROAM',0.9,0.15);

create table gameweeks (
  id int primary key,
  deadline timestamptz not null,
  finished boolean not null default false
);

create table fixtures (
  id serial primary key,
  gameweek_id int not null references gameweeks(id),
  round smallint not null,
  team_a text not null references teams(code),
  team_b text not null references teams(code),
  score_a smallint,
  score_b smallint
);

create table games (
  id serial primary key,
  fixture_id int not null references fixtures(id) on delete cascade,
  game_no smallint not null,
  winner_team text references teams(code),
  unique (fixture_id, game_no)
);

create table player_game_stats (
  game_id int references games(id) on delete cascade,
  player_id int references players(id),
  kills smallint not null default 0,
  deaths smallint not null default 0,
  assists smallint not null default 0,
  won boolean not null default false,
  is_mvp boolean not null default false,
  primary key (game_id, player_id)
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  team_name text not null default 'Tim Tanpa Nama',
  free_transfers smallint not null default 1 check (free_transfers between 0 and 2),
  invite_code text unique not null default upper(substr(md5(random()::text),1,8)),
  created_at timestamptz not null default now()
);

create table squads (
  id serial primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  gameweek_id int not null references gameweeks(id),
  captain_id int not null references players(id),
  vice_id int not null references players(id),
  chip chip_type,
  hits int not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id, gameweek_id),
  check (captain_id <> vice_id)
);

create table squad_players (
  squad_id int references squads(id) on delete cascade,
  slot smallint check (slot between 0 and 6),   -- 0-4 starter (EXP,JG,MID,GOLD,ROAM), 5-6 cadangan
  player_id int not null references players(id),
  primary key (squad_id, slot),
  unique (squad_id, player_id)
);

create table leagues (
  id serial primary key,
  name text not null,
  code text unique not null default upper(substr(md5(random()::text),1,8)),
  owner_id uuid references profiles(id) on delete set null,
  is_public boolean not null default false
);
create table league_members (
  league_id int references leagues(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  primary key (league_id, user_id)
);
insert into leagues (name, code, is_public) values ('Liga Umum','UMUM',true);

-- poin mentah per pemain per pekan (belum ada pengali kapten/chip)
create view player_week_points as
select f.gameweek_id, s.player_id,
  count(*)::int as games_played,
  (count(*) filter (where s.won))::int as wins,
  sum(s.kills)::int as kills, sum(s.deaths)::int as deaths, sum(s.assists)::int as assists,
  (count(*) filter (where s.is_mvp))::int as mvps,
  round((sum(s.kills*r.kill_pts + s.assists*r.assist_pts - s.deaths*0.4
        + case when s.won then 1 else 0 end + case when s.is_mvp then 2 else 0 end)
        + count(distinct f.id))::numeric, 2) as pts
from player_game_stats s
join games gm on gm.id = s.game_id
join fixtures f on f.id = gm.fixture_id
join players p on p.id = s.player_id
join scoring_rules r on r.role = p.role
group by f.gameweek_id, s.player_id;

-- saat daftar: profil + Liga Umum + liga teman pribadi (kode = invite_code)
create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare pr profiles; lid int;
begin
  insert into profiles (id, team_name)
    values (new.id, coalesce(nullif(new.raw_user_meta_data->>'team_name',''), 'Tim Tanpa Nama'))
    returning * into pr;
  insert into league_members (league_id, user_id) select l.id, new.id from leagues l where l.is_public;
  insert into leagues (name, code, owner_id) values ('Liga ' || pr.team_name, pr.invite_code, new.id) returning id into lid;
  insert into league_members (league_id, user_id) values (lid, new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();
