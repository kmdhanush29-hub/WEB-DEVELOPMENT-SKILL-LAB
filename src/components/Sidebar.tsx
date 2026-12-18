import {
  BarChart3,
  Building2,
  ClipboardList,
  LayoutDashboard,
  PlusCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { NavView } from '../types/complaint.ts';

interface SidebarProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  totalComplaints: number;
  criticalCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  roleMode: 'admin' | 'student';
  onChangeRoleMode: (role: 'admin' | 'student') => void;
}

const NAV_ITEMS: {
  id: NavView;
  label: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'submit', label: 'Submit Complaint', icon: PlusCircle },
  { id: 'complaints', label: 'All Complaints', icon: ClipboardList },
  { id: 'departments', label: 'Departments', icon: Building2, adminOnly: true },
  {
    id: 'analytics',
    label: 'Analytics & Reports',
    icon: BarChart3,
    adminOnly: true,
  },
];

export function Sidebar({
  activeView,
  onSelectView,
  totalComplaints,
  criticalCount,
  mobileOpen,
  onCloseMobile,
  roleMode,
  onChangeRoleMode,
}: SidebarProps) {
  const visibleItems = NAV_ITEMS.filter(
    (item) => roleMode === 'admin' || !item.adminOnly
  );

  const navContent = (
    <div className="flex h-full flex-col bg-[#0B1E3B] text-white">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/20 border border-blue-400/30 text-blue-300">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-semibold tracking-tight text-white truncate">
              Campus Triage
            </div>
            <div className="text-xs text-blue-200/80 truncate">
              Complaint Categorizer
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="rounded-md p-1.5 text-blue-200 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Role Context Switcher */}
      <div className="px-4 pt-4 pb-2">
        <div className="text-[11px] font-medium text-blue-200/70 mb-1.5 px-1">
          Workspace Perspective
        </div>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#07152B] p-1 border border-white/10">
          <button
            type="button"
            onClick={() => {
              onChangeRoleMode('admin');
            }}
            className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              roleMode === 'admin'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-blue-200 hover:text-white'
            }`}
          >
            Admin Ops
          </button>
          <button
            type="button"
            onClick={() => {
              onChangeRoleMode('student');
              if (
                activeView === 'departments' ||
                activeView === 'analytics'
              ) {
                onSelectView('submit');
              }
            }}
            className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              roleMode === 'student'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-blue-200 hover:text-white'
            }`}
          >
            Student View
          </button>
        </div>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-3 overflow-y-auto">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#163461] text-white border border-blue-400/25'
                  : 'text-blue-100/80 hover:bg-white/5 hover:text-white border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-blue-300' : 'text-blue-200/70'
                  }`}
                />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </span>
              {item.id === 'complaints' && (
                <span className="font-mono text-xs text-blue-200 tabular-nums">
                  {totalComplaints}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Quiet Summary Footer */}
      <div className="border-t border-white/10 p-4 text-xs text-blue-200/80">
        <div className="flex items-center justify-between py-1">
          <span>Active Critical</span>
          <span className="font-mono font-semibold text-white tabular-nums">
            {criticalCount}
          </span>
        </div>
        <div className="flex items-center justify-between py-1">
          <span>Total Tracked</span>
          <span className="font-mono font-semibold text-white tabular-nums">
            {totalComplaints}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
