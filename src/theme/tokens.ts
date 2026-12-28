export type Lane = 'EXP' | 'JG' | 'MID' | 'GOLD' | 'ROAM';

export interface Palette {
  bg: string; surface: string; surface2: string; ink: string; muted: string; line: string;
  accent: string; accentInk: string; capBg: string; capInk: string;
  good: string; bad: string; warnBg: string; warnInk: string;
  role: Record<Lane, string>;
  dark: boolean;
}

export const light: Palette = {
  bg: '#f1f2f8', surface: '#ffffff', surface2: '#e8eaf4', ink: '#13152a', muted: '#585d7a', line: '#d9dcea',
  accent: '#c8102e', accentInk: '#ffffff', capBg: '#f2c230', capInk: '#3a2a00',
  good: '#14803c', bad: '#c2261f', warnBg: '#fff1d6', warnInk: '#6b4600',
  role: { EXP: '#d1560f', JG: '#1f8a4c', MID: '#6a4bdc', GOLD: '#a97c00', ROAM: '#1676b8' },
  dark: false,
};

export const dark: Palette = {
  bg: '#0e1120', surface: '#171b30', surface2: '#20253f', ink: '#eceefa', muted: '#a2a8c6', line: '#2b3151',
  accent: '#ff5468', accentInk: '#1b0509', capBg: '#f2c230', capInk: '#3a2a00',
  good: '#4cd387', bad: '#ff7a73', warnBg: '#3a2d10', warnInk: '#ffd98a',
  role: { EXP: '#ff8a47', JG: '#43c97d', MID: '#9a85ff', GOLD: '#e6b422', ROAM: '#4fb2f0' },
  dark: true,
};

// Nama file font di assets/fonts harus cocok (lihat README).
export const font = {
  display: 'BarlowCondensed-Bold',
  body: 'Inter-Regular',
  bodyMed: 'Inter-Medium',
  bodySemi: 'Inter-SemiBold',
};

export const radius = { card: 12, btn: 8, pill: 999 };
