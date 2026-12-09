import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

declare const __NF_INSPECTOR__: boolean;

export function isDeveloperPreview(search: string) {
  return __NF_INSPECTOR__ && ['127.0.0.1', 'localhost', '[::1]'].includes(window.location.hostname) &&
    new URLSearchParams(search).get('dev') === '1';
}

interface RouterContextValue {
  pathname: string;
  search: string;
  hash: string;
  navigate: (to: string, replace?: boolean) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
    hash: window.location.hash,
  }));

  useEffect(() => {
    const handlePop = () => {
      setLocationState({
        pathname: window.location.pathname || '/',
        search: window.location.search || '',
        hash: window.location.hash,
      });
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const navigate = useCallback((to: string, replace = false) => {
    const url = new URL(to, window.location.origin);
    if (__NF_INSPECTOR__ && url.origin === window.location.origin &&
        isDeveloperPreview(window.location.search) && !url.searchParams.has('dev')) {
      url.searchParams.set('dev', '1');
    }
    const target = url.pathname + url.search + url.hash;
    if (replace) {
      window.history.replaceState({}, '', target);
    } else {
      window.history.pushState({}, '', target);
    }
    setLocationState({
      pathname: url.pathname || '/',
      search: url.search || '',
      hash: url.hash,
    });
    if (!url.hash) window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return (
    <RouterContext.Provider
      value={{
        pathname: locationState.pathname,
        search: locationState.search,
        hash: locationState.hash,
        navigate,
      }}
    >
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used inside RouterProvider');
  }
  return ctx;
}

export function matchRoutePattern(
  pattern: string,
  pathname: string
): Record<string, string> | null {
  const cleanPattern = pattern.replace(/\/+$/, '') || '/';
  const cleanPath = pathname.replace(/\/+$/, '') || '/';

  if (cleanPattern === cleanPath) return {};

  const patternParts = cleanPattern.split('/').filter(Boolean);
  const pathParts = cleanPath.split('/').filter(Boolean);

  if (patternParts.length !== pathParts.length) return null;

  const params: Record<string, string> = {};
  for (let i = 0; i < patternParts.length; i += 1) {
    const pp = patternParts[i];
    const actual = pathParts[i];
    if (pp.startsWith(':')) {
      params[pp.slice(1)] = decodeURIComponent(actual);
    } else if (pp !== actual) {
      return null;
    }
  }
  return params;
}
