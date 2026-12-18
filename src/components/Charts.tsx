import { useState } from 'react';
import {
  COMPLAINT_STATUSES,
  MAINTENANCE_DEPARTMENTS,
  PRIORITY_LEVELS,
} from '../constants/campusData.ts';
import type {
  ComplaintStatus,
  ComplaintTicket,
  MaintenanceDepartment,
  PriorityLevel,
} from '../types/complaint.ts';
import { getPriorityStyles, getStatusStyles } from '../utils/formatters.ts';

interface PriorityChartProps {
  complaints: ComplaintTicket[];
  onSelectPriority?: (priority: PriorityLevel) => void;
}

export function PriorityDistributionChart({
  complaints,
  onSelectPriority,
}: PriorityChartProps) {
  const [hovered, setHovered] = useState<PriorityLevel | null>(null);
  const total = complaints.length;

  const counts = PRIORITY_LEVELS.map((level) => {
    const count = complaints.filter((c) => c.priority === level).length;
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    return { level, count, pct, styles: getPriorityStyles(level) };
  });

  if (total === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 text-sm text-slate-500">
        No complaints available for priority breakdown.
      </div>
    );
  }

  // Build SVG donut arcs
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let accumulatedOffset = 0;

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
      <div className="relative mx-auto flex h-40 w-40 shrink-0 items-center justify-center sm:mx-0">
        <svg viewBox="0 0 140 140" className="h-40 w-40 -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="18"
          />
          {counts.map((item) => {
            if (item.count === 0) return null;
            const segmentLen = (item.count / total) * circumference;
            const dashOffset = -accumulatedOffset;
            accumulatedOffset += segmentLen;
            const isActive = hovered === item.level;
            return (
              <circle
                key={item.level}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={item.styles.bar}
                strokeWidth={isActive ? 22 : 18}
                strokeDasharray={`${segmentLen} ${circumference - segmentLen}`}
                strokeDashoffset={dashOffset}
                className="cursor-pointer transition-all duration-150"
                onMouseEnter={() => setHovered(item.level)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelectPriority?.(item.level)}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {hovered
              ? counts.find((c) => c.level === hovered)?.count ?? 0
              : total}
          </span>
          <span className="text-xs font-medium text-slate-500">
            {hovered ? hovered : 'Total Tickets'}
          </span>
        </div>
      </div>

      <div className="flex-1 space-y-3">
        {counts.map((item) => (
          <button
            key={item.level}
            type="button"
            onMouseEnter={() => setHovered(item.level)}
            onMouseLeave={() => setHovered(null)}
            onClick={() => onSelectPriority?.(item.level)}
            className="block w-full rounded-md px-2 py-1.5 text-left transition-colors hover:bg-blue-50/60"
          >
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-medium text-slate-800">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: item.styles.bar }}
                />
                {item.level} Priority
              </span>
              <span className="font-mono text-slate-600 tabular-nums">
                {item.count} ({item.pct}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-sm bg-slate-100">
              <div
                className="h-full rounded-sm transition-all duration-200"
                style={{
                  width: `${item.pct}%`,
                  backgroundColor: item.styles.bar,
                }}
              />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

interface StatusChartProps {
  complaints: ComplaintTicket[];
  onSelectStatus?: (status: ComplaintStatus) => void;
}

export function StatusDistributionChart({
  complaints,
  onSelectStatus,
}: StatusChartProps) {
  const total = complaints.length;

  const items = COMPLAINT_STATUSES.map((status) => {
    const count = complaints.filter((c) => c.status === status).length;
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    return { status, count, pct, styles: getStatusStyles(status) };
  });

  const maxCount = Math.max(...items.map((i) => i.count), 1);

  if (total === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 text-sm text-slate-500">
        No complaints available for status breakdown.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Stacked Proportion Bar */}
      <div className="flex h-3 w-full overflow-hidden rounded-md bg-slate-100">
        {items.map((item) =>
          item.count > 0 ? (
            <div
              key={item.status}
              title={`${item.status}: ${item.count} (${item.pct}%)`}
              style={{
                width: `${(item.count / total) * 100}%`,
                backgroundColor: item.styles.hex,
              }}
              className="h-full transition-all duration-200"
            />
          ) : null
        )}
      </div>

      {/* Detailed Rows */}
      <div className="divide-y divide-slate-100 pt-1">
        {items.map((item) => (
          <button
            key={item.status}
            type="button"
            onClick={() => onSelectStatus?.(item.status)}
            className="flex w-full items-center justify-between gap-4 py-2.5 px-2 text-left transition-colors hover:bg-blue-50/50 rounded-md"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: item.styles.hex }}
              />
              <span className="text-sm font-medium text-slate-800 truncate">
                {item.status}
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="hidden w-28 sm:block">
                <div className="h-1.5 w-full rounded-sm bg-slate-100">
                  <div
                    className="h-full rounded-sm"
                    style={{
                      width: `${(item.count / maxCount) * 100}%`,
                      backgroundColor: item.styles.hex,
                    }}
                  />
                </div>
              </div>
              <span className="w-16 text-right font-mono text-xs font-medium text-slate-700 tabular-nums">
                {item.count} · {item.pct}%
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

interface DepartmentChartProps {
  complaints: ComplaintTicket[];
  onSelectDepartment?: (dept: MaintenanceDepartment) => void;
}

export function DepartmentWorkloadChart({
  complaints,
  onSelectDepartment,
}: DepartmentChartProps) {
  const rows = MAINTENANCE_DEPARTMENTS.map((dept) => {
    const deptTickets = complaints.filter((c) => c.assignedDepartment === dept);
    const resolved = deptTickets.filter((c) => c.status === 'Resolved').length;
    const open = deptTickets.length - resolved;
    return {
      dept,
      shortName: dept.replace(' Department', '').replace(' Maintenance', ''),
      total: deptTickets.length,
      open,
      resolved,
    };
  });

  const maxTotal = Math.max(...rows.map((r) => r.total), 1);

  if (complaints.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 text-sm text-slate-500">
        No complaints available for department distribution.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-end gap-5 text-xs text-slate-600">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#0B1E3B]" />
          Active / Open
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#60A5FA]" />
          Resolved
        </span>
      </div>

      <div className="space-y-2.5">
        {rows.map((row) => {
          const openPct = (row.open / maxTotal) * 100;
          const resolvedPct = (row.resolved / maxTotal) * 100;
          return (
            <button
              key={row.dept}
              type="button"
              onClick={() => onSelectDepartment?.(row.dept)}
              className="group block w-full rounded-md px-2 py-1.5 text-left transition-colors hover:bg-blue-50/60"
            >
              <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-slate-800 group-hover:text-blue-700 truncate">
                  {row.dept}
                </span>
                <span className="font-mono text-slate-600 tabular-nums shrink-0">
                  {row.open} open · {row.resolved} resolved ({row.total} total)
                </span>
              </div>
              <div className="flex h-2.5 w-full overflow-hidden rounded-sm bg-slate-100">
                {row.open > 0 && (
                  <div
                    className="h-full bg-[#0B1E3B] transition-all duration-200"
                    style={{ width: `${openPct}%` }}
                  />
                )}
                {row.resolved > 0 && (
                  <div
                    className="h-full bg-[#60A5FA] transition-all duration-200"
                    style={{ width: `${resolvedPct}%` }}
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
