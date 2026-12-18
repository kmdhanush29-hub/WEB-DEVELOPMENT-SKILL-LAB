import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Bell, CheckCircle2, RefreshCw, X } from 'lucide-react';
import {
  AllComplaintsView,
  type ComplaintFilters,
} from './components/AllComplaintsView.tsx';
import { AnalyticsView } from './components/AnalyticsView.tsx';
import { ComplaintDetailDrawer } from './components/ComplaintDetailDrawer.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { DepartmentsView } from './components/DepartmentsView.tsx';
import { HeaderBar } from './components/HeaderBar.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { SubmitComplaintView } from './components/SubmitComplaintView.tsx';
import type {
  AppNotification,
  ComplaintStatus,
  ComplaintTicket,
  DatasetScope,
  MaintenanceDepartment,
  NavView,
  PriorityLevel,
} from './types/complaint.ts';

interface ToastBanner {
  id: string;
  title: string;
  message: string;
  ticketId?: string;
}

const DEFAULT_FILTERS: ComplaintFilters = {
  search: '',
  category: 'All',
  department: 'All',
  priority: 'All',
  status: 'All',
};

export default function App() {
  const [complaints, setComplaints] = useState<ComplaintTicket[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [datasetScope, setDatasetScope] = useState<DatasetScope>('all');
  const [roleMode, setRoleMode] = useState<'admin' | 'student'>('admin');
  const [filters, setFilters] = useState<ComplaintFilters>(DEFAULT_FILTERS);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastBanner[]>([]);

  const pushToast = useCallback(
    (title: string, message: string, ticketId?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [{ id, title, message, ticketId }, ...prev].slice(0, 3));
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 6000);
    },
    []
  );

  const fetchInitialData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/complaints');
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load campus complaints.');
      }
      setComplaints(data.complaints || []);
      setNotifications(data.notifications || []);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Unable to reach Campus Triage server.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchInitialData();
  }, [fetchInitialData]);

  const countsByScope = useMemo(() => {
    const real = complaints.filter((c) => !c.isDemo).length;
    const demo = complaints.filter((c) => c.isDemo).length;
    return { all: complaints.length, real, demo };
  }, [complaints]);

  const scopedComplaints = useMemo(() => {
    if (datasetScope === 'real') return complaints.filter((c) => !c.isDemo);
    if (datasetScope === 'demo') return complaints.filter((c) => c.isDemo);
    return complaints;
  }, [complaints, datasetScope]);

  const selectedTicket = useMemo(
    () => complaints.find((c) => c.ticketId === selectedTicketId) || null,
    [complaints, selectedTicketId]
  );

  const criticalOpenCount = useMemo(
    () =>
      scopedComplaints.filter(
        (c) => c.priority === 'Critical' && c.status !== 'Resolved'
      ).length,
    [scopedComplaints]
  );

  const handleComplaintCreated = (ticket: ComplaintTicket) => {
    setComplaints((prev) => [ticket, ...prev]);
    if (datasetScope === 'demo') {
      setDatasetScope('all');
    }
    void fetch('/api/complaints')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.notifications)) {
          setNotifications(d.notifications);
        }
      })
      .catch(() => {});

    pushToast(
      `Ticket ${ticket.ticketId} Created`,
      `Categorized as ${ticket.category} · Assigned to ${ticket.assignedDepartment} (${ticket.urgencyScore}/10).`,
      ticket.ticketId
    );
  };

  const handleUpdateTicket = async (
    ticketId: string,
    updates: {
      status?: ComplaintStatus;
      assignedDepartment?: MaintenanceDepartment;
      adminRemarks?: string;
      resolutionDetails?: string;
    }
  ) => {
    const res = await fetch(`/api/complaints/${encodeURIComponent(ticketId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not update ticket.');
    }
    const updatedTicket: ComplaintTicket = data.complaint;
    setComplaints((prev) =>
      prev.map((c) => (c.ticketId === ticketId ? updatedTicket : c))
    );
    if (Array.isArray(data.notifications)) {
      setNotifications(data.notifications);
    }
    if (
      Array.isArray(data.newNotifications) &&
      data.newNotifications.length > 0
    ) {
      for (const notif of data.newNotifications as AppNotification[]) {
        pushToast(notif.title, notif.message, notif.ticketId);
      }
    } else {
      pushToast(
        'Ticket Updated',
        `Saved updates for ${updatedTicket.ticketId}.`,
        updatedTicket.ticketId
      );
    }
  };

  const handleReanalyzeTicket = async (ticketId: string) => {
    const res = await fetch(
      `/api/complaints/${encodeURIComponent(ticketId)}/reanalyze`,
      { method: 'POST' }
    );
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Re-analysis failed.');
    }
    const updatedTicket: ComplaintTicket = data.complaint;
    setComplaints((prev) =>
      prev.map((c) => (c.ticketId === ticketId ? updatedTicket : c))
    );
    pushToast(
      'AI Analysis Updated',
      `${updatedTicket.ticketId} scored ${updatedTicket.urgencyScore}/10 (${updatedTicket.priority}).`,
      updatedTicket.ticketId
    );
  };

  const handleDeleteTicket = async (ticketId: string) => {
    const res = await fetch(`/api/complaints/${encodeURIComponent(ticketId)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not delete ticket.');
    }
    setComplaints(data.complaints || []);
    pushToast('Ticket Removed', `Complaint ${ticketId} was deleted.`);
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await fetch('/api/notifications/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true }),
      });
    } catch {
      // Non-blocking sync
    }
  };

  const handleSelectNotification = async (notif: AppNotification) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
    );
    setSelectedTicketId(notif.ticketId);
    try {
      await fetch('/api/notifications/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: notif.id }),
      });
    } catch {
      // Non-blocking sync
    }
  };

  const handleResetDemo = async () => {
    try {
      const res = await fetch('/api/demo/reset', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setComplaints(data.complaints || []);
        setNotifications(data.notifications || []);
        setDatasetScope('all');
        pushToast(
          'Demo Samples Restored',
          'Sample campus complaints have been restored alongside live tickets.'
        );
      }
    } catch {
      // Ignore transient error
    }
  };

  const handleClearDemo = async () => {
    try {
      const res = await fetch('/api/demo/clear', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setComplaints(data.complaints || []);
        setNotifications(data.notifications || []);
        if (datasetScope === 'demo') setDatasetScope('all');
        pushToast(
          'Demo Samples Cleared',
          'Only real submitted complaints remain in the workspace.'
        );
      }
    } catch {
      // Ignore transient error
    }
  };

  const navigateWithPreset = (preset?: {
    priority?: PriorityLevel;
    status?: ComplaintStatus;
    department?: MaintenanceDepartment;
  }) => {
    setFilters({
      ...DEFAULT_FILTERS,
      priority: preset?.priority ?? 'All',
      status: preset?.status ?? 'All',
      department: preset?.department ?? 'All',
    });
    setActiveView('complaints');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        totalComplaints={scopedComplaints.length}
        criticalCount={criticalOpenCount}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        roleMode={roleMode}
        onChangeRoleMode={setRoleMode}
      />

      <div className="lg:pl-64 flex min-h-screen flex-col">
        <HeaderBar
          activeView={activeView}
          datasetScope={datasetScope}
          onChangeDatasetScope={setDatasetScope}
          notifications={notifications}
          onMarkAllRead={handleMarkAllRead}
          onSelectNotification={handleSelectNotification}
          onOpenSubmit={() => setActiveView('submit')}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          countsByScope={countsByScope}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1360px]">
            {loadError ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-white px-6 py-12 text-center">
                <AlertCircle className="h-8 w-8 text-red-600" />
                <h2 className="mt-3 font-display text-base font-semibold text-[#0B1E3B]">
                  Unable to Load Campus Complaint System
                </h2>
                <p className="mt-1 max-w-md text-xs text-slate-600">
                  {loadError}
                </p>
                <button
                  type="button"
                  onClick={fetchInitialData}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0B1E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry Connection
                </button>
              </div>
            ) : (
              <>
                {activeView === 'dashboard' && (
                  <DashboardView
                    complaints={scopedComplaints}
                    loading={loading}
                    datasetScope={datasetScope}
                    onChangeDatasetScope={setDatasetScope}
                    onSelectTicket={(t) => setSelectedTicketId(t.ticketId)}
                    onNavigateToComplaints={navigateWithPreset}
                    onNavigateToSubmit={() => setActiveView('submit')}
                  />
                )}

                {activeView === 'submit' && (
                  <SubmitComplaintView
                    onComplaintCreated={handleComplaintCreated}
                    onInspectTicket={(t) => setSelectedTicketId(t.ticketId)}
                  />
                )}

                {activeView === 'complaints' && (
                  <AllComplaintsView
                    complaints={scopedComplaints}
                    filters={filters}
                    onChangeFilters={setFilters}
                    datasetScope={datasetScope}
                    onChangeDatasetScope={setDatasetScope}
                    onSelectTicket={(t) => setSelectedTicketId(t.ticketId)}
                    onResetDemo={handleResetDemo}
                    onClearDemo={handleClearDemo}
                    hasDemoTickets={countsByScope.demo > 0}
                    onNavigateToSubmit={() => setActiveView('submit')}
                  />
                )}

                {activeView === 'departments' && (
                  <DepartmentsView
                    complaints={scopedComplaints}
                    onSelectTicket={(t) => setSelectedTicketId(t.ticketId)}
                    onViewDepartmentInAll={(dept) =>
                      navigateWithPreset({ department: dept })
                    }
                  />
                )}

                {activeView === 'analytics' && (
                  <AnalyticsView complaints={scopedComplaints} />
                )}
              </>
            )}
          </div>
        </main>
      </div>

      {/* Ticket Detail & Admin Management Slide-Over */}
      <ComplaintDetailDrawer
        ticket={selectedTicket}
        allTickets={complaints}
        roleMode={roleMode}
        onClose={() => setSelectedTicketId(null)}
        onUpdateTicket={handleUpdateTicket}
        onReanalyzeTicket={handleReanalyzeTicket}
        onDeleteTicket={handleDeleteTicket}
        onJumpToTicket={(id) => setSelectedTicketId(id)}
      />

      {/* Live In-App Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="flex items-start gap-3 rounded-xl border border-blue-200 bg-[#0B1E3B] p-4 text-white shadow-lg"
            >
              {toast.title.includes('Resolved') ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <Bell className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" />
              )}
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-white">
                  {toast.title}
                </div>
                <p className="mt-0.5 text-xs text-blue-100/90">
                  {toast.message}
                </p>
                {toast.ticketId && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTicketId(toast.ticketId!);
                      setToasts((prev) =>
                        prev.filter((item) => item.id !== toast.id)
                      );
                    }}
                    className="mt-1.5 text-[11px] font-semibold text-blue-300 hover:text-white underline"
                  >
                    View {toast.ticketId}
                  </button>
                )}
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() =>
                  setToasts((prev) =>
                    prev.filter((item) => item.id !== toast.id)
                  )
                }
                className="rounded p-1 text-blue-200 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
