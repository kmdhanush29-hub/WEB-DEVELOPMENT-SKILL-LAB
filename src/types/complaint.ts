export type ComplaintCategory =
  | 'Wi-Fi / Internet Issues'
  | 'Water Supply Issues'
  | 'Electricity Issues'
  | 'Classroom Maintenance'
  | 'Cleaning and Sanitation'
  | 'Hostel Maintenance'
  | 'Other Campus Issues';

export type MaintenanceDepartment =
  | 'IT Support Department'
  | 'Plumbing Department'
  | 'Electrical Maintenance Department'
  | 'Housekeeping Department'
  | 'Campus Facilities Department'
  | 'Hostel Maintenance Department'
  | 'General Campus Maintenance';

export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export type ComplaintStatus =
  | 'Submitted'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected';

export interface ActivityLogItem {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  note?: string;
}

export interface AIAnalysisResult {
  category: ComplaintCategory;
  department: MaintenanceDepartment;
  urgencyScore: number;
  priority: PriorityLevel;
  urgencyExplanation: string;
  recommendedAction: string;
  suggestedResolutionSteps: string[];
  isPotentialDuplicate: boolean;
  duplicateTicketIds: string[];
  duplicateReason: string | null;
  needsManualReview: boolean;
  manualReviewReason: string | null;
  analyzedAt: string;
}

export interface ComplaintTicket {
  id: string;
  ticketId: string;
  studentName: string;
  studentId: string;
  studentCourse: string;
  location: string;
  submittedCategory: ComplaintCategory | 'Auto-Detect';
  category: ComplaintCategory;
  title: string;
  description: string;
  imageDataUrl?: string | null;
  imageName?: string | null;
  assignedDepartment: MaintenanceDepartment;
  manuallyReassigned: boolean;
  urgencyScore: number;
  priority: PriorityLevel;
  status: ComplaintStatus;
  aiAnalysis: AIAnalysisResult;
  adminRemarks: string;
  resolutionDetails: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
  isDemo: boolean;
  activityLog: ActivityLogItem[];
}

export interface AppNotification {
  id: string;
  type: 'submitted' | 'assigned' | 'status_changed' | 'resolved';
  title: string;
  message: string;
  ticketId: string;
  createdAt: string;
  read: boolean;
}

export interface DepartmentInfo {
  name: MaintenanceDepartment;
  code: string;
  handlesCategories: ComplaintCategory[];
  leadName: string;
  contactEmail: string;
  slaHours: number;
  description: string;
}

export type DatasetScope = 'all' | 'real' | 'demo';

export type NavView =
  | 'dashboard'
  | 'submit'
  | 'complaints'
  | 'departments'
  | 'analytics';
