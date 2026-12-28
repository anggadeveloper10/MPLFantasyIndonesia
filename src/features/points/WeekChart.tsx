import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Line, Rect, Text as SText } from 'react-native-svg';
import { Txt } from '../../components/ui';
import { useTheme } from '../../theme/useTheme';
import { WEEKS } from '../../logic/squad';

export function WeekChart({ data, selected }: { data: { week: number; mine: number; avg: number }[]; selected: number }) {
  const t = useTheme();
  const [w, setW] = useState(320);
  const H = 210, L = 34, B = 24, T = 16;
  const mx = Math.max(20, Math.ceil(Math.max(...data.map(d => Math.max(d.mine, d.avg)), 1) / 20) * 20);
  const y = (v: number) => T + (H - T - B) * (1 - v / mx);
  const cw = (w - L - 8) / WEEKS;
  const bw = cw * 0.32;
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)}>
      <Svg width={w} height={H} accessibilityLabel="Poin per pekan: kamu dibanding rata-rata manajer">
        {[0, 1, 2, 3, 4].map(i => {
          const v = (mx / 4) * i;
          return (
            <React.Fragment key={i}>
              <Line x1={L} x2={w - 8} y1={y(v)} y2={y(v)} stroke={t.line} strokeWidth={1} />
              <SText x={L - 6} y={y(v) + 4} fontSize={11} fill={t.muted} textAnchor="end">{Math.round(v)}</SText>
            </React.Fragment>
          );
        })}
        {Array.from({ length: WEEKS }, (_, i) => {
          const x = L + i * cw; const d = data.find(r => r.week === i + 1);
          const mine = d ? Math.max(d.mine, 0) : 0;
          return (
            <React.Fragment key={i}>
              <SText x={x + cw / 2} y={H - 6} fontSize={11} textAnchor="middle" fill={i + 1 === selected ? t.ink : t.muted} fontWeight={i + 1 === selected ? '600' : '400'}>{`P${i + 1}`}</SText>
              {d ? (
                <>
                  <Rect x={x + cw / 2 - bw - 1} y={y(mine)} width={bw} height={Math.max(0, y(0) - y(mine))} rx={2} fill={t.accent} opacity={i + 1 === selected ? 1 : 0.55} />
                  <Rect x={x + cw / 2 + 1} y={y(d.avg)} width={bw} height={Math.max(0, y(0) - y(d.avg))} rx={2} fill={t.muted} opacity={0.55} />
                  <SText x={x + cw / 2 - bw / 2 - 1} y={y(mine) - 4} fontSize={11} fill={t.muted} textAnchor="middle">{Math.round(d.mine)}</SText>
                </>
              ) : null}
            </React.Fragment>
          );
        })}
      </Svg>
      <View style={{ flexDirection: 'row', gap: 16, marginTop: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: t.accent }} /><Txt m size={12}>Kamu</Txt></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: t.muted, opacity: 0.6 }} /><Txt m size={12}>Rata-rata manajer</Txt></View>
      </View>
    </View>
  );
}
