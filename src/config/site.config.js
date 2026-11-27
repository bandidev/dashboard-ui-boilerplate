import { env } from './env';

export const siteConfig = {
  name: env.appName,
  shortName: 'Metronic',
  homePath: '/store-inventory/dashboard',
  rootExcludePaths: ['/store-inventory'],
  logo: {
    light: '/media/app/default-logo.svg',
    dark: '/media/app/default-logo-dark.svg',
    mini: '/media/app/mini-logo.svg',
    alt: 'Default Logo',
  },
  search: {
    enabled: true,
    placeholder: 'Search shop',
    shortcut: '⌘ K',
  },
  topbar: {
    notifications: true,
    chat: true,
    apps: true,
    userMenu: true,
    workspaceSwitcher: false,
  },
  routes: {
    profile: '/store-inventory/customer-list-details',
    settings: '/store-inventory/settings-modal',
    notifications: '/store-inventory/settings-modal',
    apps: '/store-inventory/settings-modal',
    members: '/store-inventory/customer-list',
    login: '/auth/signin',
    forbidden: '/error/403',
    blueprint: '/blueprint/documents',
  },
  supportUrl: 'mailto:support@instansi.go.id',
  footer: {
    copyrightOwner: 'Keenthemes Inc.',
    copyrightUrl: 'https://keenthemes.com',
    links: [
      { label: 'Docs', href: 'https://keenthemes.com/metronic' },
      { label: 'Purchase', href: 'https://1.envato.market/Vm7VRE' },
      { label: 'FAQ', href: 'https://keenthemes.com/metronic' },
      { label: 'Support', href: 'https://devs.keenthemes.com' },
      { label: 'License', href: 'https://keenthemes.com/metronic' },
    ],
  },
};
