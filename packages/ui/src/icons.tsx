import type { ComponentType } from 'react';
import {
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  Clock,
  Copy,
  Download,
  Minus,
  Plus,
  Share2,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';

/**
 * Strict Lucide icon allowlist compliant with UX12 (no decorative Star/Sparkles).
 */
export type AllowedIconName =
  | 'CalendarCheck'
  | 'CalendarDays'
  | 'X'
  | 'Plus'
  | 'Minus'
  | 'ChevronDown'
  | 'ChevronLeft'
  | 'Clock'
  | 'Copy'
  | 'Download'
  | 'Share2'
  | 'Trash2'
  | 'Undo2';

interface IconProps {
  readonly className?: string;
  readonly size?: number;
  readonly strokeWidth?: number;
  readonly 'aria-hidden'?: boolean | 'true' | 'false';
}

const ICON_MAP: Record<AllowedIconName, ComponentType<IconProps>> = {
  CalendarCheck,
  CalendarDays,
  X,
  Plus,
  Minus,
  ChevronDown,
  ChevronLeft,
  Clock,
  Copy,
  Download,
  Share2,
  Trash2,
  Undo2,
};

export interface AllowedIconProps {
  readonly name: AllowedIconName;
  readonly size?: number;
  readonly className?: string;
}

export function AllowedIcon({ name, size = 20, className }: AllowedIconProps) {
  const Component = ICON_MAP[name];
  return (
    <Component
      size={size}
      strokeWidth={2}
      aria-hidden="true"
      {...(className ? { className } : {})}
    />
  );
}
