import type {
  ComplaintStatus,
  ComplaintTicket,
  PriorityLevel,
} from '../types/complaint.ts';

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function getPriorityStyles(priority: PriorityLevel): {
  text: string;
  bg: string;
  border: string;
  bar: string;
} {
  switch (priority) {
    case 'Critical':
      return {
        text: 'text-red-700',
        bg: 'bg-red-50',
        border: 'border-red-200',
        bar: '#DC2626',
      };
    case 'High':
      return {
        text: 'text-amber-800',
        bg: 'bg-amber-50',
        border: 'border-amber-200',
        bar: '#D97706',
      };
    case 'Medium':
      return {
        text: 'text-blue-700',
        bg: 'bg-blue-50',
        border: 'border-blue-200',
        bar: '#2563EB',
      };
    case 'Low':
      return {
        text: 'text-slate-700',
        bg: 'bg-slate-100',
        border: 'border-slate-200',
        bar: '#64748B',
      };
  }
}

export function getStatusStyles(status: ComplaintStatus): {
  text: string;
  bg: string;
  border: string;
  hex: string;
} {
  switch (status) {
    case 'Submitted':
      return {
        text: 'text-slate-700',
        bg: 'bg-slate-100',
        border: 'border-slate-200',
        hex: '#64748B',
      };
    case 'Assigned':
      return {
        text: 'text-blue-800',
        bg: 'bg-blue-50',
        border: 'border-blue-200',
        hex: '#2563EB',
      };
    case 'In Progress':
      return {
        text: 'text-amber-800',
        bg: 'bg-amber-50',
        border: 'border-amber-200',
        hex: '#D97706',
      };
    case 'Resolved':
      return {
        text: 'text-emerald-800',
        bg: 'bg-emerald-50',
        border: 'border-emerald-200',
        hex: '#16A34A',
      };
    case 'Rejected':
      return {
        text: 'text-red-700',
        bg: 'bg-red-50',
        border: 'border-red-200',
        hex: '#DC2626',
      };
  }
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () =>
        reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser canvas is unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const output = canvas.toDataURL('image/jpeg', 0.82);
        resolve(output);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function exportComplaintsToCsv(complaints: ComplaintTicket[]): void {
  const headers = [
    'Ticket ID',
    'Record Type',
    'Student Name',
    'Student ID',
    'Course / Dept',
    'Location',
    'Category',
    'Assigned Department',
    'Urgency Score',
    'Priority',
    'Status',
    'Title',
    'Description',
    'Admin Remarks',
    'Resolution Details',
    'Created At',
    'Updated At',
  ];

  const escapeCsv = (val: string | number | null | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = complaints.map((c) =>
    [
      c.ticketId,
      c.isDemo ? 'Demo Sample' : 'Real Ticket',
      c.studentName,
      c.studentId,
      c.studentCourse,
      c.location,
      c.category,
      c.assignedDepartment,
      `${c.urgencyScore}/10`,
      c.priority,
      c.status,
      c.title,
      c.description,
      c.adminRemarks,
      c.resolutionDetails,
      c.createdAt,
      c.updatedAt,
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `campus-complaints-report-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
