import React from 'react';
import { ScrollView, View } from 'react-native';
import { Btn, Card, H, RoleText, Txt } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { BUDGET, CHIPS, HIT, MAXTEAM, ROLES } from '../../logic/squad';
import { f1 } from '../../lib/format';
import type { Chip } from '../../types';

const W: Record<string, [number, number]> = { EXP: [0.6, 0.2], JG: [0.6, 0.2], MID: [0.5, 0.2], GOLD: [0.5, 0.2], ROAM: [0.9, 0.15] };
const Li = ({ children }: { children: React.ReactNode }) => (
  <View style={{ flexDirection: 'row', gap: 8 }}><Txt m>•</Txt><Txt style={{ flex: 1 }}>{children}</Txt></View>
);

export default function RulesScreen() {
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40, maxWidth: 1080, alignSelf: 'center', width: '100%' }}>
      <H size={24}>Aturan Main</H>
      <Card style={{ gap: 8 }}><H>Skuad</H>
        <Li>7 pemain: Starting 5 (satu per lane) dan 2 cadangan bebas peran.</Li>
        <Li>Anggaran {f1(BUDGET)} DM (DM adalah satuan harga pemain).</Li>
        <Li>Maksimal {MAXTEAM} pemain dari tim yang sama.</Li>
        <Li>Kapten mendapat poin x2. Jika kapten tidak main, wakil kapten mengambil alih.</Li>
        <Li>Starter yang timnya libur digantikan otomatis oleh cadangan dengan lane yang sama.</Li>
      </Card>
      <Card style={{ gap: 8 }}><H>Transfer</H>
        <Li>1 transfer gratis tiap pekan. Transfer tambahan memotong {HIT} poin per pemain.</Li>
        <Li>Transfer gratis yang tidak terpakai disimpan, maksimal 2.</Li>
        <Li>Tim terkunci pada tenggat pekan (Jumat 15.00 WIB).</Li>
      </Card>
      <Card style={{ gap: 8 }}><H>Poin per game</H>
        {ROLES.map(r => (
          <View key={r} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <RoleText role={r} full /><Txt m>Kill +{String(W[r][0]).replace('.', ',')} · Assist +{String(W[r][1]).replace('.', ',')}</Txt>
          </View>
        ))}
        <Li>Death: −0,4</Li><Li>Menang game: +1</Li><Li>MVP game (tim pemenang): +2</Li><Li>Tampil di satu seri: +1</Li>
      </Card>
      <Card style={{ gap: 8 }}><H>Chip (sekali per musim)</H>
        {(Object.keys(CHIPS) as Chip[]).map(k => <Li key={k}><Txt b>{CHIPS[k].n}</Txt>: {CHIPS[k].d}.</Li>)}
      </Card>
      <Btn label="Keluar dari akun" onPress={() => supabase.auth.signOut()} />
    </ScrollView>
  );
}
