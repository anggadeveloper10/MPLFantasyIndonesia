import React, { useEffect, useState } from 'react';
import { ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Banner, Btn, Card, ErrorBox, H, Loading, Pill, Stat, TeamDot, Txt } from '../../components/ui';
import { SlotCard } from './SlotCard';
import { PlayerPicker } from './PlayerPicker';
import { PlayerDetail } from './PlayerDetail';
import { useTheme } from '../../theme/useTheme';
import { radius } from '../../theme/tokens';
import { useAuth } from '../auth/AuthProvider';
import { useCatalog, useLeaderboard, useMyLeagues, useMySquads, useProfile, useSeries } from '../../data/hooks';
import { pstat } from '../../data/catalog';
import { useDraft, useToast } from '../../store/draft';
import { supabase } from '../../lib/supabase';
import { f1 } from '../../lib/format';
import {
  BUDGET, CHIPS, EMPTY_DRAFT, HIT, ROLE_NAME, ROLES, SAMPLE_NAMES, WEEKS,
  canSwap, cost, draftFromSquad, filled, isComplete, sameDraft,
} from '../../logic/squad';
import type { Chip } from '../../types';

export default function SquadScreen() {
  const t = useTheme(); const { width } = useWindowDimensions();
  const { session } = useAuth(); const uid = session!.user.id;
  const cat = useCatalog(); const prof = useProfile(uid); const squads = useMySquads(uid);
  const leagues = useMyLeagues(uid);
  const pub = leagues.data?.find(l => l.is_public);
  const c = cat.data;
  const done = c?.done ?? 0;
  const board = useLeaderboard(pub?.id, done);
  const series = useSeries(done);
  const qc = useQueryClient(); const toast = useToast(s => s.show);
  const d = useDraft();
  const [picker, setPicker] = useState<number | null>(null);
  const [detail, setDetail] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState<string | null>(null);

  const wk = c ? Math.min(c.cur, WEEKS) : 1;
  const saved = squads.data?.find(s => s.gameweek_id === wk) ?? null;
  const earlier = squads.data ? [...squads.data].filter(s => s.gameweek_id < wk).pop() ?? null : null;
  const source = draftFromSquad(saved ?? earlier);
  const key = `${wk}:${saved?.id ?? '-'}:${earlier?.id ?? '-'}`;
  useEffect(() => {
    if (c && squads.data && d.key !== key) d.load(key, source);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, c, squads.data]);

  if (cat.isLoading || squads.isLoading || prof.isLoading) return <Loading />;
  if (cat.error || !c) return <ErrorBox error={cat.error} onRetry={() => cat.refetch()} />;
  if (squads.error) return <ErrorBox error={squads.error} onRetry={() => squads.refetch()} />;

  const gw = c.gws.find(g => g.id === wk);
  const locked = c.over || (gw ? new Date(gw.deadline).getTime() < Date.now() : false);
  const draft = { slots: d.slots, cap: d.cap, vice: d.vice, chip: d.chip };
  const spent = cost(draft.slots, c.P);
  const left = Math.round((BUDGET - spent) * 10) / 10;
  const baseIds = earlier ? earlier.squad_players.map(x => x.player_id) : null;
  const n = baseIds ? filled(draft.slots).filter(id => !baseIds.includes(id)).length : 0;
  const free = prof.data?.free_transfers ?? 1;
  const pen = draft.chip === 'wc' ? 0 : Math.max(0, n - free) * HIT;
  const dirty = !sameDraft(draft, source);
  const complete = isComplete(draft);
  const usedChips = new Set<Chip>((squads.data ?? []).filter(s => s.gameweek_id < wk && s.chip).map(s => s.chip as Chip));
  const total = (series.data ?? []).reduce((s, r) => s + r.mine, 0);
  const me = board.data?.find(r => r.user_id === uid);
  const mv = me ? me.prev_rank - me.rank : 0;

  const cols = width >= 720 ? 5 : 3;
  const inner = Math.min(width, 1080) - 32 - 32;
  const cw = (inner - 10 * (cols - 1)) / cols;
  const benchW = Math.min(cw * 1.4, (inner - 10) / 2);

  const sel = d.sel;
  const selId = sel !== null ? d.slots[sel] : null;
  const selP = selId !== null ? c.P.get(selId) : undefined;
  const mine = new Set(draft.slots.slice(0, 5).filter((x): x is number => x !== null).map(id => c.P.get(id)!.team_code));
  const fx = c.fixtures.filter(m => m.gameweek_id === wk).sort((a, b) => a.round - b.round || a.id - b.id);

  const onSlot = (i: number) => {
    if (d.swap !== null && d.swap !== i && canSwap(d.slots, c.P, d.swap, i)) {
      const from = d.swap;
      d.patch(x => { const s = x.slots.slice(); [s[from], s[i]] = [s[i], s[from]]; return { ...x, slots: s }; });
      d.setSwap(null); d.setSel(i); return;
    }
    d.setSwap(null); d.setSel(d.sel === i ? null : i);
  };

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.rpc('save_squad', {
      p_gameweek: wk, p_slots: draft.slots, p_captain: draft.cap, p_vice: draft.vice, p_chip: draft.chip,
    });
    setSaving(false);
    if (error) { toast(error.message); return; }
    await qc.invalidateQueries();
    toast('Tim tersimpan' + (pen ? ` (−${pen} poin transfer)` : ''));
  };

  const fillSample = () => {
    const ids = SAMPLE_NAMES.map(nm => c.players.find(p => p.name === nm)?.id ?? null);
    if (ids.some(x => x === null)) { toast('Contoh skuad tidak tersedia'); return; }
    d.patch(x => ({ ...x, slots: ids, cap: ids[1], vice: ids[0] }));
  };

  const saveName = async () => {
    if (name === null) return;
    const v = name.trim() || 'Tim Tanpa Nama';
    const { error } = await supabase.from('profiles').update({ team_name: v }).eq('id', uid);
    if (error) toast(error.message); else { setName(null); qc.invalidateQueries({ queryKey: ['profile', uid] }); qc.invalidateQueries({ queryKey: ['leaderboard'] }); }
  };

  const grid: any = { flexDirection: 'row', flexWrap: 'wrap', gap: 10 };
  const sl = (i: number, w: number) => (
    <SlotCard key={i} i={i} playerId={d.slots[i]} c={c} week={wk} width={w}
      selected={sel === i} target={d.swap !== null && canSwap(d.slots, c.P, d.swap, i)}
      cap={i < 5 && d.slots[i] !== null && d.slots[i] === d.cap} vice={i < 5 && d.slots[i] !== null && d.slots[i] === d.vice}
      tc={draft.chip === 'tc'} onPress={() => (locked ? setDetail(d.slots[i]) : onSlot(i))} />
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40, maxWidth: 1080, alignSelf: 'center', width: '100%' }}>
      {c.over ? <Banner>Musim selesai. Peringkat akhirmu #{me?.rank ?? '-'} dari {board.data?.length ?? '-'} manajer.</Banner> : null}
      {!c.over && locked ? <Banner>Tenggat pekan {wk} sudah lewat. Tim terkunci sampai pekan berikutnya dibuka.</Banner> : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Stat label="Sisa anggaran" value={`${f1(left)} DM`} sub={`Nilai skuad ${f1(spent)} dari ${f1(BUDGET)}`} />
        <Stat label="Transfer" value={String(n)} sub={<Txt m size={12}>{free} gratis{pen ? <Txt size={12} color={t.bad}> · −{pen} poin</Txt> : ''}</Txt>} />
        <Stat label="Total poin" value={f1(total)} sub={done ? `Pekan 1–${done}` : 'Belum ada pekan selesai'} />
        <Stat label="Peringkat" value={me ? `#${me.rank}` : '–'} sub={<Txt m size={12}>dari {board.data?.length ?? '-'} {mv > 0 ? <Txt size={12} color={t.good}>▲ {mv}</Txt> : mv < 0 ? <Txt size={12} color={t.bad}>▼ {-mv}</Txt> : ''}</Txt>} />
      </View>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
          <H>Starting 5 · Pekan {wk}</H><Txt m size={12}>Satu pemain per lane</Txt>
        </View>
        <View style={grid}>{[0, 1, 2, 3, 4].map(i => sl(i, cw))}</View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 18, marginBottom: 8 }}>
          <H size={16} style={{ color: t.muted, textTransform: 'uppercase', letterSpacing: 1 }}>Cadangan</H>
          <Txt m size={12}>Masuk otomatis jika starter libur</Txt>
        </View>
        <View style={grid}>{[5, 6].map(i => sl(i, benchW))}</View>

        {sel === null ? (
          <Txt m style={{ marginTop: 14 }}>{locked ? 'Ketuk pemain untuk melihat statistiknya.' : 'Ketuk pemain untuk menjadikan kapten, mengganti, atau menukar dengan cadangan.'}</Txt>
        ) : (
          <View style={{ marginTop: 14, gap: 10, borderTopWidth: 1, borderTopColor: t.line, paddingTop: 12 }}>
            {selP ? (
              <View style={{ gap: 2 }}>
                <H size={20}>{selP.name} <Txt d size={12} color={t.role[selP.role]}>{ROLE_NAME[selP.role].toUpperCase()}</Txt></H>
                <Txt m size={12}>{c.teams[selP.team_code]?.name} · {f1(selP.price)} DM · {f1(pstat(c, selP.id).total)} poin</Txt>
              </View>
            ) : <H size={20}>{sel < 5 ? ROLE_NAME[ROLES[sel]] : `Cadangan ${sel - 4}`} kosong</H>}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {!locked && selP && sel < 5 ? <>
                <Btn label="Jadikan kapten" disabled={selId === d.cap} onPress={() => d.patch(x => ({ ...x, vice: x.vice === selId ? x.cap : x.vice, cap: selId }))} />
                <Btn label="Jadikan wakil" disabled={selId === d.vice} onPress={() => d.patch(x => ({ ...x, cap: x.cap === selId ? x.vice : x.cap, vice: selId }))} />
              </> : null}
              {!locked && selP ? <Btn label={d.swap === sel ? 'Batal tukar' : 'Tukar posisi'} onPress={() => d.setSwap(d.swap === sel ? null : sel)} /> : null}
              {!locked ? <Btn label={selP ? 'Ganti pemain' : 'Pilih pemain'} onPress={() => setPicker(sel)} /> : null}
              {selP ? <Btn label="Statistik" onPress={() => setDetail(selP.id)} /> : null}
            </View>
            {d.swap === sel ? <Txt m>Pilih pemain dengan garis hijau putus-putus untuk menukar.</Txt> : null}
          </View>
        )}
      </Card>

      <Card style={{ gap: 12 }}>
        <H>Tim kamu</H>
        <TextInput value={name ?? prof.data?.team_name ?? ''} onChangeText={setName} onBlur={saveName} onSubmitEditing={saveName}
          maxLength={24} accessibilityLabel="Nama tim" placeholderTextColor={t.muted}
          style={{ borderWidth: 1, borderColor: t.line, borderRadius: 8, backgroundColor: t.surface, color: t.ink, paddingHorizontal: 10, paddingVertical: 8 }} />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Btn primary label={saving ? 'Menyimpan…' : 'Simpan tim'} disabled={saving || locked || !dirty || !complete} onPress={save} />
          <Btn label="Batalkan" disabled={!dirty} onPress={() => d.load(d.key, source)} />
          {draft.slots.every(x => x === null) && !locked ? <Btn label="Isi contoh skuad" onPress={fillSample} /> : null}
        </View>
        {dirty && !complete ? <Txt m size={12}>Lengkapi 7 pemain dan kapten/wakil untuk menyimpan.</Txt> : null}
      </Card>

      <Card style={{ gap: 8 }}>
        <H>Chip</H>
        {(Object.keys(CHIPS) as Chip[]).map(k => {
          const u = usedChips.has(k); const on = draft.chip === k; const off = u || locked;
          return (
            <Btn key={k} disabled={off} onPress={() => d.patch(x => ({ ...x, chip: x.chip === k ? null : k }))}
              label={`${CHIPS[k].n} · ${u ? 'Habis' : on ? 'Aktif' : '1×'}`}
              style={{ alignItems: 'flex-start', borderColor: on ? t.accent : t.line, borderWidth: on ? 2 : 1 }} />
          );
        })}
        {draft.chip ? <Txt m size={12}>{CHIPS[draft.chip].d}</Txt> : null}
      </Card>

      <Card style={{ gap: 6 }}>
        <H>Jadwal Pekan {wk}</H>
        {fx.map(m => (
          <View key={m.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: t.surface2, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 8, borderLeftWidth: mine.has(m.team_a) || mine.has(m.team_b) ? 3 : 0, borderLeftColor: t.accent }}>
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><TeamDot color={c.teams[m.team_a]?.color ?? t.line} /><Txt size={13}>{m.team_a}</Txt></View>
            <Txt m size={12}>vs</Txt>
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Txt size={13}>{m.team_b}</Txt><TeamDot color={c.teams[m.team_b]?.color ?? t.line} /></View>
          </View>
        ))}
        <Txt m size={12}>Garis merah: ada pemainmu di laga itu. Tiap tim main dua seri (Bo3) per pekan, satu tim bisa libur di salah satu ronde.</Txt>
      </Card>

      <Txt m size={12}>Roster mengikuti daftar publik 9 tim MPL ID Season 18. Harga dan statistik pertandingan di database contoh adalah data simulasi.</Txt>

      <PlayerPicker slotIdx={picker} slots={d.slots} c={c} onClose={() => setPicker(null)}
        onPick={id => { const s = picker!; d.patch(x => { const a = x.slots.slice(); a[s] = id; return { ...x, slots: a }; }); d.setSel(s); d.setSwap(null); setPicker(null); toast(`${c.P.get(id)!.name} masuk skuad`); }} />
      <PlayerDetail id={detail} c={c} onClose={() => setDetail(null)} />
    </ScrollView>
  );
}
