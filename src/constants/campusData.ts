import type {
  ComplaintCategory,
  ComplaintStatus,
  DepartmentInfo,
  MaintenanceDepartment,
  PriorityLevel,
} from '../types/complaint.ts';

export const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'Wi-Fi / Internet Issues',
  'Water Supply Issues',
  'Electricity Issues',
  'Classroom Maintenance',
  'Cleaning and Sanitation',
  'Hostel Maintenance',
  'Other Campus Issues',
];

export const MAINTENANCE_DEPARTMENTS: MaintenanceDepartment[] = [
  'IT Support Department',
  'Plumbing Department',
  'Electrical Maintenance Department',
  'Housekeeping Department',
  'Campus Facilities Department',
  'Hostel Maintenance Department',
  'General Campus Maintenance',
];

export const PRIORITY_LEVELS: PriorityLevel[] = [
  'Low',
  'Medium',
  'High',
  'Critical',
];

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'Submitted',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
];

export const CATEGORY_TO_DEPARTMENT: Record<
  ComplaintCategory,
  MaintenanceDepartment
> = {
  'Wi-Fi / Internet Issues': 'IT Support Department',
  'Water Supply Issues': 'Plumbing Department',
  'Electricity Issues': 'Electrical Maintenance Department',
  'Cleaning and Sanitation': 'Housekeeping Department',
  'Classroom Maintenance': 'Campus Facilities Department',
  'Hostel Maintenance': 'Hostel Maintenance Department',
  'Other Campus Issues': 'General Campus Maintenance',
};

export const DEPARTMENT_DIRECTORY: DepartmentInfo[] = [
  {
    name: 'IT Support Department',
    code: 'ITS-01',
    handlesCategories: ['Wi-Fi / Internet Issues'],
    leadName: 'Rohan Deshmukh',
    contactEmail: 'it-support@campus.edu',
    slaHours: 4,
    description:
      'Manages campus Wi-Fi access points, Ethernet ports, switches, and academic network uptime.',
  },
  {
    name: 'Plumbing Department',
    code: 'PLM-02',
    handlesCategories: ['Water Supply Issues'],
    leadName: 'Suresh Nair',
    contactEmail: 'plumbing@campus.edu',
    slaHours: 6,
    description:
      'Handles water supply lines, drinking water coolers, restroom leaks, drainage, and pump stations.',
  },
  {
    name: 'Electrical Maintenance Department',
    code: 'ELC-03',
    handlesCategories: ['Electricity Issues'],
    leadName: 'Anita Kulkarni',
    contactEmail: 'electrical@campus.edu',
    slaHours: 2,
    description:
      'Responds to power outages, breaker trips, generator backup, HVAC power faults, and lighting hazards.',
  },
  {
    name: 'Housekeeping Department',
    code: 'HSK-04',
    handlesCategories: ['Cleaning and Sanitation'],
    leadName: 'Meena Sharma',
    contactEmail: 'housekeeping@campus.edu',
    slaHours: 8,
    description:
      'Oversees washroom sanitization, waste collection, corridor cleaning, and bio-hygiene across campus.',
  },
  {
    name: 'Campus Facilities Department',
    code: 'FAC-05',
    handlesCategories: ['Classroom Maintenance'],
    leadName: 'Vikram Patel',
    contactEmail: 'facilities@campus.edu',
    slaHours: 12,
    description:
      'Maintains lecture halls, projectors, desks, doors, windows, whiteboards, and structural fixtures.',
  },
  {
    name: 'Hostel Maintenance Department',
    code: 'HST-06',
    handlesCategories: ['Hostel Maintenance'],
    leadName: 'Kiran Verma',
    contactEmail: 'hostel-maint@campus.edu',
    slaHours: 8,
    description:
      'Supports student residence blocks, room locks, hostel common areas, beds, and corridor fittings.',
  },
  {
    name: 'General Campus Maintenance',
    code: 'GEN-07',
    handlesCategories: ['Other Campus Issues'],
    leadName: 'Arvind Menon',
    contactEmail: 'campus-ops@campus.edu',
    slaHours: 24,
    description:
      'Coordinates outdoor pathways, signage, parking lighting, sports grounds, and cross-department tasks.',
  },
];

export const CAMPUS_LOCATIONS: string[] = [
  'North Residence Hostel - Block A',
  'North Residence Hostel - Block B',
  'Engineering Academic Block - Floor 2',
  'Engineering Academic Block - Lab 304',
  'Central Library - Reading Hall',
  'Science & Research Annex',
  'Main Auditorium & Lecture Complex',
  'Student Cafeteria & Dining Hall',
  'Administrative Building',
  'Sports Complex & Grounds',
];
