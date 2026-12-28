import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pill, Txt } from './ui';
import { useTheme } from '../theme/useTheme';
import { useCatalog } from '../data/hooks';
import { countdown, formatWIB } from '../lib/time';
import { WEEKS } from '../logic/squad';

export function Masthead() {
  const t = useTheme(); const ins = useSafeAreaInsets();
  const { data: c } = useCatalog();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(i); }, []);
  const gw = c && !c.over ? c.gws.find(g => g.id === c.cur) : undefined;
  return (
    <View style={{ backgroundColor: t.surface, paddingTop: ins.top + 8, paddingBottom: 10, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: t.line, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <Txt d size={26}>FANTASY <Txt d size={26} color={t.accent}>MPL</Txt> ID</Txt>
        <Txt m size={12}>Season 18</Txt>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        {c?.over ? <Pill>Musim selesai</Pill> : c ? <Pill>Pekan {c.cur} / {WEEKS}</Pill> : null}
        {gw ? (
          <>
            <Txt m size={12}>Tenggat {formatWIB(gw.deadline)} WIB</Txt>
            <Txt d size={18}>{countdown(gw.deadline, now)}</Txt>
          </>
        ) : null}
      </View>
    </View>
  );
}
