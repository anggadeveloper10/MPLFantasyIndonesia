import type { Fixture, Gameweek, Player, Team, WeekStat } from '../types';
import { WEEKS } from '../logic/squad';

export interface Catalog {
  teams: Record<string, Team>;
  teamKeys: string[];
  players: Player[];
  P: Map<number, Player>;
  gws: Gameweek[];
  fixtures: Fixture[];
  stats: Map<number, WeekStat[]>;
  cur: number;   // pekan aktif (WEEKS+1 jika musim selesai)
  done: number;  // jumlah pekan selesai
  over: boolean;
}

export function buildCatalog(t: Team[], p: Player[], g: Gameweek[], f: Fixture[], s: WeekStat[]): Catalog {
  const players = p.map(x => ({ ...x, price: Number(x.price) }));
  const stats = new Map<number, WeekStat[]>();
  s.forEach(r => {
    const row = { ...r, pts: Number(r.pts) };
    const a = stats.get(row.player_id) || [];
    a.push(row); stats.set(row.player_id, a);
  });
  const firstOpen = g.find(x => !x.finished);
  const cur = firstOpen ? firstOpen.id : WEEKS + 1;
  return {
    teams: Object.fromEntries(t.map(x => [x.code, x])),
    teamKeys: t.map(x => x.code),
    players,
    P: new Map(players.map(x => [x.id, x])),
    gws: g, fixtures: f, stats, cur, done: Math.min(cur - 1, WEEKS), over: cur > WEEKS,
  };
}

export interface PStat {
  total: number; k: number; d: number; a: number; g: number; mvp: number;
  weeks: number[]; form: number; last: number;
}

export function pstat(c: Catalog, id: number): PStat {
  const rows = c.stats.get(id) || [];
  let total = 0, k = 0, d = 0, a = 0, g = 0, mvp = 0;
  const weeks: number[] = [];
  for (let w = 1; w <= c.done; w++) {
    const r = rows.find(x => x.gameweek_id === w);
    const pts = r ? r.pts : 0;
    weeks.push(pts); total += pts;
    if (r) { k += r.kills; d += r.deaths; a += r.assists; g += r.games_played; mvp += r.mvps; }
  }
  const l3 = weeks.slice(-3);
  return { total, k, d, a, g, mvp, weeks, form: l3.length ? l3.reduce((x, y) => x + y, 0) / l3.length : 0, last: weeks.length ? weeks[weeks.length - 1] : 0 };
}

export function oppsOf(c: Catalog, team: string, week: number): string[] {
  return c.fixtures
    .filter(m => m.gameweek_id === week && (m.team_a === team || m.team_b === team))
    .sort((x, y) => x.round - y.round)
    .map(m => (m.team_a === team ? m.team_b : m.team_a));
}
