'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

const navItems = [
  { href: '/dashboard', label: 'Overview', icon: '🏠' },
  { href: '/dashboard/appointments', label: 'Appointments', icon: '📅' },
  { href: '/dashboard/schedule', label: 'Schedule', icon: '⏰' },
  { href: '/dashboard/patients', label: 'Patients', icon: '👤' },
  { href: '/dashboard/prescriptions', label: 'Prescriptions', icon: '📄' },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { accessToken, user, loading, logout } = useAuth();

  useEffect(() => {
    if (!loading && !accessToken) {
      router.replace('/login');
    }
  }, [accessToken, loading, router]);

  if (loading || !accessToken) {
    return (
      <div className="dashboard-shell">
        <aside className="dashboard-shell__sidebar">
          <div className="skeleton" style={{ height: '2rem', width: '80%', marginBottom: '1rem' }} />
          <div className="skeleton" style={{ height: '1.5rem', width: '60%', marginBottom: '2rem' }} />
          <div className="sidebar-nav">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="skeleton" style={{ height: '3rem', borderRadius: '18px', marginBottom: '0.5rem' }} />
            ))}
          </div>
          <div className="sidebar-footer" style={{ marginTop: 'auto' }}>
            <div className="skeleton" style={{ height: '1.2rem', width: '70%', marginBottom: '0.4rem' }} />
            <div className="skeleton" style={{ height: '1rem', width: '50%' }} />
          </div>
        </aside>
        <main className="dashboard-shell__content">
          <div className="skeleton" style={{ height: '4rem', width: '40%', marginBottom: '2rem' }} />
          <div className="dashboard-grid">
            <div className="skeleton" style={{ height: '300px', borderRadius: '28px' }} />
            <div className="skeleton" style={{ height: '300px', borderRadius: '28px' }} />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-shell__sidebar">
        <div>
          <p className="eyebrow">EasyDev Health</p>
          <h2 className="sidebar-title">Doctor Console</h2>
          <p className="muted">Single-doctor booking and queue management.</p>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link key={item.href} href={item.href} className={active ? 'nav-link nav-link--active' : 'nav-link'}>
                <span style={{ marginRight: '0.75rem', fontSize: '1.2rem' }}>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div>
            <p className="sidebar-user">{user?.displayName ?? user?.firstName ?? user?.email}</p>
            <p className="muted">{user?.email}</p>
          </div>
          <button type="button" className="button button--ghost" onClick={logout}>
            Log out
          </button>
        </div>
      </aside>

      <main className="dashboard-shell__content">{children}</main>
    </div>
  );
}