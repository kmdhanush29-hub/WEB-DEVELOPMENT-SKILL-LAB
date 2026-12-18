import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Clock,
  Mail,
  UserCheck,
} from 'lucide-react';
import { DEPARTMENT_DIRECTORY } from '../constants/campusData.ts';
import type {
  ComplaintTicket,
  MaintenanceDepartment,
} from '../types/complaint.ts';
import {
  formatShortDate,
  getPriorityStyles,
  getStatusStyles,
} from '../utils/formatters.ts';

interface DepartmentsViewProps {
  complaints: ComplaintTicket[];
  onSelectTicket: (ticket: ComplaintTicket) => void;
  onViewDepartmentInAll: (department: MaintenanceDepartment) => void;
}

export function DepartmentsView({
  complaints,
  onSelectTicket,
  onViewDepartmentInAll,
}: DepartmentsViewProps) {
  const [selectedDept, setSelectedDept] = useState<MaintenanceDepartment>(
    DEPARTMENT_DIRECTORY[0].name
  );

  const selectedInfo =
    DEPARTMENT_DIRECTORY.find((d) => d.name === selectedDept) ||
    DEPARTMENT_DIRECTORY[0];

  const selectedQueue = complaints.filter(
    (c) => c.assignedDepartment === selectedDept
  );

  return (
    <div className="space-y-6">
      {/* Department Directory Grid */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DEPARTMENT_DIRECTORY.map((dept) => {
          const deptTickets = complaints.filter(
            (c) => c.assignedDepartment === dept.name
          );
          const openCount = deptTickets.filter(
            (c) => c.status !== 'Resolved' && c.status !== 'Rejected'
          ).length;
          const criticalCount = deptTickets.filter(
            (c) => c.priority === 'Critical' && c.status !== 'Resolved'
          ).length;
          const resolvedCount = deptTickets.filter(
            (c) => c.status === 'Resolved'
          ).length;
          const isSelected = selectedDept === dept.name;

          return (
            <button
              key={dept.code}
              type="button"
              onClick={() => setSelectedDept(dept.name)}
              className={`flex flex-col justify-between rounded-xl border p-5 text-left transition-colors ${
                isSelected
                  ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600/20'
                  : 'border-slate-200 bg-white hover:border-blue-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-blue-700">
                    {dept.code}
                  </span>
                  <span className="tabular-nums">SLA {dept.slaHours}h</span>
                </div>
                <h3 className="mt-1.5 font-display text-base font-semibold text-[#0B1E3B]">
                  {dept.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {dept.description}
                </p>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3 tabular-nums">
                  <span>
                    <strong className="text-[#0B1E3B]">{openCount}</strong>{' '}
                    <span className="text-slate-500">open</span>
                  </span>
                  <span>
                    <strong className="text-emerald-700">
                      {resolvedCount}
                    </strong>{' '}
                    <span className="text-slate-500">resolved</span>
                  </span>
                </div>
                {criticalCount > 0 ? (
                  <span className="font-mono font-semibold text-red-700 tabular-nums">
                    {criticalCount} critical
                  </span>
                ) : (
                  <span className="text-slate-400 tabular-nums">
                    {deptTickets.length} total
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </section>

      {/* Selected Department Queue */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-slate-200 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Building2 className="h-3.5 w-3.5 text-blue-600" />
              <span className="font-mono font-semibold text-blue-700">
                {selectedInfo.code}
              </span>
              <span aria-hidden="true">·</span>
              <span>Auto-handles: {selectedInfo.handlesCategories.join(', ')}</span>
            </div>
            <h2 className="mt-1 font-display text-lg font-semibold text-[#0B1E3B]">
              {selectedInfo.name} Queue
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                Lead: {selectedInfo.leadName}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                {selectedInfo.contactEmail}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                Target Response: {selectedInfo.slaHours} hrs
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onViewDepartmentInAll(selectedInfo.name)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1E3B] hover:bg-blue-50 whitespace-nowrap shrink-0"
          >
            Filter in All Complaints
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {selectedQueue.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No complaints are currently assigned to {selectedInfo.name}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="px-6 py-3">Ticket ID</th>
                  <th className="px-4 py-3">Complaint &amp; Location</th>
                  <th className="px-4 py-3 text-right">Urgency</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedQueue.map((ticket) => {
                  const pStyle = getPriorityStyles(ticket.priority);
                  const sStyle = getStatusStyles(ticket.status);
                  return (
                    <tr
                      key={ticket.ticketId}
                      onClick={() => onSelectTicket(ticket)}
                      className="cursor-pointer transition-colors hover:bg-blue-50/40"
                    >
                      <td className="px-6 py-3.5 font-mono text-xs font-semibold text-[#0B1E3B] tabular-nums whitespace-nowrap">
                        {ticket.ticketId}
                      </td>
                      <td className="px-4 py-3.5 max-w-sm">
                        <div className="font-medium text-slate-900 truncate">
                          {ticket.title}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {ticket.location} · {ticket.studentName}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-[#0B1E3B] tabular-nums whitespace-nowrap">
                        {ticket.urgencyScore}/10
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-xs font-medium ${pStyle.bg} ${pStyle.text} ${pStyle.border}`}
                        >
                          {ticket.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-xs font-medium ${sStyle.bg} ${sStyle.text} ${sStyle.border}`}
                        >
                          {ticket.status}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatShortDate(ticket.updatedAt)}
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
