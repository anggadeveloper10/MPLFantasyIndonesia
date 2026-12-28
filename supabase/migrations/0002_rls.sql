-- Row Level Security
alter table teams enable row level security;
alter table players enable row level security;
alter table scoring_rules enable row level security;
alter table gameweeks enable row level security;
alter table fixtures enable row level security;
alter table games enable row level security;
alter table player_game_stats enable row level security;
alter table profiles enable row level security;
alter table squads enable row level security;
alter table squad_players enable row level security;
alter table leagues enable row level security;
alter table league_members enable row level security;

-- data referensi: baca-saja
create policy "read" on teams for select using (true);
create policy "read" on players for select using (true);
create policy "read" on scoring_rules for select using (true);
create policy "read" on gameweeks for select using (true);
create policy "read" on fixtures for select using (true);
create policy "read" on games for select using (true);
create policy "read" on player_game_stats for select using (true);
grant select on player_week_points to anon, authenticated;

-- profil: nama tim terlihat semua orang, hanya team_name yang boleh diubah pemiliknya
create policy "profil terbaca" on profiles for select using (true);
create policy "ubah profil sendiri" on profiles for update using (id = auth.uid());
revoke update on profiles from anon, authenticated;
grant update (team_name) on profiles to authenticated;

-- skuad: milik sendiri kapan saja. Skuad orang lain dibaca lewat RPC setelah tenggat.
-- Penulisan HANYA lewat RPC save_squad.
create policy "skuad sendiri" on squads for select using (user_id = auth.uid());
create policy "isi skuad sendiri" on squad_players for select
  using (exists (select 1 from squads s where s.id = squad_id and s.user_id = auth.uid()));

create policy "liga terbaca" on leagues for select using (
  is_public or owner_id = auth.uid()
  or exists (select 1 from league_members m where m.league_id = id and m.user_id = auth.uid()));
create policy "anggota liga terbaca" on league_members for select using (true);
-- bergabung ke liga hanya lewat RPC join_league(kode)
