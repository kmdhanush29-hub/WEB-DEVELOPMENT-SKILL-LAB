import { Download, Printer } from 'lucide-react';
import { COMPLAINT_CATEGORIES } from '../constants/campusData.ts';
import type { ComplaintTicket } from '../types/complaint.ts';
import { exportComplaintsToCsv } from '../utils/formatters.ts';
import {
  DepartmentWorkloadChart,
  PriorityDistributionChart,
  StatusDistributionChart,
} from './Charts.tsx';

interface AnalyticsViewProps {
  complaints: ComplaintTicket[];
}

export function AnalyticsView({ complaints }: AnalyticsViewProps) {
  const total = complaints.length;
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;
  const avgUrgency =
    total > 0
      ? (
          complaints.reduce((sum, c) => sum + c.urgencyScore, 0) / total
        ).toFixed(1)
      : '0.0';
  const autoRoutedCount = complaints.filter(
    (c) => !c.manuallyReassigned
  ).length;
  const autoRoutePct =
    total > 0 ? Math.round((autoRoutedCount / total) * 100) : 0;
  const resolutionPct = total > 0 ? Math.round((resolved / total) * 100) : 0;
  const duplicatesDetected = complaints.filter(
    (c) => c.aiAnalysis?.isPotentialDuplicate
  ).length;
  const manualReviewsFlagged = complaints.filter(
    (c) => c.aiAnalysis?.needsManualReview
  ).length;

  const categoryRows = COMPLAINT_CATEGORIES.map((category) => {
    const items = complaints.filter((c) => c.category === category);
    const count = items.length;
    const catResolved = items.filter((c) => c.status === 'Resolved').length;
    const catCritical = items.filter((c) => c.priority === 'Critical').length;
    const catAvgUrgency =
      count > 0
        ? (
            items.reduce((acc, item) => acc + item.urgencyScore, 0) / count
          ).toFixed(1)
        : '—';
    return {
      category,
      count,
      catResolved,
      catCritical,
      catAvgUrgency,
      pct: total > 0 ? Math.round((count / total) * 100) : 0,
    };
  });

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#0B1E3B]">
            Campus Maintenance Analytics &amp; Reports
          </h2>
          <p className="text-xs text-slate-500">
            Live metrics aggregated across {total} ticket(s) in current scope
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Summary
          </button>
          <button
            type="button"
            disabled={total === 0}
            onClick={() => exportComplaintsToCsv(complaints)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B1E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV Report
          </button>
        </div>
      </div>

      {/* 4 Summary Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Resolution Rate
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold text-[#0B1E3B] tabular-nums">
            {resolutionPct}%
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {resolved} of {total} complaints resolved
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            Mean Urgency Score
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold text-[#0B1E3B] tabular-nums">
            {avgUrgency}/10
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Gemini severity scoring average
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            AI Auto-Route Retention
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold text-[#0B1E3B] tabular-nums">
            {autoRoutePct}%
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {autoRoutedCount} kept AI department assignment
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            AI Quality Flags
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold text-[#0B1E3B] tabular-nums">
            {duplicatesDetected + manualReviewsFlagged}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {duplicatesDetected} duplicates · {manualReviewsFlagged} manual
            reviews
          </div>
        </div>
      </section>

      {/* Category Performance Table */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 className="font-display text-base font-semibold text-[#0B1E3B]">
            Category Breakdown &amp; Severity Profile
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                <th className="px-6 py-3">Complaint Category</th>
                <th className="px-4 py-3 text-right">Volume</th>
                <th className="px-4 py-3 text-right">Share</th>
                <th className="px-4 py-3 text-right">Critical</th>
                <th className="px-4 py-3 text-right">Resolved</th>
                <th className="px-6 py-3 text-right">Avg Urgency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categoryRows.map((row) => (
                <tr key={row.category} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3 font-medium text-slate-900">
                    {row.category}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                    {row.count}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-slate-500 tabular-nums">
                    {row.pct}%
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-red-700 tabular-nums">
                    {row.catCritical}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-emerald-700 tabular-nums">
                    {row.catResolved}
                  </td>
                  <td className="px-6 py-3 text-right font-mono text-xs font-semibold text-[#0B1E3B] tabular-nums">
                    {row.catAvgUrgency === '—' ? '—' : `${row.catAvgUrgency}/10`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Charts Grid */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="mb-4 font-display text-base font-semibold text-[#0B1E3B]">
            Priority Distribution
          </h3>
          <PriorityDistributionChart complaints={complaints} />
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="mb-4 font-display text-base font-semibold text-[#0B1E3B]">
            Resolution Status Breakdown
          </h3>
          <StatusDistributionChart complaints={complaints} />
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="mb-4 font-display text-base font-semibold text-[#0B1E3B]">
          Department Workload Comparison
        </h3>
        <DepartmentWorkloadChart complaints={complaints} />
      </section>
    </div>
  );
}
