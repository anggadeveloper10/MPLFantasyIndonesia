// Edge Function: menutup pekan setelah semua hasil pertandingan masuk ke player_game_stats.
// Panggil dari scheduler/admin: POST { "gameweek": 5 } dengan header  x-admin-secret: <ADMIN_SECRET>
// Deploy: supabase functions deploy score-gameweek --no-verify-jwt
//         supabase secrets set ADMIN_SECRET=...
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async req => {
  if (req.headers.get('x-admin-secret') !== Deno.env.get('ADMIN_SECRET')) return new Response('forbidden', { status: 403 });
  const { gameweek } = await req.json();
  if (!Number.isInteger(gameweek)) return new Response('gameweek harus bilangan bulat', { status: 400 });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  // TODO: impor hasil resmi (fixtures, games, player_game_stats) dari sumber data Anda sebelum baris berikut.
  const { error } = await db.rpc('rollover_week', { p_week: gameweek });
  if (error) return new Response(error.message, { status: 500 });
  return new Response(JSON.stringify({ ok: true, gameweek }), { headers: { 'content-type': 'application/json' } });
});
