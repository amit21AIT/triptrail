import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { trackedActions, type ProductEvent, type TrackedAction, type TrackedFeature } from '../../server/src/analytics';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/apiClient';

const features: Record<string, TrackedFeature> = {
  plan: 'planner', itinerary: 'itinerary', expenses: 'expenses', memories: 'memories',
  myatlas: 'atlas', roammap: 'atlas', contact: 'feedback',
};

export function ProductAnalytics() {
  const { currentUser } = useAuth();
  const { pathname } = useLocation();
  const root = pathname.split('/')[1];
  const feature = pathname === '/' ? 'home' : Object.hasOwn(features, root) ? features[root] : undefined;
  const account = currentUser && currentUser.email.toLowerCase() !== 'demo@roamcanvas.app'
    ? currentUser.id : undefined;
  const queue = useRef<ProductEvent[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    return () => {
      clearTimeout(timer.current);
      timer.current = undefined;
      queue.current = [];
    };
  }, [account]);

  useEffect(() => {
    if (!import.meta.env.PROD || !account || !feature) return;
    function flush() {
      clearTimeout(timer.current);
      timer.current = undefined;
      const events = queue.current.splice(0, 20);
      if (events.length) void api.recordAnalytics(events);
    }
    function enqueue(kind: ProductEvent['kind'], action?: TrackedAction) {
      if (!feature || document.visibilityState !== 'visible' || !globalThis.crypto?.randomUUID) return;
      queue.current.push({ id: crypto.randomUUID(), feature, kind, action });
      if (queue.current.length >= 20) flush();
      else timer.current ??= setTimeout(flush, 5_000);
    }
    const view = setTimeout(() => enqueue('view'), 0);
    const heartbeat = setInterval(() => enqueue('heartbeat'), 120_000);
    function onClick(event: MouseEvent) {
      const element = event.target instanceof Element ? event.target.closest('[data-triptrail-action]') : null;
      const action = element?.getAttribute('data-triptrail-action') as TrackedAction | null;
      if (action && Object.hasOwn(trackedActions, action) && trackedActions[action] === feature) enqueue('click', action);
    }
    function visibility() {
      if (document.visibilityState !== 'visible') flush();
    }
    document.addEventListener('click', onClick, true);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', flush);
    return () => {
      clearTimeout(view);
      clearInterval(heartbeat);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', flush);
    };
  }, [account, feature, pathname]);

  return null;
}
