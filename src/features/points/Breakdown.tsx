import React from 'react';
import { View } from 'react-native';
import { Pill, RoleText, TeamChip, Txt } from '../../components/ui';
import { useTheme } from '../../theme/useTheme';
import { Catalog } from '../../data/catalog';
import { CHIPS } from '../../logic/squad';
import { f1 } from '../../lib/format';
import type { Chip, WeekRow } from '../../types';

export function Breakdown({ rows, c, week, hits, chip }: { rows: WeekRow[]; c: Catalog; week: number; hits: number; chip: Chip | null }) {
  const t = useTheme();
  const total = rows.reduce((s, r) => s + r.pts, 0) - hits;
  return (
    <View style={{ backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 12, overflow: 'hidden' }}>
      {rows.length === 0 ? <Txt m style={{ padding: 14 }}>Belum ada skuad tersimpan untuk pekan ini.</Txt> : null}
      {rows.map(r => {
        const p = c.P.get(r.player_id); if (!p) return null;
        const off = r.is_bench && !r.counted;
        return (
          <View key={r.slot} style={{ padding: 12, gap: 3, borderBottomWidth: 1, borderBottomColor: t.line, opacity: off ? 0.6 : 1 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, flexWrap: 'wrap' }}>
                <RoleText role={p.role} />
                <Txt d size={18}>{p.name}</Txt>
                {r.mult > 1 ? (
                  <View style={{ backgroundColor: t.capBg, borderRadius: 11, paddingHorizontal: 6, height: 22, justifyContent: 'center' }}>
                    <Txt d size={13} color={t.capInk}>{r.mult === 3 ? 'C×3' : 'C'}</Txt>
                  </View>
                ) : null}
                {r.sub_for ? <Pill>masuk, gantikan {c.P.get(r.sub_for)?.name}</Pill> : null}
              </View>
              <Txt d size={20}>{f1(r.pts)}</Txt>
            </View>
            <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
              <TeamChip code={p.team_code} color={c.teams[p.team_code]?.color ?? t.line} />
              <Txt m size={12}>Menang/Game {r.games ? `${r.wins}/${r.games}` : '-'}</Txt>
              <Txt m size={12}>K/D/A {r.kills}/{r.deaths}/{r.assists}</Txt>
              <Txt m size={12}>MVP {r.mvps || '-'}</Txt>
              {r.is_bench && !r.counted ? <Txt m size={12}>(cadangan)</Txt> : null}
            </View>
          </View>
        );
      })}
      {hits ? (
        <View style={{ padding: 12, flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: t.line }}>
          <Txt>Potongan transfer</Txt><Txt b color={t.bad}>−{hits}</Txt>
        </View>
      ) : null}
      <View style={{ padding: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Txt b>Total pekan {week}</Txt>{chip ? <Pill>{CHIPS[chip].n}</Pill> : null}
        </View>
        <Txt d size={22}>{f1(total)}</Txt>
      </View>
    </View>
  );
}
