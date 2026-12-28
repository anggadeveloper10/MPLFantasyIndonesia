import React from 'react';
import { ScrollView, View } from 'react-native';
import { Btn, Card, H, RoleText, Sheet, TeamChip, Txt } from '../../components/ui';
import { useTheme } from '../../theme/useTheme';
import { Catalog, oppsOf, pstat } from '../../data/catalog';
import { f1 } from '../../lib/format';
import { ROLE_NAME, WEEKS } from '../../logic/squad';

export function PlayerDetail({ id, c, onClose }: { id: number | null; c: Catalog; onClose: () => void }) {
  const t = useTheme();
  const p = id !== null ? c.P.get(id) : undefined;
  if (!p) return <Sheet visible={false} onClose={onClose}>{null}</Sheet>;
  const s = pstat(c, p.id);
  const op = oppsOf(c, p.team_code, Math.min(c.cur, WEEKS));
  const mx = Math.max(10, ...s.weeks);
  const kv: [string, string][] = [
    ['Total poin', f1(s.total)], ['Form (3 pekan)', f1(s.form)], ['K / D / A', `${s.k}/${s.d}/${s.a}`], ['MVP · Game', `${s.mvp} · ${s.g}`],
  ];
  return (
    <Sheet visible onClose={onClose}>
      <ScrollView>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <H size={26}>{p.name}</H>
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <TeamChip code={p.team_code} color={c.teams[p.team_code]?.color ?? t.line} />
              <RoleText role={p.role} full />
              <Txt m size={12}>{f1(p.price)} DM</Txt>
            </View>
          </View>
          <Btn small label="Tutup" onPress={onClose} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {kv.map(([l, v]) => (
            <View key={l} style={{ flexBasis: '48%', flexGrow: 1, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 10, padding: 10 }}>
              <Txt m size={11}>{l}</Txt><Txt d size={20}>{v}</Txt>
            </View>
          ))}
        </View>
        <Card style={{ marginTop: 12 }}>
          <H size={16}>Poin per pekan</H>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 120, marginTop: 8 }}>
            {s.weeks.length === 0 ? <Txt m>Belum ada pekan selesai.</Txt> : s.weeks.map((v, i) => (
              <View key={i} style={{ flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center', gap: 4 }}>
                <Txt m size={11}>{f1(v)}</Txt>
                <View style={{ width: '100%', height: `${Math.max(2, (v / mx) * 70)}%`, backgroundColor: t.accent, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
                <Txt m size={11}>P{i + 1}</Txt>
              </View>
            ))}
          </View>
        </Card>
        <Txt m style={{ marginTop: 10 }}>
          {c.over ? 'Musim selesai' : `Pekan ${Math.min(c.cur, WEEKS)}: ${op.length ? op.map(o => 'vs ' + (c.teams[o]?.name ?? o)).join(', ') : 'libur'}`} · {ROLE_NAME[p.role]}
        </Txt>
      </ScrollView>
    </Sheet>
  );
}
