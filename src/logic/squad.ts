import type { Chip, Draft, Lane, Player, SquadRow } from '../types';
import { round1 } from '../lib/format';

export const BUDGET = 55.0;
export const MAXTEAM = 2;
export const HIT = 4;
export const WEEKS = 8;
export const ROLES: Lane[] = ['EXP', 'JG', 'MID', 'GOLD', 'ROAM'];
export const ROLE_NAME: Record<Lane, string> = {
  EXP: 'EXP Lane', JG: 'Jungler', MID: 'Mid Lane', GOLD: 'Gold Lane', ROAM: 'Roamer',
};
export const CHIPS: Record<Chip, { n: string; d: string }> = {
  wc: { n: 'Wildcard', d: 'Transfer tanpa potongan poin pekan ini' },
  tc: { n: 'Triple Kapten', d: 'Poin kapten x3, bukan x2' },
  bb: { n: 'Bench Boost', d: 'Dua cadangan ikut mencetak poin' },
};

type PMap = Map<number, Player>;
export const EMPTY_DRAFT: Draft = { slots: Array(7).fill(null), cap: null, vice: null, chip: null };

export const filled = (slots: (number | null)[]): number[] => slots.filter((x): x is number => x !== null);
export const isComplete = (d: Draft) => d.slots.every(x => x !== null) && d.cap !== null && d.vice !== null;

export const cost = (slots: (number | null)[], P: PMap) =>
  round1(filled(slots).reduce((s, id) => s + (P.get(id)?.price ?? 0), 0));

export function teamCounts(slots: (number | null)[], P: PMap) {
  const c: Record<string, number> = {};
  filled(slots).forEach(id => { const t = P.get(id)!.team_code; c[t] = (c[t] || 0) + 1; });
  return c;
}

export function candidateState(slots: (number | null)[], idx: number, p: Player, P: PMap): { ok: boolean; why?: string } {
  if (slots[idx] === p.id) return { ok: false, why: 'Terpasang' };
  if (slots.includes(p.id)) return { ok: false, why: 'Sudah di skuad' };
  const ns = slots.slice(); ns[idx] = p.id;
  if (cost(ns, P) > BUDGET + 1e-9) return { ok: false, why: 'Anggaran kurang' };
  if ((teamCounts(ns, P)[p.team_code] || 0) > MAXTEAM) return { ok: false, why: `Maks. ${MAXTEAM} per tim` };
  return { ok: true };
}

/** Tukar dua slot: dua cadangan bebas, atau starter dengan cadangan selane */
export function canSwap(slots: (number | null)[], P: PMap, a: number, b: number) {
  if (a === b) return false;
  if (a >= 5 && b >= 5) return true;
  const [x, y] = a < b ? [a, b] : [b, a];
  if (x < 5 && y >= 5) {
    const pid = slots[y];
    return pid !== null && P.get(pid)?.role === ROLES[x];
  }
  return false;
}

/** Pastikan kapten dan wakil adalah dua starter yang berbeda */
export function fixCap(d: Draft): Draft {
  const xi = d.slots.slice(0, 5).filter((x): x is number => x !== null);
  let { cap, vice } = d;
  if (cap === null || !xi.includes(cap)) cap = xi.find(x => x !== vice) ?? xi[0] ?? null;
  if (vice === null || !xi.includes(vice) || vice === cap) vice = xi.find(x => x !== cap) ?? null;
  return { ...d, cap, vice };
}

export function draftFromSquad(s: SquadRow | null): Draft {
  if (!s) return EMPTY_DRAFT;
  const slots: (number | null)[] = Array(7).fill(null);
  s.squad_players.forEach(sp => { slots[sp.slot] = sp.player_id; });
  return { slots, cap: s.captain_id, vice: s.vice_id, chip: s.chip };
}

export const sameDraft = (a: Draft, b: Draft) =>
  JSON.stringify([a.slots, a.cap, a.vice, a.chip]) === JSON.stringify([b.slots, b.cap, b.vice, b.chip]);

export const SAMPLE_NAMES = ['Nino', 'Affan', 'Drichel', 'Zeonn', 'Lyoni', 'Febb', 'Vell'];
