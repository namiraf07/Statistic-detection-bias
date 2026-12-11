import React, { useState } from 'react';
import { NotificationItem, ProjectSummary, ScreenRoute, UserPersona } from '../types';
import { SeverityBadge } from './SeverityBadge';

interface AppShellProps {
  activeRoute: ScreenRoute;
  onNavigate: (route: ScreenRoute) => void;
  user: UserPersona;
  onSignOut: () => void;
  openFindingsBadgeCount: number;
  projects: ProjectSummary[];
  activeProjectId: string;
  onSelectProject: (projectId: string) => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onClickNotification: (item: NotificationItem) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ route: ScreenRoute; label: string; icon: string }> = [
  { route: 'overview', label: 'Overview', icon: 'dashboard' },
  { route: 'add-data', label: '1. Add Data', icon: 'dataset' },
  { route: 'pick-sample', label: '2. Pick Sample', icon: 'science' },
  { route: 'check-bias', label: '3. Check Bias', icon: 'analytics' },
  { route: 'make-graph', label: '4. Make Graph', icon: 'bar_chart' },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeRoute,
  onNavigate,
  user,
  onSignOut,
  openFindingsBadgeCount,
  projects,
  activeProjectId,
  onSelectProject,
  notifications,
  onMarkAllRead,
  onClickNotification,
  children,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Persistent Frosted Glass Sidebar */}
      <aside className="w-full lg:w-64 lg:shrink-0 bg-light-surface-container-lowest/75 backdrop-blur-xl border-b lg:border-b-0 lg:border-r border-light-outline-variant/60 flex flex-col justify-between">
        <div className="p-6 flex flex-col gap-6">
          {/* Brand Mark */}
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="flex items-center gap-3 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-DEFAULT"
          >
            <div className="w-10 h-10 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shadow-sm shrink-0">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                balance
              </span>
            </div>
            <div>
              <p className="font-headline text-title-lg text-light-on-surface leading-tight">SamaGuard AI</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">Fairness Assurance</p>
            </div>
          </button>

          {/* Primary Navigation */}
          <nav aria-label="Primary navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  aria-current={isActive ? 'page' : undefined}
                  className={
                    isActive
                      ? 'flex items-center justify-between px-3 py-2.5 rounded-DEFAULT bg-light-primary text-light-on-primary shadow-sm text-left transition-colors duration-state-change'
                      : 'flex items-center justify-between px-3 py-2.5 rounded-DEFAULT text-light-on-surface-variant hover:bg-light-surface-container-low/80 hover:text-light-on-surface text-left transition-colors duration-state-change'
                  }
                >
                  <span className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="font-label text-label-lg whitespace-nowrap">{item.label}</span>
                  </span>
                  {item.route === 'check-bias' && (
                    <span
                      role="status"
                      className={`inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full bg-light-primary text-light-on-primary font-mono tabular-nums ${
                        isActive ? 'border border-light-on-primary/30' : ''
                      }`}
                    >
                      <span className="text-label-sm">{openFindingsBadgeCount}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Privacy & Rules */}
          <div className="pt-4 border-t border-light-outline-variant/50 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => onNavigate('privacy-rules')}
              aria-current={activeRoute === 'privacy-rules' ? 'page' : undefined}
              className={
                activeRoute === 'privacy-rules'
                  ? 'flex items-center gap-3 px-3 py-2 rounded-DEFAULT bg-light-primary text-light-on-primary shadow-sm text-left transition-colors duration-state-change'
                  : 'flex items-center gap-3 px-3 py-2 rounded-DEFAULT text-light-on-surface-variant hover:bg-light-surface-container-low/80 hover:text-light-on-surface text-left transition-colors duration-state-change'
              }
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                verified_user
              </span>
              <span className="font-label text-label-lg whitespace-nowrap">Privacy &amp; Rules</span>
            </button>
          </div>
        </div>

        {/* Active Persona Footer */}
        <div className="p-4 m-4 rounded-md bg-light-surface-container-low/70 border border-light-outline-variant/50 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center font-label text-label-lg shrink-0">
              {user.initials}
            </div>
            <div className="min-w-0">
              <p className="font-label text-label-lg text-light-on-surface truncate">{user.name}</p>
              <p className="font-body text-body-sm text-light-on-surface-variant truncate">{user.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            title="Switch account or sign out"
            aria-label="Switch account or sign out"
            className="p-1.5 rounded-sm text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              logout
            </span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Frosted Top Bar */}
        <header className="sticky top-0 z-20 min-h-16 px-4 sm:px-6 lg:px-8 py-2 bg-light-surface-container-lowest/80 backdrop-blur-xl border-b border-light-outline-variant/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-secondary-container/80 text-light-on-secondary-container font-label text-label-sm shrink-0 whitespace-nowrap">
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                account_balance
              </span>
              <span>Simedar Bank</span>
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-label-sm whitespace-nowrap">
              <span>Practice Mode</span>
            </span>
            <select
              aria-label="Active project"
              value={activeProjectId}
              onChange={(e) => onSelectProject(e.target.value)}
              className="hidden sm:inline-block rounded-DEFAULT border border-light-outline-variant/60 bg-light-surface-container-lowest/90 font-mono text-mono-sm text-light-on-surface px-2.5 py-1 focus:border-light-primary focus:outline-none max-w-[180px] truncate"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id} ({p.modelVersion})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 shrink-0 relative">
            <span className="hidden sm:inline-block font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
              11 Dec 2026 · 10:51 MYT
            </span>
            <button
              type="button"
              onClick={() => setShowNotifications((prev) => !prev)}
              aria-label={`Notifications (${unreadCount} unread)`}
              aria-expanded={showNotifications}
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-DEFAULT bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/60 text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change shrink-0"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                notifications
              </span>
              {unreadCount > 0 && (
                <span
                  role="status"
                  aria-label={`${unreadCount} unread notifications`}
                  className="absolute top-2 right-2 inline-block w-2.5 h-2.5 rounded-full bg-light-tertiary"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('add-data')}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-DEFAULT bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change shrink-0 whitespace-nowrap"
            >
              <span className="font-label text-label-lg">New Check</span>
            </button>

            {/* Notifications Popover */}
            {showNotifications && (
              <div
                role="dialog"
                aria-label="Workspace notifications"
                className="absolute right-0 top-12 w-80 sm:w-96 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/80 shadow-lg p-4 flex flex-col gap-3 z-30"
              >
                <div className="flex items-center justify-between border-b border-light-outline-variant/40 pb-2">
                  <span className="font-title text-title-md text-light-on-surface">
                    Notifications ({unreadCount} unread)
                  </span>
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="font-label text-label-sm text-light-primary hover:underline"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        onClickNotification(n);
                        setShowNotifications(false);
                      }}
                      className={`text-left p-2.5 rounded-DEFAULT border transition-colors duration-state-change flex flex-col gap-1 ${
                        n.unread
                          ? 'bg-light-surface-container-low/90 border-light-primary/30'
                          : 'bg-light-surface-container-lowest border-light-outline-variant/40 opacity-80'
                      } hover:bg-light-surface-container`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <SeverityBadge severity={n.severity} />
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">{n.time}</span>
                      </div>
                      <p className="font-label text-label-lg text-light-on-surface">{n.title}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">{n.detail}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-6 lg:p-8 max-w-[1440px] w-full mx-auto flex flex-col gap-6">{children}</main>
      </div>
    </div>
  );
};
