import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CAMPUS_LOCATIONS,
  COMPLAINT_CATEGORIES,
} from '../constants/campusData.ts';
import type {
  ComplaintCategory,
  ComplaintTicket,
} from '../types/complaint.ts';
import {
  compressImageToDataUrl,
  getPriorityStyles,
} from '../utils/formatters.ts';

interface SubmitComplaintViewProps {
  onComplaintCreated: (ticket: ComplaintTicket) => void;
  onInspectTicket: (ticket: ComplaintTicket) => void;
}

interface FormState {
  studentName: string;
  studentId: string;
  studentCourse: string;
  location: string;
  submittedCategory: ComplaintCategory | 'Auto-Detect';
  title: string;
  description: string;
}

const INITIAL_FORM: FormState = {
  studentName: '',
  studentId: '',
  studentCourse: '',
  location: '',
  submittedCategory: 'Auto-Detect',
  title: '',
  description: '',
};

const QUICK_TEST_CASES: {
  label: string;
  values: FormState;
}[] = [
  {
    label: 'Sample: Hostel Power Outage',
    values: {
      studentName: 'Ishaan Sharma',
      studentId: 'STU-2025-0881',
      studentCourse: 'B.Tech Electrical Engineering',
      location: 'North Residence Hostel - Block A',
      submittedCategory: 'Auto-Detect',
      title: 'The entire hostel building has no electricity',
      description:
        'All floors of North Residence Hostel Block A lost power completely 20 minutes ago. Main lobby lights and ceiling fans are completely off and there is a faint burning smell near the ground floor distribution room.',
    },
  },
  {
    label: 'Sample: Library Wi-Fi Duplicate',
    values: {
      studentName: 'Neha Gupta',
      studentId: 'STU-2024-0512',
      studentCourse: 'MBA Business Analytics',
      location: 'Central Library - Reading Hall',
      submittedCategory: 'Wi-Fi / Internet Issues',
      title: 'Wi-Fi keeps disconnecting in 2nd floor reading hall',
      description:
        'CampusNet Wi-Fi disconnects every few minutes on the 2nd floor reading hall in Central Library and fails to reconnect with authentication timeout.',
    },
  },
  {
    label: 'Sample: Vague / Manual Review',
    values: {
      studentName: 'Raghav Menon',
      studentId: 'STU-2025-0190',
      studentCourse: 'B.Sc Physics',
      location: 'Science & Research Annex',
      submittedCategory: 'Auto-Detect',
      title: 'Something is broken here',
      description: 'It stopped working today morning, please fix soon.',
    },
  },
];

