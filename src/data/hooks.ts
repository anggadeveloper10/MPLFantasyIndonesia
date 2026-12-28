import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { buildCatalog, Catalog } from './catalog';
import type { LeaderRow, League, Profile, SquadRow, WeekRow } from '../types';

function must<T>(r: { data: T | null; error: any }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

export function useCatalog() {
  return useQuery<Catalog>({
    queryKey: ['catalog'],
    staleTime: 60_000,
    queryFn: async () => {
      const [t, p, g, f, s] = await Promise.all([
        supabase.from('teams').select('*').order('code'),
        supabase.from('players').select('*').eq('active', true).order('id'),
        supabase.from('gameweeks').select('*').order('id'),
        supabase.from('fixtures').select('*').order('id'),
        supabase.from('player_week_points').select('*'),
      ]);
      return buildCatalog(must(t) as any, must(p) as any, must(g) as any, must(f) as any, must(s) as any);
    },
  });
}

export function useProfile(uid: string) {
  return useQuery<Profile>({
    queryKey: ['profile', uid],
    queryFn: async () => must(await supabase.from('profiles').select('*').eq('id', uid).single()) as Profile,
  });
}

export function useMySquads(uid: string) {
  return useQuery<SquadRow[]>({
    queryKey: ['squads', uid],
    queryFn: async () =>
      must(await supabase.from('squads').select('*, squad_players(slot, player_id)').eq('user_id', uid).order('gameweek_id')) as any,
  });
}

export function useOwnership(week: number) {
  return useQuery<Record<number, number>>({
    queryKey: ['ownership', week],
    queryFn: async () => {
      const rows = must(await supabase.rpc('ownership', { p_week: week })) as { player_id: number; pct: number }[];
      return Object.fromEntries(rows.map(r => [r.player_id, r.pct]));
    },
  });
}

export function useSeries(upto: number) {
  return useQuery({
    queryKey: ['series', upto],
    enabled: upto > 0,
    queryFn: async () => {
      const rows = must(await supabase.rpc('weekly_series', { p_upto: upto })) as any[];
      return rows.map(r => ({ week: r.week as number, mine: Number(r.mine), avg: Number(r.avg), top: Number(r.top) }));
    },
  });
}

export function useWeekRows(uid: string | undefined, week: number) {
  return useQuery<WeekRow[]>({
    queryKey: ['weekrows', uid, week],
    enabled: !!uid && week > 0,
    queryFn: async () => {
      const rows = must(await supabase.rpc('squad_week_points', { p_user: uid, p_week: week })) as any[];
      return rows.map(r => ({ ...r, pts: Number(r.pts) }));
    },
  });
}

export function useMyLeagues(uid: string) {
  return useQuery<League[]>({
    queryKey: ['leagues', uid],
    queryFn: async () => {
      const m = must(await supabase.from('league_members').select('league_id').eq('user_id', uid)) as { league_id: number }[];
      if (!m.length) return [];
      return must(await supabase.from('leagues').select('*').in('id', m.map(x => x.league_id)).order('id')) as League[];
    },
  });
}

export function useLeaderboard(leagueId: number | undefined, upto: number) {
  return useQuery<LeaderRow[]>({
    queryKey: ['leaderboard', leagueId, upto],
    enabled: leagueId !== undefined,
    queryFn: async () => {
      const rows = must(await supabase.rpc('leaderboard', { p_league: leagueId, p_upto: upto })) as any[];
      return rows.map(r => ({ ...r, wk: Number(r.wk), total: Number(r.total) }));
    },
  });
}
