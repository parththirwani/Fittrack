'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useFitTrackStore } from '@/store/fittrack';

const TABS = [
  { href: '/', label: 'Diary', icon: '📓' },
  { href: '/workout-builder', label: 'Workouts', icon: '🏋️' },
  { href: '/progress', label: 'Progress', icon: '📈' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const initialize = useFitTrackStore((s) => s.initialize);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => { initialize(); }, [initialize]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh' }}>
      <main style={{ flex: 1 }}>{children}</main>
      <nav style={{ position: 'fixed', bottom: 0, left: 0, right: 0, height: 'calc(var(--nav-height) + var(--safe-bottom))', background: 'var(--bg-surface)', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'flex-start', paddingTop: '6px', zIndex: 100 }}>
        {TABS.map((tab) => {
          const isActive = tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);
          return (
            <button key={tab.href} onClick={() => router.push(tab.href)} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', padding: '8px 0', color: isActive ? 'var(--accent)' : 'var(--text-muted)', transition: 'color 0.15s', fontSize: '1.375rem', lineHeight: 1 }}>
              <span style={{ fontSize: '1.25rem' }}>{tab.icon}</span>
              <span style={{ fontSize: '0.6875rem', fontWeight: isActive ? 600 : 400, letterSpacing: '0.02em' }}>{tab.label}</span>
              {isActive && <span style={{ position: 'absolute', bottom: 'calc(var(--safe-bottom) + var(--nav-height) - 2px)', width: '20px', height: '2px', background: 'var(--accent)', borderRadius: '99px' }} />}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
