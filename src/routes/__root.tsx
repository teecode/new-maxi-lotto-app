import { lazy, Suspense, useEffect } from 'react'
import { Outlet, createRootRouteWithContext } from '@tanstack/react-router'
import useAuthStore from '@/store/authStore';
import MobileBottomNav from '@/components/layouts/mobile-bottom-nav'
import type { AuthContext } from '@/store/authStore';
import { SeoManager } from '@/components/seo-manager';
import NotFound from '@/components/not-found';

// Loaded after the page itself: it brings socket.io and framer-motion, and it only
// matters once a live draw starts.
const LiveDrawOverlay = lazy(() =>
  import('@/components/LiveDrawOverlay').then((m) => ({ default: m.LiveDrawOverlay })),
);

type RouterContext = {
  auth: AuthContext;
};

const RootComponent = () => {
  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const searchParams = new URLSearchParams(window.location.search);
    const remoteToken = hashParams.get('remoteToken') || searchParams.get('remoteToken');

    if (remoteToken) {
      useAuthStore.getState().setAccessToken(remoteToken);

      hashParams.delete('remoteToken');
      searchParams.delete('remoteToken');
      const query = searchParams.toString();
      const hash = hashParams.toString();
      const newUrl = window.location.pathname + (query ? '?' + query : '') + (hash ? '#' + hash : '');
      window.history.replaceState({}, '', newUrl);

      // Reload to fetch the new user details cleanly without leaving token in URL
      window.location.reload();
    }
  }, []);

  return (
    <>
      <SeoManager />
      <Outlet />
      <MobileBottomNav />
      <Suspense fallback={null}>
        <LiveDrawOverlay />
      </Suspense>
    </>
  );
};

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootComponent,
  notFoundComponent: NotFound,
})
