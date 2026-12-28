import React from 'react';
import { Pressable, View } from 'react-native';
import { Txt, TeamDot, RoleText } from '../../components/ui';
import { useTheme } from '../../theme/useTheme';
import { radius } from '../../theme/tokens';
import { ROLES, ROLE_NAME } from '../../logic/squad';
import { f1 } from '../../lib/format';
import { Catalog, oppsOf, pstat } from '../../data/catalog';

export function SlotCard({ i, playerId, c, week, width, selected, target, cap, vice, tc, onPress }: {
  i: number; playerId: number | null; c: Catalog; week: number; width: number;
  selected: boolean; target: boolean; cap: boolean; vice: boolean; tc: boolean; onPress: () => void;
}) {
  const t = useTheme();
  const bench = i >= 5;
  const p = playerId !== null ? c.P.get(playerId) : undefined;
  const role = p ? p.role : bench ? null : ROLES[i];
  const rc = role ? t.role[role] : t.line;
  const st = p ? pstat(c, p.id) : null;
  const op = p ? oppsOf(c, p.team_code, week) : [];
  const outline = selected ? { borderColor: t.accent, borderWidth: 2 } : target ? { borderColor: t.good, borderWidth: 2, borderStyle: 'dashed' as const } : { borderColor: t.line, borderWidth: 1 };
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }}
      accessibilityLabel={p ? `${p.name}, ${ROLE_NAME[p.role]}` : 'Slot kosong'}
      style={[{ width, backgroundColor: t.surface, borderRadius: radius.card, paddingVertical: 10, paddingLeft: 14, paddingRight: 10, gap: 3, overflow: 'hidden' }, outline]}>
      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: rc }} />
      {role ? <RoleText role={role} full /> : <Txt d size={12} m>CADANGAN</Txt>}
      {bench ? <Txt m size={11}>Cadangan {i - 4}</Txt> : null}
      {p ? (
        <>
          <Txt d size={22} numberOfLines={1} adjustsFontSizeToFit>{p.name}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <TeamDot color={c.teams[p.team_code]?.color ?? t.line} />
            <Txt b m size={12}>{p.team_code} · {f1(p.price)} DM</Txt>
          </View>
          <Txt m size={12}>Form {f1(st!.form)} · Total {f1(st!.total)}</Txt>
          <Txt m size={11}>{op.length ? op.map(o => 'vs ' + o).join(', ') : 'Libur pekan ini'}</Txt>
        </>
      ) : (
        <Txt m size={13} style={{ paddingVertical: 14 }}>Pilih pemain</Txt>
      )}
      {cap || vice ? (
        <View style={{ position: 'absolute', right: 8, top: 8, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: cap ? t.capBg : t.surface2 }}>
          <Txt d size={13} color={cap ? t.capInk : t.ink}>{cap ? (tc ? 'C×3' : 'C') : 'V'}</Txt>
        </View>
      ) : null}
    </Pressable>
  );
}
