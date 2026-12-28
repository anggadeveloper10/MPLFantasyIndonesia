-- Fungsi bisnis. Semua aturan ditegakkan di server.

create function pw_games(p_player int, p_week int) returns int language sql stable as $$
  select coalesce((select games_played from player_week_points where player_id = p_player and gameweek_id = p_week), 0)
$$;

-- Simpan skuad pekan tertentu (validasi lengkap).
create or replace function save_squad(
  p_gameweek int, p_slots int[], p_captain int, p_vice int, p_chip chip_type default null
) returns void language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  roles lane[] := array['EXP','JG','MID','GOLD','ROAM']::lane[];
  dl timestamptz; prev_id int; prev int[]; new_cnt int := 0; free_n int; hit int; sid int; i int;
begin
  if uid is null then raise exception 'Belum masuk'; end if;
  select deadline into dl from gameweeks where id = p_gameweek;
  if dl is null then raise exception 'Pekan tidak ada'; end if;
  if dl < now() then raise exception 'Tenggat sudah lewat'; end if;
  if p_slots is null or array_length(p_slots,1) <> 7 then raise exception 'Skuad harus 7 pemain'; end if;
  if (select count(distinct x) from unnest(p_slots) x) <> 7 then raise exception 'Pemain ganda'; end if;
  if (select count(*) from players where id = any(p_slots) and active) <> 7 then raise exception 'Pemain tidak valid'; end if;
  if (select sum(price) from players where id = any(p_slots)) > 55.0 then raise exception 'Anggaran melebihi 55,0 DM'; end if;
  if exists (select 1 from players where id = any(p_slots) group by team_code having count(*) > 2)
    then raise exception 'Maksimal 2 pemain per tim'; end if;
  for i in 1..5 loop
    if (select role from players where id = p_slots[i]) <> roles[i] then raise exception 'Lane slot % salah', i; end if;
  end loop;
  if p_captain = p_vice or not (p_captain = any(p_slots[1:5])) or not (p_vice = any(p_slots[1:5]))
    then raise exception 'Kapten dan wakil harus dua starter berbeda'; end if;
  if p_chip is not null and exists (
    select 1 from squads where user_id = uid and gameweek_id <> p_gameweek and chip = p_chip)
    then raise exception 'Chip sudah dipakai'; end if;

  select id into prev_id from squads where user_id = uid and gameweek_id < p_gameweek order by gameweek_id desc limit 1;
  if prev_id is not null then
    select array_agg(player_id) into prev from squad_players where squad_id = prev_id;
    select count(*) into new_cnt from unnest(p_slots) x where not (x = any(prev));
  end if;
  select free_transfers into free_n from profiles where id = uid;
  hit := case when p_chip = 'wc' then 0 else greatest(0, new_cnt - free_n) * 4 end;

  insert into squads (user_id, gameweek_id, captain_id, vice_id, chip, hits)
    values (uid, p_gameweek, p_captain, p_vice, p_chip, hit)
    on conflict (user_id, gameweek_id) do update
      set captain_id = excluded.captain_id, vice_id = excluded.vice_id,
          chip = excluded.chip, hits = excluded.hits, updated_at = now()
    returning id into sid;
  delete from squad_players where squad_id = sid;
  for i in 1..7 loop insert into squad_players (squad_id, slot, player_id) values (sid, i-1, p_slots[i]); end loop;
end $$;
revoke all on function save_squad from public, anon;
grant execute on function save_squad to authenticated;

-- Rincian poin skuad pada satu pekan. Skuad pekan itu, atau skuad terakhir sebelumnya jika tidak disimpan.
-- Auto-sub, kapten/wakil, Triple Kapten, Bench Boost. Skuad orang lain baru terbuka setelah tenggat.
create or replace function squad_week_points(p_user uuid, p_week int)
returns table(slot int, player_id int, sub_for int, is_bench boolean, counted boolean,
              games int, wins int, kills int, deaths int, assists int, mvps int, mult int, pts numeric)
language plpgsql stable security definer set search_path = public as $$
declare
  sq squads; ids int[]; rls lane[];
  pid int[] := array[0,0,0,0,0,0,0]; sub int[] := array[0,0,0,0,0,0,0];
  usedb boolean[] := array[false,false,false,false,false,false,false];
  i int; j int; eff int := null; mm int; chip chip_type; w player_week_points; cnt boolean; mlt int;
begin
  if p_user is distinct from auth.uid()
     and (select deadline from gameweeks where id = p_week) >= now() then return; end if;
  select * into sq from squads s where s.user_id = p_user and s.gameweek_id <= p_week
    order by s.gameweek_id desc limit 1;
  if not found then return; end if;
  chip := case when sq.gameweek_id = p_week then sq.chip else null end;

  select array_agg(sp.player_id order by sp.slot), array_agg(pl.role order by sp.slot)
    into ids, rls from squad_players sp join players pl on pl.id = sp.player_id where sp.squad_id = sq.id;

  for i in 1..5 loop
    pid[i] := ids[i];
    if pw_games(ids[i], p_week) = 0 then
      for j in 6..7 loop
        if not usedb[j] and rls[j] = rls[i] and pw_games(ids[j], p_week) > 0 then
          usedb[j] := true; pid[i] := ids[j]; sub[i] := ids[i]; exit;
        end if;
      end loop;
    end if;
  end loop;
  pid[6] := ids[6]; pid[7] := ids[7];

  for i in 1..5 loop
    if ids[i] = sq.captain_id and pw_games(pid[i], p_week) > 0 then eff := pid[i]; end if;
  end loop;
  if eff is null then
    for i in 1..5 loop
      if ids[i] = sq.vice_id and pw_games(pid[i], p_week) > 0 then eff := pid[i]; end if;
    end loop;
  end if;
  mm := case when chip = 'tc' then 3 else 2 end;

  for i in 1..7 loop
    continue when i > 5 and usedb[i];
    select * into w from player_week_points x where x.player_id = pid[i] and x.gameweek_id = p_week;
    cnt := i <= 5 or chip = 'bb';
    mlt := case when i <= 5 and pid[i] = eff then mm else 1 end;
    slot := i - 1; player_id := pid[i]; sub_for := nullif(sub[i], 0); is_bench := i > 5; counted := cnt;
    games := coalesce(w.games_played, 0); wins := coalesce(w.wins, 0); kills := coalesce(w.kills, 0);
    deaths := coalesce(w.deaths, 0); assists := coalesce(w.assists, 0); mvps := coalesce(w.mvps, 0);
    mult := mlt; pts := case when cnt then coalesce(w.pts, 0) * mlt else 0 end;
    return next;
  end loop;
