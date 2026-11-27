import {
  Briefcase,
  Eye,
  FileEdit,
  KeyRound,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { ROLE_COLOR_OPTIONS } from '../schemas/rbac.schema';

const ICON_MAP = {
  settings: Settings,
  'file-edit': FileEdit,
  'shield-check': ShieldCheck,
  'user-check': UserCheck,
  eye: Eye,
  users: Users,
  'key-round': KeyRound,
  briefcase: Briefcase,
};

const COLOR_MAP = Object.fromEntries(
  ROLE_COLOR_OPTIONS.map((opt) => [opt.value, opt]),
);

const DEFAULT_SLUG_COLORS = {
  superadmin: 'blue',
  operator: 'green',
  verifikator: 'violet',
  approver: 'orange',
  auditor: 'slate',
};

const DEFAULT_SLUG_ICONS = {
  superadmin: 'settings',
  operator: 'file-edit',
  verifikator: 'shield-check',
  approver: 'user-check',
  auditor: 'eye',
};

export function getRoleVisual(role = {}) {
  const colorKey = role?.color || DEFAULT_SLUG_COLORS[role?.slug] || 'slate';
  const iconKey = role?.icon || DEFAULT_SLUG_ICONS[role?.slug] || 'shield-check';
  const colorCfg = COLOR_MAP[colorKey] || COLOR_MAP.slate;
  const Icon = ICON_MAP[iconKey] || ShieldCheck;

  return {
    Icon,
    iconKey,
    colorKey,
    iconClass: colorCfg.iconClass,
    stroke: colorCfg.stroke,
    fill: colorCfg.fill,
    dotClass: colorCfg.dotClass,
  };
}

export function getRoleIconComponent(iconKey) {
  return ICON_MAP[iconKey] || ShieldCheck;
}
