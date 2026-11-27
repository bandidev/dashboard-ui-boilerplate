import { useEffect } from 'react';
import { siteConfig } from '@/config';
import { useAppInfo } from '@/providers/app-info-provider';

/**
 * Sets document.title dynamically per page using live App Info browser_title.
 */
export function useDocumentTitle(title, suffix) {
  const { appInfo } = useAppInfo();
  const resolvedSuffix =
    suffix !== undefined
      ? suffix
      : appInfo?.browser_title || appInfo?.app_name || siteConfig.name;

  useEffect(() => {
    if (!title) return;
    const prev = document.title;
    document.title = resolvedSuffix ? `${title} — ${resolvedSuffix}` : title;
    return () => {
      document.title = prev;
    };
  }, [title, resolvedSuffix]);
}
