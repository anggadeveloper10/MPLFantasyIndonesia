import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Card, ErrorBox, H, Loading, Seg, Stat, Txt } from '../../components/ui';
import { WeekChart } from './WeekChart';
import { Breakdown } from './Breakdown';
import { useAuth } from '../auth/AuthProvider';
import { useCatalog, useMySquads, useSeries, useWeekRows } from '../../data/hooks';
import { f1 } from '../../lib/format';

export default function PointsScreen() {
  const { session } = useAuth(); const uid = session!.user.id;
  const cat = useCatalog(); const squads = useMySquads(uid);
  const c = cat.data; const done = c?.done ?? 0;
  const series = useSeries(done);
  const [sel, setSel] = useState<number | null>(null);
  const w = Math.min(sel ?? done, done);
  const rows = useWeekRows(uid, w);

  if (cat.isLoading) return <Loading />;
  if (cat.error || !c) return <ErrorBox error={cat.error} onRetry={() => cat.refetch()} />;
  if (done < 1) return <View style={{ padding: 16 }}><H size={24}>Poin</H><Txt m>Belum ada pekan yang selesai.</Txt></View>;

  const row = series.data?.find(r => r.week === w);
  const sq = squads.data?.filter(s => s.gameweek_id <= w).pop();
  const own = sq && sq.gameweek_id === w ? sq : null;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40, maxWidth: 1080, alignSelf: 'center', width: '100%' }}>
      <H size={24}>Poin</H>
      <Seg items={Array.from({ length: done }, (_, i) => [String(i + 1), `Pekan ${i + 1}`] as [string, string])} value={String(w)} onChange={v => setSel(+v)} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Stat label="Poinmu" value={f1(row?.mine ?? 0)} sub={`Pekan ${w}`} />
        <Stat label="Rata-rata" value={f1(row?.avg ?? 0)} sub="Semua manajer" />
        <Stat label="Tertinggi" value={f1(row?.top ?? 0)} sub="Pekan ini" />
      </View>
      <Card><H style={{ marginBottom: 8 }}>Poin per pekan</H>{series.data ? <WeekChart data={series.data} selected={w} /> : <Loading />}</Card>
      <View style={{ gap: 8 }}>
        <H size={18}>Rincian Pekan {w}</H>
        {rows.isLoading ? <Loading /> : rows.error ? <ErrorBox error={rows.error} /> :
          <Breakdown rows={rows.data ?? []} c={c} week={w} hits={own?.hits ?? 0} chip={own?.chip ?? null} />}
      </View>
    </ScrollView>
  );
}
