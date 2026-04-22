import type { LucideIcon } from 'lucide-react';

interface IconProps {
  icon: LucideIcon;
  size?: number;
  strokeWidth?: number;
  style?: React.CSSProperties;
}

export default function Icon({ icon: LucideComponent, size = 14, strokeWidth = 2.25, style }: IconProps) {
  return <LucideComponent size={size} strokeWidth={strokeWidth} style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0, ...style }} />;
}
