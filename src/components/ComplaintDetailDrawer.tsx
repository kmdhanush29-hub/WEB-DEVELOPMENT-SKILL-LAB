import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  CopyCheck,
  Loader2,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  COMPLAINT_STATUSES,
  MAINTENANCE_DEPARTMENTS,
} from '../constants/campusData.ts';
import type {
  ComplaintStatus,
  ComplaintTicket,
  MaintenanceDepartment,
} from '../types/complaint.ts';
import {
  formatDateTime,
  getPriorityStyles,
  getStatusStyles,
} from '../utils/formatters.ts';

interface ComplaintDetailDrawerProps {
  ticket: ComplaintTicket | null;
  allTickets: ComplaintTicket[];
  roleMode: 'admin' | 'student';
  onClose: () => void;
  onUpdateTicket: (
    ticketId: string,
    updates: {
      status?: ComplaintStatus;
      assignedDepartment?: MaintenanceDepartment;
      adminRemarks?: string;
      resolutionDetails?: string;
    }
  ) => Promise<void>;
  onReanalyzeTicket: (ticketId: string) => Promise<void>;
  onDeleteTicket: (ticketId: string) => Promise<void>;
  onJumpToTicket: (ticketId: string) => void;
}

export function ComplaintDetailDrawer({
  ticket,
  roleMode,
  onClose,
  onUpdateTicket,
  onReanalyzeTicket,
  onDeleteTicket,
  onJumpToTicket,
}: ComplaintDetailDrawerProps) {
  const [status, setStatus] = useState<ComplaintStatus>('Submitted');
  const [department, setDepartment] = useState<MaintenanceDepartment>(
    'General Campus Maintenance'
  );
  const [adminRemarks, setAdminRemarks] = useState('');
  const [resolutionDetails, setResolutionDetails] = useState('');
  const [saving, setSaving] = useState(false);
  const [reanalyzing, setReanalyzing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (ticket) {
      setStatus(ticket.status);
      setDepartment(ticket.assignedDepartment);
      setAdminRemarks(ticket.adminRemarks || '');
      setResolutionDetails(ticket.resolutionDetails || '');
      setConfirmDelete(false);
      setErrorMsg(null);
      setSavedNotice(null);
    }
  }, [ticket]);

  if (!ticket) return null;

  const pStyle = getPriorityStyles(ticket.priority);
  const sStyle = getStatusStyles(ticket.status);

  async function handleSave() {
    if (!ticket) return;
    setSaving(true);
    setErrorMsg(null);
    setSavedNotice(null);
    try {
      await onUpdateTicket(ticket.ticketId, {
        status,
        assignedDepartment: department,
        adminRemarks,
        resolutionDetails,
      });
      setSavedNotice('Ticket changes saved.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save ticket updates.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleReanalyze() {
    if (!ticket) return;
    setReanalyzing(true);
    setErrorMsg(null);
    try {
      await onReanalyzeTicket(ticket.ticketId);
      setSavedNotice('Gemini AI triage refreshed.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to re-run Gemini AI.'
      );
    } finally {
      setReanalyzing(false);
    }
  }

  async function handleDelete() {
    if (!ticket) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      await onDeleteTicket(ticket.ticketId);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to delete ticket.'
      );
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <aside className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl border-l border-slate-200">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-[#0B1E3B] px-6 py-5 text-white">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-blue-200">
              <span className="font-mono font-semibold text-white tabular-nums">
                {ticket.ticketId}
              </span>
              <span aria-hidden="true">·</span>
              <span>{ticket.isDemo ? 'Demo Sample' : 'Live Submission'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {formatDateTime(ticket.createdAt)}
              </span>
            </div>
            <h2 className="mt-1 font-display text-lg font-semibold leading-snug text-white">
              {ticket.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ticket details"
            className="rounded-lg p-1.5 text-blue-200 hover:bg-white/10 hover:text-white shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {savedNotice && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{savedNotice}</span>
            </div>
          )}

          {/* Top Status Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Urgency Score
              </div>
              <div className="mt-1 font-mono text-lg font-semibold text-[#0B1E3B] tabular-nums">
                {ticket.urgencyScore}/10
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Priority
              </div>
              <div className="mt-1">
                <span
                  className={`inline-block rounded-md border px-2 py-0.5 text-xs font-semibold ${pStyle.bg} ${pStyle.text} ${pStyle.border}`}
                >
                  {ticket.priority}
                </span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Status
              </div>
              <div className="mt-1">
                <span
                  className={`inline-block rounded-md border px-2 py-0.5 text-xs font-semibold ${sStyle.bg} ${sStyle.text} ${sStyle.border}`}
                >
                  {ticket.status}
                </span>
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Category
              </div>
              <div className="mt-1 text-xs font-semibold text-[#0B1E3B] truncate">
                {ticket.category}
              </div>
            </div>
          </div>

          {/* Reporter & Location Metadata */}
          <section className="rounded-xl border border-slate-200 p-4 space-y-3">
            <h3 className="text-xs font-semibold text-slate-500">
              Reporter &amp; Complaint Details
            </h3>
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div>
                <span className="text-slate-500">Submitted By: </span>
                <span className="font-semibold text-slate-900">
                  {ticket.studentName}
                </span>
              </div>
              <div>
                <span className="text-slate-500">ID: </span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {ticket.studentId}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Course / Dept: </span>
                <span className="font-medium text-slate-900">
                  {ticket.studentCourse}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Campus Location: </span>
                <span className="font-semibold text-[#0B1E3B]">
                  {ticket.location}
                </span>
              </div>
            </div>
            <div className="border-t border-slate-100 pt-3">
              <p className="text-sm leading-relaxed text-slate-800 whitespace-pre-line">
                {ticket.description}
              </p>
            </div>
            {ticket.imageDataUrl && (
              <div className="border-t border-slate-100 pt-3">
                <div className="mb-1.5 text-xs font-medium text-slate-500">
                  Attached Image ({ticket.imageName || 'evidence'})
                </div>
                <img
                  src={ticket.imageDataUrl}
                  alt={`Attachment for ${ticket.ticketId}`}
                  className="max-h-64 w-full rounded-lg border border-slate-200 object-contain bg-slate-50"
                />
              </div>
            )}
          </section>

          {/* AI Intelligence Breakdown */}
          <section className="rounded-xl border border-blue-200 bg-blue-50/40 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-700" />
                <h3 className="font-display text-sm font-semibold text-[#0B1E3B]">
                  Gemini AI Intelligence &amp; Routing
                </h3>
              </div>
              {roleMode === 'admin' && (
                <button
                  type="button"
                  onClick={handleReanalyze}
                  disabled={reanalyzing}
                  className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-50 disabled:opacity-50"
                >
                  {reanalyzing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Re-run AI Analysis
                </button>
              )}
            </div>

            {ticket.aiAnalysis.needsManualReview && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <div className="font-semibold">
                    Flagged for Manual Review
                  </div>
                  <div className="mt-0.5">
                    {ticket.aiAnalysis.manualReviewReason}
                  </div>
                </div>
              </div>
            )}

            {ticket.aiAnalysis.isPotentialDuplicate && (
              <div className="flex items-start gap-2.5 rounded-lg border border-blue-300 bg-white p-3 text-xs text-slate-800">
                <CopyCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                <div>
                  <div className="font-semibold text-[#0B1E3B]">
                    Potential Duplicate Complaint Detected
                  </div>
                  <div className="mt-0.5 text-slate-600">
                    {ticket.aiAnalysis.duplicateReason}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ticket.aiAnalysis.duplicateTicketIds.map((dupId) => (
                      <button
                        key={dupId}
                        type="button"
                        onClick={() => onJumpToTicket(dupId)}
                        className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-800 hover:bg-blue-100"
                      >
                        Inspect {dupId}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <div className="font-semibold text-[#0B1E3B]">
                  Urgency Score Rationale
                </div>
                <p className="mt-0.5 leading-relaxed text-slate-700">
                  {ticket.aiAnalysis.urgencyExplanation}
                </p>
              </div>
              <div>
                <div className="font-semibold text-[#0B1E3B]">
                  Recommended Next Action
                </div>
                <p className="mt-0.5 leading-relaxed text-slate-700">
                  {ticket.aiAnalysis.recommendedAction}
                </p>
              </div>
              <div>
                <div className="font-semibold text-[#0B1E3B]">
                  Suggested Resolution Steps
                </div>
                <ol className="mt-1 list-decimal space-y-1 pl-4 text-slate-700">
                  {ticket.aiAnalysis.suggestedResolutionSteps.map(
                    (step, idx) => (
                      <li key={idx}>{step}</li>
                    )
                  )}
                </ol>
              </div>
            </div>
          </section>

          {/* Administrator Management Controls */}
          {roleMode === 'admin' ? (
            <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
              <h3 className="font-display text-sm font-semibold text-[#0B1E3B]">
                Administrator Assignment &amp; Resolution
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="admin-status"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Complaint Status
                  </label>
                  <select
                    id="admin-status"
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as ComplaintStatus)
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    {COMPLAINT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="admin-dept"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Assigned Department
                  </label>
                  <select
                    id="admin-dept"
                    value={department}
                    onChange={(e) =>
                      setDepartment(e.target.value as MaintenanceDepartment)
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    {MAINTENANCE_DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-remarks"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Administrator Remarks
                </label>
                <textarea
                  id="admin-remarks"
                  rows={2}
                  value={adminRemarks}
                  onChange={(e) => setAdminRemarks(e.target.value)}
                  placeholder="Add internal dispatch notes, technician assignment, or follow-up remarks..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="resolution-details"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Resolution Details
                </label>
                <textarea
                  id="resolution-details"
                  rows={2}
                  value={resolutionDetails}
                  onChange={(e) => setResolutionDetails(e.target.value)}
                  placeholder="Document final repair summary and verification outcome..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Ticket
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleDelete}
                      className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      {deleting ? 'Deleting...' : 'Confirm Delete'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0B1E3B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save Updates
                </button>
              </div>
            </section>
          ) : (
            <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-2">
              <div className="font-semibold text-[#0B1E3B]">
                Current Department &amp; Resolution Progress
              </div>
              <div>
                <span className="text-slate-500">Assigned Team: </span>
                <span className="font-medium text-slate-900">
                  {ticket.assignedDepartment}
                </span>
              </div>
              {ticket.adminRemarks && (
                <div>
                  <span className="text-slate-500">Admin Remarks: </span>
                  <span>{ticket.adminRemarks}</span>
                </div>
              )}
              {ticket.resolutionDetails && (
                <div>
                  <span className="text-slate-500">Resolution Summary: </span>
                  <span>{ticket.resolutionDetails}</span>
                </div>
              )}
            </section>
          )}

          {/* Resolution Timeline */}
          <section className="space-y-3">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              Activity &amp; Resolution Timeline
            </h3>
            <div className="space-y-2.5 border-l border-slate-200 pl-4">
              {ticket.activityLog.map((entry) => (
                <div key={entry.id} className="text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#0B1E3B]">
                      {entry.actor}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {formatDateTime(entry.timestamp)}
                    </span>
                  </div>
                  <div className="mt-0.5 text-slate-700">{entry.action}</div>
                  {entry.note && (
                    <div className="mt-1 rounded-md bg-slate-50 border border-slate-200/80 px-2.5 py-1.5 text-slate-600">
                      {entry.note}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}
