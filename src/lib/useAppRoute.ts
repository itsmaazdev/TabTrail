import { useCallback, useEffect, useState } from 'react';

export type AppRoute = 'landing' | 'studio';

function readRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return 'landing';

  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const hash = window.location.hash;

  if (path === '/studio' || hash === '#/studio' || hash === '#/engine') {
    return 'studio';
  }

  return 'landing';
}

export function useAppRoute() {
  const [route, setRoute] = useState<AppRoute>(readRouteFromLocation);

  useEffect(() => {
    const sync = () => setRoute(readRouteFromLocation());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const targetPath = next === 'studio' ? '/studio' : '/';
    if (typeof window !== 'undefined') {
      if (window.location.protocol === 'file:') {
        window.location.hash = next === 'studio' ? '#/studio' : '#/';
      } else if (window.location.pathname !== targetPath || window.location.hash) {
        window.history.pushState(null, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setRoute(next);
  }, []);

  return { route, navigate } as const;
}
