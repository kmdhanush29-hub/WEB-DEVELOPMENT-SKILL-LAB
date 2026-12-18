import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, Menu, Plus } from 'lucide-react';
import type {
  AppNotification,
  DatasetScope,
  NavView,
} from '../types/complaint.ts';
import { formatShortDate } from '../utils/formatters.ts';

interface HeaderBarProps {
  activeView: NavView;
  datasetScope: DatasetScope;
  onChangeDatasetScope: (scope: DatasetScope) => void;
  notifications: AppNotification[];
  onMarkAllRead: () => void;
  onSelectNotification: (notification: AppNotification) => void;
  onOpenSubmit: () => void;
  onOpenMobileNav: () => void;
  countsByScope: { all: number; real: number; demo: number };
}

const VIEW_TITLES: Record<NavView, { section: string; page: string }> = {
  dashboard: { section: 'Operations', page: 'Dashboard Overview' },
  submit: { section: 'Intake', page: 'Submit Complaint' },
  complaints: { section: 'Tickets', page: 'All Complaints' },
  departments: { section: 'Routing', page: 'Department Management' },
  analytics: { section: 'Insights', page: 'Analytics & Reports' },
};

export function HeaderBar({
  activeView,
  datasetScope,
  onChangeDatasetScope,
  notifications,
  onMarkAllRead,
  onSelectNotification,
  onOpenSubmit,
  onOpenMobileNav,
  countsByScope,
}: HeaderBarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const unreadCount = notifications.filter((n) => !n.read).length;
  const crumb = VIEW_TITLES[activeView];

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node)
      ) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [notifOpen]);

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Mobile toggle + Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span>Campus Complaint Ticket Categorizer</span>
              <span aria-hidden="true">/</span>
              <span className="truncate">{crumb.section}</span>
            </div>
            <h1 className="font-display text-lg font-semibold text-[#0B1E3B] truncate">
              {crumb.page}
            </h1>
          </div>
        </div>

        {/* Zone 2 & 3: Dataset scope filter + Notifications + Primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Dataset Separation Control */}
          <div
            role="group"
            aria-label="Filter between real complaints and demo samples"
            className="hidden sm:flex items-center gap-1 rounded-lg bg-slate-100 p-1 border border-slate-200/80"
          >
            {(
              [
                { id: 'all', label: `All (${countsByScope.all})` },
                { id: 'real', label: `Real (${countsByScope.real})` },
                { id: 'demo', label: `Demo (${countsByScope.demo})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeDatasetScope(tab.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  datasetScope === tab.id
                    ? 'bg-white text-[#0B1E3B] shadow-xs border border-slate-200/60'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Notifications Bell */}
          <div className="relative" ref={popoverRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="View notifications"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-md bg-blue-600 px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-lg z-40">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <div>
                    <div className="text-sm font-semibold text-[#0B1E3B]">
                      Notifications
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {unreadCount} unread updates
                    </div>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800 whitespace-nowrap"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-slate-500">
                      No notifications yet. Events appear when tickets are
                      submitted, assigned, or resolved.
                    </div>
                  ) : (
                    notifications.slice(0, 15).map((notif) => (
                      <button
                        key={notif.id}
                        type="button"
                        onClick={() => {
                          onSelectNotification(notif);
                          setNotifOpen(false);
                        }}
                        className={`block w-full px-4 py-3 text-left transition-colors hover:bg-blue-50/50 ${
                          notif.read ? 'bg-white' : 'bg-blue-50/35'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#0B1E3B] truncate">
                            {notif.title}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                            {formatShortDate(notif.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">
                          {notif.message}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Primary Action */}
          {activeView !== 'submit' && (
            <button
              type="button"
              onClick={onOpenSubmit}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0B1E3B] px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              New Complaint
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
