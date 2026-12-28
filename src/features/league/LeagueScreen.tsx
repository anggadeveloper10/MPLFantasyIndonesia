import React, { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Breakdown } from '../points/Breakdown';
import { Btn, Card, ErrorBox, H, Loading, Seg, Sheet, Txt } from '../../components/ui';
import { useTheme } from '../../theme/useTheme';
import { useAuth } from '../auth/AuthProvider';
import { useCatalog, useLeaderboard, useMyLeagues, useWeekRows } from '../../data/hooks';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../store/draft';
import { f1 } from '../../lib/format';
import type { LeaderRow } from '../../types';

function ManagerSheet({ row, week, onClose }: { row: LeaderRow | null; week: number; onClose: () => void }) {
  const cat = useCatalog(); const rows = useWeekRows(row?.user_id, week);
  if (!row || !cat.data) return null;
  return (
    <Sheet visible onClose={onClose}>
      <ScrollView>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
          <View style={{ flex: 1 }}>
            <H size={24}>{row.team_name}</H>
            <Txt m size={13}>Total {f1(row.total)} poin · pekan {week}: {f1(row.wk)}</Txt>
          </View>
          <Btn small label="Tutup" onPress={onClose} />
        </View>
        {rows.isLoading ? <Loading /> : <Breakdown rows={rows.data ?? []} c={cat.data} week={week} hits={0} chip={null} />}
      </ScrollView>
    </Sheet>
  );
}

export default function LeagueScreen() {
  const t = useTheme(); const { session } = useAuth(); const uid = session!.user.id;
  const cat = useCatalog(); const leagues = useMyLeagues(uid);
  const qc = useQueryClient(); const toast = useToast(s => s.show);
  const [tab, setTab] = useState<'umum' | 'teman'>('umum');
  const [pick, setPick] = useState<number | null>(null);
  const [code, setCode] = useState('');
  const [mgr, setMgr] = useState<LeaderRow | null>(null);
  const done = cat.data?.done ?? 0;
  const pub = leagues.data?.find(l => l.is_public);
  const priv = (leagues.data ?? []).filter(l => !l.is_public);
  const active = tab === 'umum' ? pub : priv.find(l => l.id === pick) ?? priv[0];
  const board = useLeaderboard(active?.id, done);

  if (cat.isLoading || leagues.isLoading) return <Loading />;
  if (cat.error) return <ErrorBox error={cat.error} onRetry={() => cat.refetch()} />;

  const join = async () => {
    const { data, error } = await supabase.rpc('join_league', { p_code: code });
    if (error) { toast(error.message); return; }
    setCode(''); setPick(data as number); await qc.invalidateQueries({ queryKey: ['leagues'] }); toast('Berhasil bergabung');
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40, maxWidth: 1080, alignSelf: 'center', width: '100%' }}>
      <View style={{ gap: 10 }}>
        <H size={24}>Liga</H>
        <Seg items={[['umum', 'Liga Umum'], ['teman', 'Liga Teman']]} value={tab} onChange={setTab} />
      </View>

      {tab === 'teman' ? (
        <Card style={{ gap: 10 }}>
          {priv.length > 1 ? <Seg items={priv.map(l => [String(l.id), l.name] as [string, string])} value={String(active?.id ?? '')} onChange={v => setPick(+v)} /> : null}
          {active ? (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <View style={{ flex: 1, minWidth: 180 }}>
                <Txt b>Kode undangan</Txt><Txt m size={13}>Bagikan kode ini agar teman bisa gabung ke {active.name}.</Txt>
              </View>
              <View style={{ backgroundColor: t.surface2, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 }}><Txt b size={14} selectable>{active.code}</Txt></View>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput value={code} onChangeText={setCode} autoCapitalize="characters" placeholder="Masukkan kode liga teman" placeholderTextColor={t.muted}
              accessibilityLabel="Kode liga" style={{ flex: 1, borderWidth: 1, borderColor: t.line, borderRadius: 8, backgroundColor: t.surface, color: t.ink, paddingHorizontal: 10, paddingVertical: 8 }} />
            <Btn label="Gabung" disabled={!code.trim()} onPress={join} />
          </View>
        </Card>
      ) : null}

      {!active ? <Txt m>Liga tidak ditemukan.</Txt> : board.isLoading ? <Loading /> : board.error ? <ErrorBox error={board.error} onRetry={() => board.refetch()} /> : (
        <View style={{ backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 12, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', padding: 10, backgroundColor: t.surface2 }}>
            <Txt m b size={12} style={{ width: 34, textAlign: 'right' }}>#</Txt>
            <Txt m b size={12} style={{ width: 44, textAlign: 'center' }}> </Txt>
            <Txt m b size={12} style={{ flex: 1 }}>Manajer</Txt>
            <Txt m b size={12} style={{ width: 64, textAlign: 'right' }}>Pekan {done || '-'}</Txt>
            <Txt m b size={12} style={{ width: 64, textAlign: 'right' }}>Total</Txt>
          </View>
          {(board.data ?? []).map(r => {
            const dlt = r.prev_rank - r.rank; const me = r.user_id === uid;
            return (
              <Pressable key={r.user_id} onPress={() => done > 0 && setMgr(r)} accessibilityRole="button"
                style={{ flexDirection: 'row', alignItems: 'center', padding: 10, borderTopWidth: 1, borderTopColor: t.line, backgroundColor: me ? (t.dark ? '#3a1a22' : '#fbe7ea') : 'transparent' }}>
                <Txt size={13} style={{ width: 34, textAlign: 'right' }}>{r.rank}</Txt>
                <Txt size={12} style={{ width: 44, textAlign: 'center' }} color={dlt > 0 ? t.good : dlt < 0 ? t.bad : t.muted}>{dlt > 0 ? `▲${dlt}` : dlt < 0 ? `▼${-dlt}` : '–'}</Txt>
                <Txt b={me} style={{ flex: 1 }} numberOfLines={1}>{r.team_name}</Txt>
                <Txt size={13} style={{ width: 64, textAlign: 'right' }}>{f1(r.wk)}</Txt>
                <Txt b size={13} style={{ width: 64, textAlign: 'right' }}>{f1(r.total)}</Txt>
              </Pressable>
            );
          })}
        </View>
      )}
      <Txt m size={12}>Ketuk manajer untuk melihat skuadnya di pekan terakhir.</Txt>
      <ManagerSheet row={mgr} week={Math.max(1, done)} onClose={() => setMgr(null)} />
    </ScrollView>
  );
}
