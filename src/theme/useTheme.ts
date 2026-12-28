import { useColorScheme } from 'react-native';
import { dark, light, Palette } from './tokens';

export function useTheme(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}
