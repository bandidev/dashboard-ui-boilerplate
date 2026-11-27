import { useEffect } from 'react';

/**
 * Prompts browser confirmation before closing/reloading tab when a form has unsaved changes.
 */
export function useUnsavedChanges(isDirty) {
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);
}
