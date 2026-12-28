import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { Card, ErrorBox, H, Loading, Pill, RoleText, Seg, TeamChip, Txt } from '../../components/ui';
import { PlayerDetail } from '../squad/PlayerDetail';
import { useTheme } from '../../theme/useTheme';
import { useCatalog, useMySquads, useOwnership } from '../../data/hooks';
import { pstat } from '../../data/catalog';
import { useAuth } from '../auth/AuthProvider';
import { ROLES, ROLE_NAME, WEEKS } from '../../logic/squad';
import { f1 } from '../../lib/format';
import type { Lane } from '../../types';

type Sort = 'total' | 'form' | 'price' | 'own' | 'name';

export default function PlayersScreen() {
  const t = useTheme(); const { session } = useAuth(); const uid = session!.user.id;
  const cat = useCatalog(); const squads = useMySquads(uid);
  const c = cat.data;
  const wk = c ? Math.min(c.cur, WEEKS) : 1;
  const own = useOwnership(wk);
  const [role, setRole] = useState<'' | Lane>('');
  const [team, setTeam] = useState('');
  const [sort, setSort] = useState<Sort>('total');
  const [q, setQ] = useState('');
  const [detail, setDetail] = useState<number | null>(null);

  const mineIds = useMemo(() => {
    const s = squads.data?.filter(x => x.gameweek_id <= wk).pop();
    return new Set(s?.squad_players.map(x => x.player_id) ?? []);
  }, [squads.data, wk]);

  const rows = useMemo(() => {
    if (!c) return [];
    const r = c.players
      .filter(p => (!role || p.role === role) && (!team || p.team_code === team) && (!q || p.name.toLowerCase().includes(q.toLowerCase())))
      .map(p => ({ p, s: pstat(c, p.id), o: own.data?.[p.id] ?? 0 }));
    const key = { total: (x: typeof r[0]) => x.s.total, form: (x: typeof r[0]) => x.s.form, price: (x: typeof r[0]) => x.p.price, own: (x: typeof r[0]) => x.o };
    r.sort((a, b) => sort === 'name' ? a.p.name.localeCompare(b.p.name) : key[sort](b) - key[sort](a));
    return r;
  }, [c, role, team, q, sort, own.data]);

  if (cat.isLoading) return <Loading />;
  if (cat.error || !c) return <ErrorBox error={cat.error} onRetry={() => cat.refetch()} />;

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={rows} keyExtractor={r => String(r.p.id)}
        contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: 40 }}
        ListHeaderComponent={
          <View style={{ gap: 10, marginBottom: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <H size={24}>Pemain</H><Txt m>{c.players.length} pemain · {c.teamKeys.length} tim</Txt>
            </View>
            <Seg items={[['', 'Semua'], ...ROLES.map(r => [r, ROLE_NAME[r]] as [string, string])] as [any, string][]} value={role} onChange={setRole} />
            <Seg items={[['', 'Semua tim'], ...c.teamKeys.map(k => [k, k] as [string, string])]} value={team} onChange={setTeam} />
            <Seg<Sort> items={[['total', 'Total poin'], ['form', 'Form (3 pekan)'], ['price', 'Harga'], ['own', 'Dimiliki %'], ['name', 'Nama']]} value={sort} onChange={setSort} />
            <TextInput value={q} onChangeText={setQ} placeholder="Cari nama" placeholderTextColor={t.muted} accessibilityLabel="Cari pemain"
              style={{ borderWidth: 1, borderColor: t.line, borderRadius: 8, backgroundColor: t.surface, color: t.ink, paddingHorizontal: 10, paddingVertical: 8 }} />
          </View>
        }
        ListEmptyComponent={<Txt m>Tidak ada pemain yang cocok.</Txt>}
        renderItem={({ item: { p, s, o } }) => (
          <Pressable onPress={() => setDetail(p.id)} accessibilityRole="button">
            <Card style={{ padding: 12, gap: 6, borderColor: mineIds.has(p.id) ? t.accent : t.line }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  <Txt d size={20}>{p.name}</Txt>
                  {mineIds.has(p.id) ? <Pill>di skuad</Pill> : null}
                </View>
                <Txt d size={20}>{f1(p.price)} <Txt m size={12}>DM</Txt></Txt>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <TeamChip code={p.team_code} color={c.teams[p.team_code]?.color ?? t.line} />
                <RoleText role={p.role} full />
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Txt m size={12}>Total <Txt b size={12}>{f1(s.total)}</Txt></Txt>
                <Txt m size={12}>Form <Txt b size={12}>{f1(s.form)}</Txt></Txt>
                <Txt m size={12}>Pkn {c.done || '-'} <Txt b size={12}>{f1(s.last)}</Txt></Txt>
                <Txt m size={12}>Dimiliki <Txt b size={12}>{o}%</Txt></Txt>
              </View>
              <View style={{ height: 4, borderRadius: 2, backgroundColor: t.surface2 }}>
                <View style={{ height: 4, borderRadius: 2, width: `${Math.min(100, o)}%`, backgroundColor: t.accent }} />
              </View>
            </Card>
          </Pressable>
        )}
      />
      <PlayerDetail id={detail} c={c} onClose={() => setDetail(null)} />
    </View>
  );
}
