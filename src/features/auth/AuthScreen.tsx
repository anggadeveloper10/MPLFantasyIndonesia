import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Card, H, Txt } from '../../components/ui';
import { useTheme } from '../../theme/useTheme';
import { supabase } from '../../lib/supabase';

export default function AuthScreen() {
  const t = useTheme(); const ins = useSafeAreaInsets();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [team, setTeam] = useState('');
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true); setMsg(null);
    const r = mode === 'in'
      ? await supabase.auth.signInWithPassword({ email: email.trim(), password: pw })
      : await supabase.auth.signUp({ email: email.trim(), password: pw, options: { data: { team_name: team.trim() || 'Tim Tanpa Nama' } } });
    setBusy(false);
    if (r.error) setMsg(r.error.message);
    else if (mode === 'up' && !r.data.session) setMsg('Pendaftaran berhasil. Cek email untuk konfirmasi, lalu masuk.');
  };

  const input = { borderWidth: 1, borderColor: t.line, borderRadius: 8, backgroundColor: t.surface, color: t.ink, paddingHorizontal: 12, paddingVertical: 10 } as const;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: ins.top + 48, gap: 16, maxWidth: 480, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <View>
          <Txt d size={40}>FANTASY <Txt d size={40} color={t.accent}>MPL</Txt> ID</Txt>
          <Txt m>Season 18 · Susun skuad, kejar peringkat.</Txt>
        </View>
        <Card style={{ gap: 12 }}>
          <H size={22}>{mode === 'in' ? 'Masuk' : 'Daftar'}</H>
          {mode === 'up' ? <TextInput value={team} onChangeText={setTeam} maxLength={24} placeholder="Nama tim" placeholderTextColor={t.muted} style={input} accessibilityLabel="Nama tim" /> : null}
          <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="Email" placeholderTextColor={t.muted} style={input} accessibilityLabel="Email" />
          <TextInput value={pw} onChangeText={setPw} secureTextEntry autoComplete="password" placeholder="Kata sandi (min. 6 karakter)" placeholderTextColor={t.muted} style={input} accessibilityLabel="Kata sandi" />
          {msg ? <Txt color={t.bad}>{msg}</Txt> : null}
          <Btn primary label={busy ? 'Memproses…' : mode === 'in' ? 'Masuk' : 'Buat akun'} disabled={busy || !email || pw.length < 6} onPress={submit} />
          <Btn label={mode === 'in' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk'} onPress={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(null); }} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
