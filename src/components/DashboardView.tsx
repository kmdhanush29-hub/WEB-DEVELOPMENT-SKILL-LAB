import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileWarning,
  Layers,
  Loader2,
  Sparkles,
} from 'lucide-react';
import type {
  ComplaintStatus,
  ComplaintTicket,
  DatasetScope,
  MaintenanceDepartment,
  PriorityLevel,
} from '../types/complaint.ts';
import {
  formatShortDate,
  getPriorityStyles,
  getStatusStyles,
} from '../utils/formatters.ts';
import {
  DepartmentWorkloadChart,
  PriorityDistributionChart,
  StatusDistributionChart,
} from './Charts.tsx';

interface DashboardViewProps {
  complaints: ComplaintTicket[];
  loading: boolean;
  datasetScope: DatasetScope;
  onChangeDatasetScope: (scope: DatasetScope) => void;
  onSelectTicket: (ticket: ComplaintTicket) => void;
  onNavigateToComplaints: (preset?: {
    priority?: PriorityLevel;
    status?: ComplaintStatus;
    department?: MaintenanceDepartment;
  }) => void;
  onNavigateToSubmit: () => void;
}

export function DashboardView({
  complaints,
  loading,
  datasetScope,
  onChangeDatasetScope,
  onSelectTicket,
  onNavigateToComplaints,
  onNavigateToSubmit,
}: DashboardViewProps) {
  const totalCount = complaints.length;
  const pendingCount = complaints.filter(
    (c) => c.status === 'Submitted' || c.status === 'Assigned'
  ).length;
  const inProgressCount = complaints.filter(
    (c) => c.status === 'In Progress'
  ).length;
  const resolvedCount = complaints.filter(
    (c) => c.status === 'Resolved'
  ).length;
  const criticalCount = complaints.filter(
    (c) => c.priority === 'Critical' && c.status !== 'Resolved'
  ).length;

  const manualReviewCount = complaints.filter(
    (c) => c.aiAnalysis?.needsManualReview && c.status !== 'Resolved'
  ).length;
  const duplicateFlaggedCount = complaints.filter(
    (c) => c.aiAnalysis?.isPotentialDuplicate && c.status !== 'Resolved'
  ).length;

  const recentTickets = [...complaints]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 7);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
        <div className="flex h-64 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-blue-600" />
          Loading campus maintenance records...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Scope Notice Bar (Mobile scope selector + Demo separation clarity) */}
      <div className="flex flex-col gap-3 rounded-xl border border-blue-200/80 bg-blue-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 text-xs text-[#0B1E3B]">
          <Sparkles className="h-4 w-4 shrink-0 text-blue-600" />
          <span>
            {datasetScope === 'all' &&
              'Viewing combined live submissions and sample demo complaints. Filter by Real Only to isolate live student tickets.'}
            {datasetScope === 'real' &&
              'Viewing real student and faculty submissions only (demo samples excluded).'}
            {datasetScope === 'demo' &&
              'Viewing preloaded sample demo complaints for testing and evaluation.'}
          </span>
        </div>
        <div className="flex items-center gap-1 sm:hidden">
          {(['all', 'real', 'demo'] as const).map((scope) => (
            <button
              key={scope}
              type="button"
              onClick={() => onChangeDatasetScope(scope)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize ${
                datasetScope === scope
                  ? 'bg-[#0B1E3B] text-white'
                  : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              {scope}
            </button>
          ))}
        </div>
      </div>

      {/* 5 Primary KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Complaints</span>
            <Layers className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-3 font-mono text-3xl font-semibold text-[#0B1E3B] tabular-nums">
            {totalCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            All categorized tickets
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigateToComplaints({ status: 'Submitted' })}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/30"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pending Complaints</span>
            <Clock className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-3 font-mono text-3xl font-semibold text-[#0B1E3B] tabular-nums">
            {pendingCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Submitted &amp; Assigned queue
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateToComplaints({ status: 'In Progress' })}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/30"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>In Progress</span>
            <Loader2 className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-3 font-mono text-3xl font-semibold text-[#0B1E3B] tabular-nums">
            {inProgressCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Active maintenance work
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateToComplaints({ status: 'Resolved' })}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/30"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Resolved</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-3 font-mono text-3xl font-semibold text-[#0B1E3B] tabular-nums">
            {resolvedCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {totalCount > 0
              ? `${Math.round((resolvedCount / totalCount) * 100)}% completion rate`
              : 'No tickets yet'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateToComplaints({ priority: 'Critical' })}
          className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-red-300 hover:bg-red-50/30"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Critical Priority</span>
            <AlertTriangle className="h-4 w-4 text-red-600" />
          </div>
          <div className="mt-3 font-mono text-3xl font-semibold text-red-700 tabular-nums">
            {criticalCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Open urgent escalations
          </div>
        </button>
      </section>

      {/* AI Triage Alerts Strip (only shown when real flags exist) */}
      {(manualReviewCount > 0 || duplicateFlaggedCount > 0) && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50/70 px-5 py-3.5 text-xs text-amber-950">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5 font-semibold">
              <FileWarning className="h-4 w-4 text-amber-700" />
              AI Intelligence Attention:
            </span>
            {manualReviewCount > 0 && (
              <span className="tabular-nums">
                {manualReviewCount} ticket(s) flagged for manual review due to
                limited details
              </span>
            )}
            {duplicateFlaggedCount > 0 && (
              <span className="tabular-nums">
                {duplicateFlaggedCount} potential duplicate ticket(s) detected
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigateToComplaints()}
            className="inline-flex items-center gap-1 font-semibold text-amber-900 hover:underline whitespace-nowrap"
          >
            Review Queue <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      )}

      {/* Charts Row: Priority + Status */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0B1E3B]">
                Priority Distribution
              </h2>
              <p className="text-xs text-slate-500">
                Click any tier to filter matching tickets
              </p>
            </div>
          </div>
          <PriorityDistributionChart
            complaints={complaints}
            onSelectPriority={(priority) =>
              onNavigateToComplaints({ priority })
            }
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0B1E3B]">
                Complaint Status Pipeline
              </h2>
              <p className="text-xs text-slate-500">
                Real-time breakdown across workflow stages
              </p>
            </div>
          </div>
          <StatusDistributionChart
            complaints={complaints}
            onSelectStatus={(status) => onNavigateToComplaints({ status })}
          />
        </div>
      </section>

      {/* Department-Wise Chart */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B1E3B]">
              Department-Wise Complaint Distribution
            </h2>
            <p className="text-xs text-slate-500">
              AI-routed and manually assigned workload per maintenance unit
            </p>
          </div>
        </div>
        <DepartmentWorkloadChart
          complaints={complaints}
          onSelectDepartment={(department) =>
            onNavigateToComplaints({ department })
          }
        />
      </section>

      {/* Recent Complaints Table */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B1E3B]">
              Recent Complaints
            </h2>
            <p className="text-xs text-slate-500">
              Latest submissions with AI urgency score and department routing
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateToComplaints()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap"
          >
            View All Complaints
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentTickets.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              No complaints found in this view.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Submit a new maintenance complaint or switch the dataset scope to
              include demo samples.
            </p>
            <button
              type="button"
              onClick={onNavigateToSubmit}
              className="mt-4 rounded-lg bg-[#0B1E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Submit First Complaint
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="px-6 py-3">Ticket ID</th>
                  <th className="px-4 py-3">Complaint &amp; Location</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3 text-right">Urgency</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentTickets.map((ticket) => {
                  const pStyle = getPriorityStyles(ticket.priority);
                  const sStyle = getStatusStyles(ticket.status);
                  return (
                    <tr
                      key={ticket.ticketId}
                      onClick={() => onSelectTicket(ticket)}
                      className="cursor-pointer transition-colors hover:bg-blue-50/40"
                    >
                      <td className="px-6 py-3.5 align-top whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-[#0B1E3B] tabular-nums">
                          {ticket.ticketId}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          {ticket.isDemo ? 'Demo Sample' : 'Live Ticket'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top max-w-xs">
                        <div className="font-medium text-slate-900 truncate">
                          {ticket.title}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 truncate">
                          <span>{ticket.location}</span>
                          <span aria-hidden="true">·</span>
                          <span>{ticket.category}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs text-slate-700 whitespace-nowrap">
                        {ticket.assignedDepartment}
                      </td>
                      <td className="px-4 py-3.5 align-top text-right font-mono text-xs font-semibold text-[#0B1E3B] tabular-nums whitespace-nowrap">
                        {ticket.urgencyScore}/10
                      </td>
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-xs font-medium ${pStyle.bg} ${pStyle.text} ${pStyle.border}`}
                        >
                          {ticket.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-xs font-medium ${sStyle.bg} ${sStyle.text} ${sStyle.border}`}
                        >
                          {ticket.status}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 align-top text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatShortDate(ticket.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