export function SubmitComplaintView({
  onComplaintCreated,
  onInspectTicket,
}: SubmitComplaintViewProps) {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [createdTicket, setCreatedTicket] = useState<ComplaintTicket | null>(
    null
  );

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (!form.studentName.trim())
      errors.studentName = 'Student or faculty name is required.';
    if (!form.studentId.trim())
      errors.studentId = 'Student / Staff ID is required.';
    if (!form.studentCourse.trim())
      errors.studentCourse = 'Department or course is required.';
    if (!form.location.trim())
      errors.location = 'Campus location or building is required.';
    if (!form.title.trim())
      errors.title = 'Complaint title is required.';
    if (form.description.trim().length < 10)
      errors.description =
        'Please describe the issue in at least 10 characters.';

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please upload a PNG, JPEG, or WebP image file.');
      return;
    }
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageDataUrl(compressed);
      setImageName(file.name);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to process image.'
      );
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          imageDataUrl,
          imageName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Complaint submission failed.');
      }
      setCreatedTicket(data.complaint);
      onComplaintCreated(data.complaint);
      setForm(INITIAL_FORM);
      setImageDataUrl(null);
      setImageName(null);
      setFieldErrors({});
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while submitting.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Post-submission AI Result Card */}
      {createdTicket && (
        <div className="rounded-xl border border-blue-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-[#0B1E3B]">
                    {createdTicket.ticketId}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Submitted &amp; Analyzed by Gemini AI</span>
                </div>
                <h2 className="mt-1 font-display text-lg font-semibold text-[#0B1E3B]">
                  {createdTicket.title}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onInspectTicket(createdTicket)}
              className="rounded-lg bg-[#0B1E3B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
            >
              Open Full Ticket
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                AI Category
              </div>
              <div className="mt-1 text-sm font-semibold text-[#0B1E3B]">
                {createdTicket.category}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Assigned Department
              </div>
              <div className="mt-1 text-sm font-semibold text-[#0B1E3B]">
                {createdTicket.assignedDepartment}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Urgency Score
              </div>
              <div className="mt-1 font-mono text-base font-semibold text-[#0B1E3B] tabular-nums">
                {createdTicket.urgencyScore}/10
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Priority Level
              </div>
              <div className="mt-1">
                {(() => {
                  const s = getPriorityStyles(createdTicket.priority);
                  return (
                    <span
                      className={`inline-block rounded-md border px-2 py-0.5 text-xs font-semibold ${s.bg} ${s.text} ${s.border}`}
                    >
                      {createdTicket.priority}
                    </span>
                  );
                })()}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-3 text-xs text-slate-700">
            <div>
              <span className="font-semibold text-[#0B1E3B]">
                Urgency Rationale:{' '}
              </span>
              {createdTicket.aiAnalysis.urgencyExplanation}
            </div>
            <div>
              <span className="font-semibold text-[#0B1E3B]">
                Recommended Next Action:{' '}
              </span>
              {createdTicket.aiAnalysis.recommendedAction}
            </div>
            {createdTicket.aiAnalysis.needsManualReview && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <span className="font-semibold">
                    Flagged for Manual Review:{' '}
                  </span>
                  {createdTicket.aiAnalysis.manualReviewReason}
                </div>
              </div>
            )}
            {createdTicket.aiAnalysis.isPotentialDuplicate && (
              <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-blue-950">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                <div>
                  <span className="font-semibold">
                    Potential Duplicate Detected (
                    {createdTicket.aiAnalysis.duplicateTicketIds.join(', ')}):{' '}
                  </span>
                  {createdTicket.aiAnalysis.duplicateReason}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Submission Form Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#0B1E3B]">
              Submit a Campus Maintenance Complaint
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Every submission is automatically categorized, scored for urgency,
              checked for duplicates, and routed to the right maintenance team.
            </p>
          </div>
        </div>

        {/* Quick Test Presets */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">
            Quick Fill Tests:
          </span>
          {QUICK_TEST_CASES.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => {
                setForm(sample.values);
                setFieldErrors({});
                setErrorMsg(null);
              }}
              className="rounded-md border border-blue-200 bg-blue-50/70 px-2.5 py-1 text-xs font-medium text-blue-800 transition-colors hover:bg-blue-100"
            >
              {sample.label}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="studentName"
                className="block text-xs font-semibold text-slate-700"
              >
                Student / Faculty Name <span className="text-red-600">*</span>
              </label>
              <input
                id="studentName"
                type="text"
                value={form.studentName}
                onChange={(e) =>
                  setForm({ ...form, studentName: e.target.value })
                }
                placeholder="e.g., Ananya Rao"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
              {fieldErrors.studentName && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.studentName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="studentId"
                className="block text-xs font-semibold text-slate-700"
              >
                Student / Faculty ID <span className="text-red-600">*</span>
              </label>
              <input
                id="studentId"
                type="text"
                value={form.studentId}
                onChange={(e) =>
                  setForm({ ...form, studentId: e.target.value })
                }
                placeholder="e.g., STU-2025-0412"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
              {fieldErrors.studentId && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.studentId}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="studentCourse"
                className="block text-xs font-semibold text-slate-700"
              >
                Department / Course <span className="text-red-600">*</span>
              </label>
              <input
                id="studentCourse"
                type="text"
                value={form.studentCourse}
                onChange={(e) =>
                  setForm({ ...form, studentCourse: e.target.value })
                }
                placeholder="e.g., B.Tech Computer Science"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
              {fieldErrors.studentCourse && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.studentCourse}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="location"
                className="block text-xs font-semibold text-slate-700"
              >
                Campus Location / Building{' '}
                <span className="text-red-600">*</span>
              </label>
              <input
                id="location"
                type="text"
                list="campus-locations-list"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Select or type building & room"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
              <datalist id="campus-locations-list">
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
              {fieldErrors.location && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.location}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="submittedCategory"
                className="block text-xs font-semibold text-slate-700"
              >
                Complaint Category
              </label>
              <select
                id="submittedCategory"
                value={form.submittedCategory}
                onChange={(e) =>
                  setForm({
                    ...form,
                    submittedCategory: e.target.value as
                      | ComplaintCategory
                      | 'Auto-Detect',
                  })
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="Auto-Detect">
                  Auto-Detect Category with Gemini AI
                </option>
                {COMPLAINT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="title"
              className="block text-xs font-semibold text-slate-700"
            >
              Complaint Title <span className="text-red-600">*</span>
            </label>
            <input
              id="title"
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Short summary of the issue"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="description"
                className="block text-xs font-semibold text-slate-700"
              >
                Detailed Complaint Description{' '}
                <span className="text-red-600">*</span>
              </label>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {form.description.length}/3000
              </span>
            </div>
            <textarea
              id="description"
              rows={4}
              maxLength={3000}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Describe the exact problem, floor/room number, safety impact, and when it started..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs text-red-600">
                {fieldErrors.description}
              </p>
            )}
          </div>

          {/* Optional Image Upload */}
          <div>
            <span className="block text-xs font-semibold text-slate-700">
              Optional Photo Attachment
            </span>
            <div className="mt-1.5">
              {!imageDataUrl ? (
                <label className="flex cursor-pointer items-center justify-center gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-xs text-slate-600 transition-colors hover:border-blue-400 hover:bg-blue-50/40">
                  <ImagePlus className="h-5 w-5 text-blue-600" />
                  <span>
                    Upload an optional photo of the issue (PNG, JPEG, WebP —
                    analyzed by Gemini AI)
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageUpload}
                    className="sr-only"
                  />
                </label>
              ) : (
                <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={imageDataUrl}
                      alt="Uploaded complaint evidence"
                      className="h-16 w-20 rounded-md object-cover border border-slate-200"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-800 truncate">
                        {imageName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Attached for Gemini visual inspection
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setImageDataUrl(null);
                      setImageName(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Sparkles className="h-4 w-4 text-blue-600 shrink-0" />
              <span>
                Gemini AI assigns urgency (1–10), category, and maintenance
                department automatically.
              </span>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0B1E3B] px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing &amp; Submitting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Submit Complaint
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
