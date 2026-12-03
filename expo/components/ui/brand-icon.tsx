import { SvgXml } from 'react-native-svg';
import { brandIcons, type BrandIconName } from '../../../packages/features/brand-icons/icons';
import { colors } from '@/constants/theme';

export function BrandIcon({ name, size = 24, color = colors.foreground }: { name: BrandIconName; size?: number; color?: string }) {
  return <SvgXml xml={brandIcons[name]} width={size} height={size} color={color} accessible={false} />;
}
