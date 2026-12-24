import type { ComponentType } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Lock,
  Minus,
  Plus,
  Search,
  Share2,
  Trash2,
  Undo2,
  Unlock,
  Users,
  X,
} from 'lucide-react';

/**
 * Strict Lucide icon allowlist compliant with UX12 (no decorative Star/Sparkles).
 */
export type AllowedIconName =
  | 'AlertTriangle'
  | 'CalendarCheck'
  | 'CalendarDays'
  | 'CalendarRange'
  | 'Check'
  | 'X'
  | 'Plus'
  | 'Minus'
  | 'ChevronDown'
  | 'ChevronLeft'
  | 'ChevronRight'
  | 'Clock'
  | 'Copy'
  | 'Download'
  | 'Lock'
  | 'Search'
  | 'Share2'
  | 'Trash2'
  | 'Undo2'
  | 'Unlock'
  | 'Users';

interface IconProps {
  readonly className?: string;
  readonly size?: number;
  readonly strokeWidth?: number;
  readonly 'aria-hidden'?: boolean | 'true' | 'false';
}

const ICON_MAP: Record<AllowedIconName, ComponentType<IconProps>> = {
  AlertTriangle,
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  Check,
  X,
  Plus,
  Minus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Lock,
  Search,
  Share2,
  Trash2,
  Undo2,
  Unlock,
  Users,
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
