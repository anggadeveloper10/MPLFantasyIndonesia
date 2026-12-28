import type { Lane } from './theme/tokens';
export type { Lane };
export type Chip = 'wc' | 'tc' | 'bb';

export interface Team { code: string; name: string; color: string }
export interface Player { id: number; name: string; team_code: string; role: Lane; price: number; rating: number | null }
export interface Gameweek { id: number; deadline: string; finished: boolean }
export interface Fixture { id: number; gameweek_id: number; round: number; team_a: string; team_b: string; score_a: number | null; score_b: number | null }
export interface WeekStat {
  gameweek_id: number; player_id: number; games_played: number; wins: number;
  kills: number; deaths: number; assists: number; mvps: number; pts: number;
}
export interface Profile { id: string; team_name: string; free_transfers: number; invite_code: string }
export interface SquadRow {
  id: number; gameweek_id: number; captain_id: number; vice_id: number; chip: Chip | null; hits: number;
  squad_players: { slot: number; player_id: number }[];
}
export interface Draft { slots: (number | null)[]; cap: number | null; vice: number | null; chip: Chip | null }
export interface WeekRow {
  slot: number; player_id: number; sub_for: number | null; is_bench: boolean; counted: boolean;
  games: number; wins: number; kills: number; deaths: number; assists: number; mvps: number; mult: number; pts: number;
}
export interface LeaderRow { user_id: string; team_name: string; wk: number; total: number; rank: number; prev_rank: number }
export interface League { id: number; name: string; code: string; is_public: boolean; owner_id: string | null }
