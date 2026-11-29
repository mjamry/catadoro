import React from 'react';
import {
  Bell,
  Bug,
  Check,
  Download,
  Gift,
  RefreshCw,
  ShieldCheck,
  Wrench,
  X,
  Cat,
  ArrowDownRight,
  ArrowUpRight,
  ChartNoAxesColumn,
  CircleCheck,
  Flame,
  MessageSquare,
  Target,
  Trophy,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Info,
  Languages,
  LucideIcon,
  Minus,
  Palette,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Settings,
  Share2,
  SkipForward,
  Sofa,
  Square,
  SquareCheck,
  Sun,
  Vibrate,
  Volume2,
} from 'lucide-react-native';

// Plain line icon set (Lucide, ISC licence) replacing the old cat-ear icons.
const icons = {
  back: ChevronLeft,
  bell: Bell,
  bug: Bug,
  check: Check,
  close: X,
  download: Download,
  gift: Gift,
  refresh: RefreshCw,
  shield: ShieldCheck,
  wrench: Wrench,
  cat: Cat,
  chevron: ChevronRight,
  checkbox: Square,
  checkbox_check: SquareCheck,
  clock: Clock,
  coffee: Coffee,
  color: Palette,
  info: Info,
  minus: Minus,
  pause: Pause,
  play: Play,
  plus: Plus,
  repeat: Repeat,
  reset: RotateCcw,
  settings: Settings,
  share: Share2,
  skip: SkipForward,
  sofa: Sofa,
  sound: Volume2,
  sun: Sun,
  vibrate: Vibrate,
  stats: ChartNoAxesColumn,
  flame: Flame,
  target: Target,
  circleCheck: CircleCheck,
  trendUp: ArrowUpRight,
  trendDown: ArrowDownRight,
  trophy: Trophy,
  message: MessageSquare,
  languages: Languages,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

// Icons that read better filled (solid play/pause glyphs as in the mockups).
const filled: Partial<Record<IconName, boolean>> = { play: true, pause: true };

type IconProps = {
  name: IconName;
  size?: number;
  color: string;
  strokeWidth?: number;
};

const Icon = ({ name, size = 24, color, strokeWidth = 2.2 }: IconProps) => {
  const Component = icons[name];
  return (
    <Component
      size={size}
      color={color}
      strokeWidth={strokeWidth}
      fill={filled[name] ? color : 'none'}
      absoluteStrokeWidth={false}
    />
  );
};

export default Icon;
