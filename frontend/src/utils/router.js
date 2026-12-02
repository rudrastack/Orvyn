import { useState, useEffect, useCallback } from 'react';

const NAVIGATE_EVENT = 'orvyn:navigate';

export function navigate(to, { replace = false } = {}) {
  if (typeof window === 'undefined') return;
  const target = to.startsWith('/') ? to : `/${to}`;
  const current = window.location.pathname + window.location.search;
  if (current === target) return;

  if (replace) {
    window.history.replaceState({}, '', target);
  } else {
    window.history.pushState({}, '', target);
  }
  window.dispatchEvent(new CustomEvent(NAVIGATE_EVENT));
}

export function useRouter() {
  const [location, setLocation] = useState(() => ({
    pathname: typeof window !== 'undefined' ? window.location.pathname : '/',
    search: typeof window !== 'undefined' ? window.location.search : '',
  }));

  useEffect(() => {
    const sync = () => {
      setLocation({
        pathname: window.location.pathname,
        search: window.location.search,
      });
    };

    window.addEventListener('popstate', sync);
    window.addEventListener(NAVIGATE_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(NAVIGATE_EVENT, sync);
    };
  }, []);

  const go = useCallback((to, options) => navigate(to, options), []);

  return {
    pathname: location.pathname,
    search: location.search,
    navigate: go,
  };
}
