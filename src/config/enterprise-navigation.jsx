import {
  Boxes,
  ClipboardList,
  Compass,
  FileSpreadsheet,
  Landmark,
  LayoutGrid,
  Settings2,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import { siteConfig } from '@/config';

/**
 * Enterprise Instansi navigation modeled 1-to-1 after canonical Metronic
 * `src/config/navigation.config.jsx`:
 * - Top `Dashboards` group without preceding heading
 * - Concise 1–2 word labels, grouped cleanly under 2 section headings
 */
export const ENTERPRISE_NAVIGATION = [
  {
    title: 'Dashboards',
    icon: LayoutGrid,
    children: [
      {
        title: 'Kepegawaian',
        path: '/simpeg/dashboard',
        permissions: ['simpeg.dashboard.view', 'simpeg.employees.view'],
        accessMode: 'any',
      },
      {
        title: 'Dark Sidebar',
        path: '/simpeg/dark-sidebar',
        permissions: ['simpeg.dashboard.view', 'simpeg.employees.view'],
        accessMode: 'any',
      },
    ],
  },
  { heading: 'Modul Instansi' },
  {
    title: 'Kepegawaian',
    icon: UsersRound,
    children: [
      {
        title: 'Direktori Pegawai',
        path: '/simpeg/employees',
        permissions: ['simpeg.employees.view'],
      },
      {
        title: 'Cuti & Izin',
        disabled: true,
        badge: 'Soon',
      },
      {
        title: 'Kontrak & Karier',
        disabled: true,
        badge: 'Soon',
      },
    ],
  },
  {
    title: 'Dokumen',
    icon: FileSpreadsheet,
    path: '/blueprint/documents',
    permissions: ['documents.view'],
  },
  {
    title: 'Perencanaan',
    icon: Compass,
    disabled: true,
    badge: 'Soon',
  },
  {
    title: 'Keuangan',
    icon: Landmark,
    disabled: true,
    badge: 'Soon',
  },
  {
    title: 'Sekretariat',
    icon: ClipboardList,
    disabled: true,
    badge: 'Soon',
  },
  { heading: 'Tata Kelola' },
  {
    title: 'Akses & RBAC',
    icon: ShieldCheck,
    children: [
      {
        title: 'Role & Hak Akses',
        path: '/blueprint/roles',
        permissions: ['rbac.roles.view'],
      },
      {
        title: 'Matriks & Katalog Izin',
        path: '/blueprint/permissions',
        permissions: ['rbac.permissions.view'],
      },
      {
        title: 'Pengguna & Penugasan',
        path: '/blueprint/users',
        permissions: ['rbac.users.view'],
      },
      {
        title: 'Audit Log',
        path: '/blueprint/audit-logs',
        permissions: ['audit.logs.view'],
      },
    ],
  },
  {
    title: 'Info Aplikasi',
    icon: Settings2,
    path: '/blueprint/app-info',
    permissions: ['settings.app.view'],
  },
  {
    title: 'Referensi UI',
    icon: Boxes,
    children: [
      { title: 'Store Inventory', path: '/store-inventory/dashboard' },
      { title: 'Product List', path: '/store-inventory/product-list' },
      { title: 'All Stock', path: '/store-inventory/all-stock' },
    ],
  },
];

export const ENTERPRISE_APP_CONFIG = {
  ...siteConfig,
  name: 'Enterprise Instansi Boilerplate',
  homePath: '/simpeg/dashboard',
  rootExcludePaths: ['/blueprint', '/simpeg'],
  search: {
    ...siteConfig.search,
    placeholder: 'Cari pegawai, NIP, atau dokumen...',
  },
  topbar: {
    ...siteConfig.topbar,
    chat: false,
    apps: false,
  },
};