end $$;
grant execute on function squad_week_points to authenticated;

create or replace function squad_week_total(p_user uuid, p_week int) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce((select sum(pts) from squad_week_points(p_user, p_week)), 0)
       - coalesce((select hits from squads where user_id = p_user and gameweek_id = p_week), 0)
$$;
grant execute on function squad_week_total to authenticated;

-- Persentase manajer yang memiliki tiap pemain (skuad efektif pada pekan itu)
create or replace function ownership(p_week int) returns table(player_id int, pct int)
language sql stable security definer set search_path = public as $$
  with eff as (
    select distinct on (s.user_id) s.id from squads s where s.gameweek_id <= p_week order by s.user_id, s.gameweek_id desc)
  select sp.player_id, round(100.0 * count(*) / greatest((select count(*) from eff), 1))::int
  from eff join squad_players sp on sp.squad_id = eff.id group by sp.player_id
$$;
grant execute on function ownership to authenticated;

-- Seri poin per pekan: milikmu, rata-rata, tertinggi
create or replace function weekly_series(p_upto int) returns table(week int, mine numeric, avg numeric, top numeric)
language sql stable security definer set search_path = public as $$
  select w.w,
    squad_week_total(auth.uid(), w.w),
    coalesce((select avg(squad_week_total(p.id, w.w)) from profiles p
              where exists (select 1 from squads s where s.user_id = p.id and s.gameweek_id <= w.w)), 0),
    coalesce((select max(squad_week_total(p.id, w.w)) from profiles p
              where exists (select 1 from squads s where s.user_id = p.id and s.gameweek_id <= w.w)), 0)
  from generate_series(1, greatest(p_upto, 0)) w(w) order by w.w
$$;
grant execute on function weekly_series to authenticated;

-- Klasemen liga sampai pekan p_upto
create or replace function leaderboard(p_league int, p_upto int)
returns table(user_id uuid, team_name text, wk numeric, total numeric, rank int, prev_rank int)
language sql stable security definer set search_path = public as $$
  with m as (
    select lm.user_id from league_members lm where lm.league_id = p_league
      and (exists (select 1 from leagues l where l.id = p_league and l.is_public)
           or exists (select 1 from league_members me where me.league_id = p_league and me.user_id = auth.uid()))),
  t as (select m.user_id, g.w, squad_week_total(m.user_id, g.w) as pts
        from m cross join generate_series(1, greatest(p_upto, 0)) g(w)),
  a as (select m.user_id,
          coalesce(sum(t.pts), 0) as total,
          coalesce(sum(t.pts) filter (where t.w = p_upto), 0) as wk,
          coalesce(sum(t.pts) filter (where t.w < p_upto), 0) as prev_total
        from m left join t on t.user_id = m.user_id group by m.user_id)
  select a.user_id, p.team_name, a.wk, a.total,
         (rank() over (order by a.total desc))::int,
         (rank() over (order by a.prev_total desc))::int
  from a join profiles p on p.id = a.user_id
  order by a.total desc, p.team_name
$$;
grant execute on function leaderboard to authenticated;

create or replace function join_league(p_code text) returns int
language plpgsql security definer set search_path = public as $$
declare lid int;
begin
  if auth.uid() is null then raise exception 'Belum masuk'; end if;
  select id into lid from leagues where code = upper(trim(p_code));
  if lid is null then raise exception 'Kode liga tidak ditemukan'; end if;
  insert into league_members (league_id, user_id) values (lid, auth.uid()) on conflict do nothing;
  return lid;
end $$;
grant execute on function join_league to authenticated;

-- Jumlah transfer pada pekan tertentu (dibanding skuad sebelumnya)
create or replace function squad_transfers(p_user uuid, p_week int) returns int
language sql stable security definer set search_path = public as $$
  with cur as (select id, chip from squads where user_id = p_user and gameweek_id = p_week),
       prv as (select id from squads where user_id = p_user and gameweek_id < p_week order by gameweek_id desc limit 1)
  select case when (select id from cur) is null or (select id from prv) is null or (select chip from cur) = 'wc' then 0
    else (select count(*)::int from squad_players a where a.squad_id = (select id from cur)
          and a.player_id not in (select player_id from squad_players where squad_id = (select id from prv))) end
$$;

-- Dipanggil Edge Function (service role) setelah semua hasil pekan masuk.
create or replace function rollover_week(p_week int) returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select id, free_transfers from profiles loop
    update profiles set free_transfers = least(2, greatest(0, r.free_transfers - squad_transfers(r.id, p_week)) + 1)
      where id = r.id;
  end loop;
  update gameweeks set finished = true where id = p_week;
end $$;
revoke all on function rollover_week from public, anon, authenticated;
revoke all on function squad_transfers from public, anon;
