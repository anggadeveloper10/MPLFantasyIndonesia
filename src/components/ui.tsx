import React from 'react';
import {
  ActivityIndicator, Modal, Pressable, PressableProps, ScrollView, StyleProp, Text, TextProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/useTheme';
import { font, radius } from '../theme/tokens';
import type { Lane } from '../types';
import { ROLE_NAME } from '../logic/squad';
import { useToast } from '../store/draft';

type TxtProps = TextProps & { d?: boolean; m?: boolean; b?: boolean; size?: number; color?: string };
export function Txt({ d, m, b, size = 14, color, style, children, ...rest }: TxtProps) {
  const t = useTheme();
  return (
    <Text
      {...rest}
      style={[{ fontFamily: d ? font.display : b ? font.bodySemi : font.body, fontSize: size, color: color ?? (m ? t.muted : t.ink), fontVariant: ['tabular-nums'] }, style]}>
      {children}
    </Text>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[{ backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: radius.card, padding: 16 }, style]}>
      {children}
    </View>
  );
}

export function H({ children, size = 18, style }: { children: React.ReactNode; size?: number; style?: StyleProp<TextStyle> }) {
  return <Txt d size={size} style={[{ lineHeight: size * 1.15 }, style]}>{children}</Txt>;
}

export function Stat({ label, value, sub, flex = 1 }: { label: string; value: string; sub?: React.ReactNode; flex?: number }) {
  const t = useTheme();
  return (
    <View style={{ flex, minWidth: 140, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: radius.card, padding: 12 }}>
      <Txt m size={12}>{label}</Txt>
      <Txt d size={28} style={{ marginVertical: 2 }}>{value}</Txt>
      {typeof sub === 'string' ? <Txt m size={12}>{sub}</Txt> : sub}
    </View>
  );
}

export function Pill({ children, tone }: { children: React.ReactNode; tone?: 'accent' }) {
  const t = useTheme();
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: tone === 'accent' ? t.accent : t.surface2, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 2 }}>
      <Txt b size={12} color={tone === 'accent' ? t.accentInk : undefined}>{children}</Txt>
    </View>
  );
}

export function Btn({ label, onPress, primary, small, disabled, style }: {
  label: string; onPress?: () => void; primary?: boolean; small?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [{
        backgroundColor: primary ? t.accent : pressed ? t.surface2 : t.surface,
        borderColor: primary ? t.accent : t.line, borderWidth: 1, borderRadius: radius.btn,
        paddingHorizontal: small ? 10 : 14, paddingVertical: small ? 4 : 9, opacity: disabled ? 0.45 : 1, alignItems: 'center',
      }, style]}>
      <Txt b size={small ? 12 : 14} color={primary ? t.accentInk : undefined}>{label}</Txt>
    </Pressable>
  );
}

export function Seg<T extends string>({ items, value, onChange }: { items: [T, string][]; value: T; onChange: (v: T) => void }) {
  const t = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
      {items.map(([k, l]) => {
        const on = value === k;
        return (
          <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(k)}
            style={{ borderWidth: 1, borderColor: on ? t.ink : t.line, backgroundColor: on ? t.ink : t.surface, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 }}>
            <Txt b size={13} color={on ? t.bg : undefined}>{l}</Txt>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function TeamDot({ color, size = 9 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />;
}

export function TeamChip({ code, color }: { code: string; color: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <TeamDot color={color} /><Txt b m size={12}>{code}</Txt>
    </View>
  );
}

export function RoleText({ role, full }: { role: Lane; full?: boolean }) {
  const t = useTheme();
  return <Txt d size={12} color={t.role[role]} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>{full ? ROLE_NAME[role] : role}</Txt>;
}

export function Banner({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return <View style={{ backgroundColor: t.warnBg, borderRadius: 10, padding: 12 }}><Txt size={13} color={t.warnInk}>{children}</Txt></View>;
}

export function Loading() { const t = useTheme(); return <View style={{ padding: 40 }}><ActivityIndicator color={t.accent} /></View>; }

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <Card style={{ gap: 10, margin: 16 }}>
      <H>Gagal memuat data</H>
      <Txt m>{String((error as any)?.message ?? error)}</Txt>
      {onRetry ? <Btn label="Coba lagi" onPress={onRetry} /> : null}
    </Card>
  );
}

/** Bottom sheet sederhana */
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  const t = useTheme(); const ins = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(8,10,24,.55)' }} onPress={onClose} accessibilityLabel="Tutup" />
      <View style={{ maxHeight: '86%', backgroundColor: t.bg, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingTop: 16, paddingHorizontal: 16, paddingBottom: ins.bottom + 16 }}>
        {children}
      </View>
    </Modal>
  );
}

export function ToastHost() {
  const msg = useToast(s => s.msg); const t = useTheme(); const ins = useSafeAreaInsets();
  if (!msg) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, bottom: ins.bottom + 70, alignItems: 'center' }}>
      <View style={{ backgroundColor: t.ink, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 }}>
        <Txt b color={t.bg}>{msg}</Txt>
      </View>
    </View>
  );
}

export function Row({ children, style, ...p }: PressableProps & { style?: StyleProp<ViewStyle> }) {
  return <Pressable {...p} style={style as any}>{children}</Pressable>;
}
