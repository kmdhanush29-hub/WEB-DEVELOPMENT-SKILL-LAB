import {
  AlertTriangle,
  Eye,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  MAINTENANCE_DEPARTMENTS,
  PRIORITY_LEVELS,
} from '../constants/campusData.ts';
import type {
  ComplaintCategory,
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

export interface ComplaintFilters {
  search: string;
  category: ComplaintCategory | 'All';
  department: MaintenanceDepartment | 'All';
  priority: PriorityLevel | 'All';
  status: ComplaintStatus | 'All';
}

interface AllComplaintsViewProps {
  complaints: ComplaintTicket[];
  filters: ComplaintFilters;
  onChangeFilters: (next: ComplaintFilters) => void;
  datasetScope: DatasetScope;
  onChangeDatasetScope: (scope: DatasetScope) => void;
  onSelectTicket: (ticket: ComplaintTicket) => void;
  onResetDemo: () => void;
  onClearDemo: () => void;
  hasDemoTickets: boolean;
  onNavigateToSubmit: () => void;
}

export function AllComplaintsView({
  complaints,
  filters,
  onChangeFilters,
  datasetScope,
  onChangeDatasetScope,
  onSelectTicket,
  onResetDemo,
  onClearDemo,
  hasDemoTickets,
  onNavigateToSubmit,
}: AllComplaintsViewProps) {
  const filtered = complaints.filter((ticket) => {
    if (filters.category !== 'All' && ticket.category !== filters.category)
      return false;
    if (
      filters.department !== 'All' &&
      ticket.assignedDepartment !== filters.department
    )
      return false;
    if (filters.priority !== 'All' && ticket.priority !== filters.priority)
      return false;
    if (filters.status !== 'All' && ticket.status !== filters.status)
      return false;

    const q = filters.search.trim().toLowerCase();
    if (q) {
      const hay = [
        ticket.ticketId,
        ticket.title,
        ticket.studentName,
        ticket.studentId,
        ticket.location,
        ticket.category,
        ticket.assignedDepartment,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const hasActiveFilters =
    filters.search !== '' ||
    filters.category !== 'All' ||
    filters.department !== 'All' ||
    filters.priority !== 'All' ||
    filters.status !== 'All';

  const clearFilters = () =>
    onChangeFilters({
      search: '',
      category: 'All',
      department: 'All',
      priority: 'All',
      status: 'All',
    });

  return (
    <div className="space-y-5">
      {/* Search & Filters Panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-xl">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={filters.search}
              onChange={(e) =>
                onChangeFilters({ ...filters, search: e.target.value })
              }
              placeholder="Search by Ticket ID (e.g. CMP-2026-1008), title, student, or building..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Dataset Separation */}
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 border border-slate-200/70">
              {(['all', 'real', 'demo'] as const).map((scope) => (
                <button
                  key={scope}
                  type="button"
                  onClick={() => onChangeDatasetScope(scope)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                    datasetScope === scope
                      ? 'bg-white text-[#0B1E3B] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {scope === 'all'
                    ? 'All Tickets'
                    : scope === 'real'
                      ? 'Real Only'
                      : 'Demo Only'}
                </button>
              ))}
            </div>

            {hasDemoTickets ? (
              <button
                type="button"
                onClick={onClearDemo}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5 text-slate-500" />
                Clear Demo Samples
              </button>
            ) : (
              <button
                type="button"
                onClick={onResetDemo}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800 hover:bg-blue-100 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore Demo Samples
              </button>
            )}
          </div>
        </div>

        {/* 4 Dropdown Filters */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            aria-label="Filter by category"
            value={filters.category}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                category: e.target.value as ComplaintCategory | 'All',
              })
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="All">All Categories</option>
            {COMPLAINT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by department"
            value={filters.department}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                department: e.target.value as MaintenanceDepartment | 'All',
              })
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="All">All Departments</option>
            {MAINTENANCE_DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                priority: e.target.value as PriorityLevel | 'All',
              })
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="All">All Priorities</option>
            {PRIORITY_LEVELS.map((p) => (
              <option key={p} value={p}>
                {p} Priority
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                status: e.target.value as ComplaintStatus | 'All',
              })
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="tabular-nums">
            Showing <strong className="text-slate-900">{filtered.length}</strong>{' '}
            of <strong className="text-slate-900">{complaints.length}</strong>{' '}
            complaints
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="font-semibold text-blue-700 hover:underline"
            >
              Reset all filters
            </button>
          )}
        </div>
      </div>

      {/* Table / Empty State */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <p className="text-sm font-semibold text-[#0B1E3B]">
              No matching complaints found
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500">
              {hasActiveFilters
                ? 'Adjust your search term or clear active category, department, priority, or status filters.'
                : 'No complaints exist in the selected dataset yet.'}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                onClick={onNavigateToSubmit}
                className="rounded-lg bg-[#0B1E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Submit New Complaint
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3.5">Ticket ID</th>
                  <th className="px-4 py-3.5">Title &amp; Reporter</th>
                  <th className="px-4 py-3.5">Category &amp; Dept</th>
                  <th className="px-4 py-3.5 text-right">Urgency</th>
                  <th className="px-4 py-3.5">Priority</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Created</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((ticket) => {
                  const pStyle = getPriorityStyles(ticket.priority);
                  const sStyle = getStatusStyles(ticket.status);
                  const hasFlag =
                    ticket.aiAnalysis?.needsManualReview ||
                    ticket.aiAnalysis?.isPotentialDuplicate;
                  return (
                    <tr
                      key={ticket.ticketId}
                      onClick={() => onSelectTicket(ticket)}
                      className="cursor-pointer transition-colors hover:bg-blue-50/40"
                    >
                      <td className="px-5 py-3.5 align-top whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-[#0B1E3B] tabular-nums">
                          <span>{ticket.ticketId}</span>
                          {hasFlag && (
                            <AlertTriangle
                              aria-label="Flagged by AI for review or duplicate"
                              className="h-3.5 w-3.5 text-amber-600"
                            />
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          {ticket.isDemo ? 'Demo Sample' : 'Live Ticket'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top max-w-xs">
                        <div className="font-medium text-slate-900 truncate">
                          {ticket.title}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 truncate">
                          {ticket.studentName} · {ticket.location}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="text-xs font-medium text-slate-800 whitespace-nowrap">
                          {ticket.assignedDepartment}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 whitespace-nowrap">
                          {ticket.category}
                          {ticket.manuallyReassigned && ' · Manual'}
                        </div>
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
                      <td className="px-4 py-3.5 align-top font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatShortDate(ticket.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 align-top text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectTicket(ticket);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#0B1E3B] hover:border-blue-300 hover:bg-blue-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Manage
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
