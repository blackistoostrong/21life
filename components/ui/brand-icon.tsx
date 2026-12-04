import type { CSSProperties } from 'react';
import type { BrandIconName } from '@/packages/features/brand-icons/icons';

export function BrandIcon({ name, size = 24, className, style }: { name: BrandIconName; size?: number; className?: string; style?: CSSProperties }) {
  return <span aria-hidden="true" className={className} style={{display:'inline-block',flexShrink:0,width:size,height:size,backgroundColor:'currentColor',mask:`url(/brand/icons/${name}.svg) center / contain no-repeat`,...style}} />;
}
