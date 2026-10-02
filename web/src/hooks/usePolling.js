'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { api } from '@/lib/api-client';

/**
 * Fetches `path` on mount and every `intervalMs` while the tab is visible (0 = fetch once).
 * Returns { data, error, loading, reload }. Sends the user to /auth if their session has expired.
 */
export function usePolling(path, intervalMs = 10000) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const latestPath = useRef(path);
  const router = useRouter();
  const pathname = usePathname();

  const apply = useCallback(
    (requested, res) => {
      if (latestPath.current !== requested) return; // a newer request superseded this one
      if (res.status === 401) {
        router.replace(`/auth?next=${encodeURIComponent(pathname)}`);
        return;
      }
      setState((prev) => ({ data: res.ok ? res.data : prev.data, error: res.error, loading: false }));
    },
    [router, pathname]
  );

  const reload = useCallback(() => api(path).then((res) => apply(path, res)), [path, apply]);

  useEffect(() => {
    latestPath.current = path;
    api(path).then((res) => apply(path, res));
    if (!intervalMs) return undefined;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') api(path).then((res) => apply(path, res));
    }, intervalMs);
    return () => clearInterval(id);
  }, [path, intervalMs, apply]);

  return { ...state, reload };
}
