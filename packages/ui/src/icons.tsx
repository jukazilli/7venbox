import type { ComponentType } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  CreditCard,
  Download,
  Dumbbell,
  ExternalLink,
  Home,
  LayoutGrid,
  Lock,
  LogOut,
  Menu,
  Minus,
  Pencil,
  Plug,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  Trash2,
  Undo2,
  Unlock,
  User,
  Users,
  X,
} from 'lucide-react';

/**
 * Strict Lucide icon allowlist compliant with UX12 (no decorative Star/Sparkles).
 */
export type AllowedIconName =
  | 'AlertTriangle'
  | 'ArrowLeft'
  | 'CalendarCheck'
  | 'CalendarClock'
  | 'CalendarDays'
  | 'CalendarRange'
  | 'Check'
  | 'CheckCircle2'
  | 'X'
  | 'Plus'
  | 'Minus'
  | 'ChevronDown'
  | 'ChevronLeft'
  | 'ChevronRight'
  | 'Clock'
  | 'Compass'
  | 'Copy'
  | 'CreditCard'
  | 'Download'
  | 'Dumbbell'
  | 'ExternalLink'
  | 'Home'
  | 'LayoutGrid'
  | 'Lock'
  | 'LogOut'
  | 'Menu'
  | 'Pencil'
  | 'Plug'
  | 'Search'
  | 'Share2'
  | 'ShieldCheck'
  | 'Trash2'
  | 'Undo2'
  | 'Unlock'
  | 'User'
  | 'Users';

interface IconProps {
  readonly className?: string;
  readonly size?: number;
  readonly strokeWidth?: number;
  readonly 'aria-hidden'?: boolean | 'true' | 'false';
}

const ICON_MAP: Record<AllowedIconName, ComponentType<IconProps>> = {
  AlertTriangle,
  ArrowLeft,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Check,
  CheckCircle2,
  X,
  Plus,
  Minus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  CreditCard,
  Download,
  Dumbbell,
  ExternalLink,
  Home,
  LayoutGrid,
  Lock,
  LogOut,
  Menu,
  Pencil,
  Plug,
  Search,
  Share2,
  ShieldCheck,
  Trash2,
  Undo2,
  Unlock,
  User,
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
