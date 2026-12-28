import React, { useMemo, useState } from 'react';
import { FlatList, TextInput, View } from 'react-native';
import { Btn, H, RoleText, Seg, Sheet, TeamChip, Txt } from '../../components/ui';
import { useTheme } from '../../theme/useTheme';
import { radius } from '../../theme/tokens';
import { Catalog, oppsOf, pstat } from '../../data/catalog';
import { BUDGET, ROLES, ROLE_NAME, WEEKS, candidateState, cost } from '../../logic/squad';
import { f1, round1 } from '../../lib/format';

type Sort = 'total' | 'form' | 'price';

export function PlayerPicker({ slotIdx, slots, c, onPick, onClose }: {
  slotIdx: number | null; slots: (number | null)[]; c: Catalog; onPick: (id: number) => void; onClose: () => void;
}) {
  const t = useTheme();
  const [q, setQ] = useState('');
  const [team, setTeam] = useState('');
  const [sort, setSort] = useState<Sort>('total');
  const week = Math.min(c.cur, WEEKS);
  const role = slotIdx !== null && slotIdx < 5 ? ROLES[slotIdx] : null;

  const list = useMemo(() => {
    if (slotIdx === null) return [];
    const rows = c.players
      .filter(p => (!role || p.role === role) && (!team || p.team_code === team) && (!q || p.name.toLowerCase().includes(q.toLowerCase())))
      .map(p => ({ p, s: pstat(c, p.id) }));
    rows.sort((a, b) => sort === 'price' ? b.p.price - a.p.price : sort === 'form' ? b.s.form - a.s.form : b.s.total - a.s.total);
    return rows;
  }, [c, slotIdx, role, team, q, sort]);

  if (slotIdx === null) return null;
  const curId = slots[slotIdx];
  const curP = curId !== null ? c.P.get(curId) : undefined;
  const room = round1(BUDGET - cost(slots, c.P) + (curP?.price ?? 0));

  return (
    <Sheet visible onClose={onClose}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
        <View style={{ flex: 1 }}>
          <H size={24}>Ganti {role ? ROLE_NAME[role] : `Cadangan ${slotIdx - 4}`}</H>
          <Txt m size={13}>Dalam batas {f1(room)} DM{curP ? ` jika ${curP.name} dilepas` : ''}</Txt>
        </View>
        <Btn small label="Tutup" onPress={onClose} />
      </View>
      <TextInput value={q} onChangeText={setQ} placeholder="Cari nama" placeholderTextColor={t.muted} accessibilityLabel="Cari pemain"
        style={{ borderWidth: 1, borderColor: t.line, borderRadius: 8, backgroundColor: t.surface, color: t.ink, paddingHorizontal: 10, paddingVertical: 7, marginBottom: 8 }} />
      <View style={{ gap: 8, marginBottom: 8 }}>
        <Seg items={[['', 'Semua tim'], ...c.teamKeys.map(k => [k, k] as [string, string])]} value={team} onChange={setTeam} />
        <Seg<Sort> items={[['total', 'Total poin'], ['form', 'Form'], ['price', 'Harga']]} value={sort} onChange={setSort} />
      </View>
      <FlatList
        data={list} keyExtractor={r => String(r.p.id)} contentContainerStyle={{ gap: 6 }}
        ListEmptyComponent={<Txt m>Tidak ada pemain yang cocok.</Txt>}
        renderItem={({ item: { p, s } }) => {
          const cs = candidateState(slots, slotIdx, p, c.P);
          const op = oppsOf(c, p.team_code, week);
          return (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: radius.btn + 2, padding: 10 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt d size={18}>{p.name}</Txt>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                  <TeamChip code={p.team_code} color={c.teams[p.team_code]?.color ?? t.line} />
                  <RoleText role={p.role} />
                  <Txt m size={12}>{f1(p.price)} DM</Txt>
                  <Txt m size={12}>Total {f1(s.total)}</Txt>
                  <Txt m size={12}>Form {f1(s.form)}</Txt>
                  <Txt m size={12}>{op.length ? op.map(o => 'vs ' + o).join(', ') : 'libur'}</Txt>
                </View>
              </View>
              {cs.ok ? <Btn small primary label="Pilih" onPress={() => onPick(p.id)} /> : <Txt m size={12}>{cs.why}</Txt>}
            </View>
          );
        }}
      />
    </Sheet>
  );
}
