import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  CATEGORY_TO_DEPARTMENT,
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  DEPARTMENT_DIRECTORY,
  MAINTENANCE_DEPARTMENTS,
  PRIORITY_LEVELS,
} from './src/constants/campusData.ts';
import {
  DEMO_COMPLAINTS,
  DEMO_NOTIFICATIONS,
} from './src/data/demoComplaints.ts';
import type {
  AIAnalysisResult,
  AppNotification,
  ComplaintCategory,
  ComplaintStatus,
  ComplaintTicket,
  MaintenanceDepartment,
  PriorityLevel,
} from './src/types/complaint.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'campus-store.json');

interface StoreState {
  complaints: ComplaintTicket[];
  notifications: AppNotification[];
  nextSequence: number;
}

const MAX_TEXT_LEN = 3000;
const MAX_SHORT_LEN = 160;
const MAX_IMAGE_DATA_URL_LEN = 3 * 1024 * 1024; // ~2.2MB binary equivalent

function createInitialStore(): StoreState {
  return {
    complaints: structuredClone(DEMO_COMPLAINTS),
    notifications: structuredClone(DEMO_NOTIFICATIONS),
    nextSequence: 1008,
  };
}

let writeQueue: Promise<void> = Promise.resolve();

async function ensureStore(): Promise<StoreState> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    if (
      Array.isArray(parsed.complaints) &&
      Array.isArray(parsed.notifications) &&
      typeof parsed.nextSequence === 'number'
    ) {
      return {
        complaints: parsed.complaints,
        notifications: parsed.notifications,
        nextSequence: parsed.nextSequence,
      };
    }
  } catch {
    // Initialize fresh store when file does not exist or is unreadable
  }
  const initial = createInitialStore();
  await fs.writeFile(STORE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
  return initial;
}

async function saveStore(state: StoreState): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tempPath = `${STORE_PATH}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(state, null, 2), 'utf-8');
    await fs.rename(tempPath, STORE_PATH);
  });
  await writeQueue;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add a valid key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function parseImageDataUrl(
  dataUrl: unknown
): { mimeType: string; base64Data: string; normalizedUrl: string } | null {
  if (typeof dataUrl !== 'string' || !dataUrl.trim()) return null;
  if (dataUrl.length > MAX_IMAGE_DATA_URL_LEN) {
    throw new Error('Uploaded image exceeds the 2MB limit.');
  }
  const match = dataUrl.match(
    /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/
  );
  if (!match) {
    throw new Error(
      'Invalid image format. Only PNG, JPEG, and WebP images are supported.'
    );
  }
  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  return {
    mimeType,
    base64Data: match[2],
    normalizedUrl: `data:${mimeType};base64,${match[2]}`,
  };
}

function normalizePriorityFromScore(
  rawPriority: unknown,
  score: number
): PriorityLevel {
  if (
    typeof rawPriority === 'string' &&
    PRIORITY_LEVELS.includes(rawPriority as PriorityLevel)
  ) {
    return rawPriority as PriorityLevel;
  }
  if (score >= 9) return 'Critical';
  if (score >= 7) return 'High';
  if (score >= 4) return 'Medium';
  return 'Low';
}

function normalizeCategory(rawCategory: unknown): ComplaintCategory {
  if (
    typeof rawCategory === 'string' &&
    COMPLAINT_CATEGORIES.includes(rawCategory as ComplaintCategory)
  ) {
    return rawCategory as ComplaintCategory;
  }
  return 'Other Campus Issues';
}

function normalizeDepartment(
  rawDepartment: unknown,
  category: ComplaintCategory
): MaintenanceDepartment {
  if (
    typeof rawDepartment === 'string' &&
    MAINTENANCE_DEPARTMENTS.includes(rawDepartment as MaintenanceDepartment)
  ) {
    return rawDepartment as MaintenanceDepartment;
  }
  return CATEGORY_TO_DEPARTMENT[category];
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    category: {
      type: 'string',
      enum: COMPLAINT_CATEGORIES,
      description: 'Official campus complaint category.',
    },
    department: {
      type: 'string',
      enum: MAINTENANCE_DEPARTMENTS,
      description: 'Assigned campus maintenance department.',
    },
    urgencyScore: {
      type: 'integer',
      description: 'Urgency score from 1 (lowest) to 10 (emergency).',
    },
    priority: {
      type: 'string',
      enum: PRIORITY_LEVELS,
      description: 'Priority classification based on urgency and impact.',
    },
    urgencyExplanation: {
      type: 'string',
      description:
        'Concise factual explanation for the assigned urgency score grounded strictly in the complaint text.',
    },
    recommendedAction: {
      type: 'string',
      description:
        'Immediate recommended next action for the maintenance dispatcher.',
    },
    suggestedResolutionSteps: {
      type: 'array',
      items: { type: 'string' },
      description:
        '2 to 4 practical resolution steps tailored to the reported issue.',
    },
    isPotentialDuplicate: {
      type: 'boolean',
      description:
        'True only if an existing active ticket describes the same issue at the same location.',
    },
    duplicateTicketIds: {
      type: 'array',
      items: { type: 'string' },
      description: 'Matching existing ticket IDs if isPotentialDuplicate is true.',
    },
    duplicateReason: {
      type: 'string',
      description:
        'Brief explanation of overlap with existing tickets, or empty string if none.',
    },
    needsManualReview: {
      type: 'boolean',
      description:
        'True if the complaint lacks sufficient detail, clear location, or actionable context to safely auto-triage.',
    },
    manualReviewReason: {
      type: 'string',
      description:
        'What specific details are missing if needsManualReview is true, or empty string otherwise.',
    },
  },
  required: [
    'category',
    'department',
    'urgencyScore',
    'priority',
    'urgencyExplanation',
    'recommendedAction',
    'suggestedResolutionSteps',
    'isPotentialDuplicate',
    'duplicateTicketIds',
    'duplicateReason',
    'needsManualReview',
    'manualReviewReason',
  ],
};

async function runGeminiComplaintAnalysis(params: {
  title: string;
  description: string;
  location: string;
  submittedCategory: string;
  studentCourse: string;
  image?: { mimeType: string; base64Data: string } | null;
  existingTickets: ComplaintTicket[];
}): Promise<AIAnalysisResult> {
  const ai = getGeminiClient();

  const activeContext = params.existingTickets
    .filter((t) => t.status !== 'Resolved' && t.status !== 'Rejected')
    .slice(0, 25)
    .map((t) => ({
      ticketId: t.ticketId,
      location: t.location,
      category: t.category,
      title: t.title,
      description: t.description.slice(0, 180),
      status: t.status,
    }));

  const systemInstruction = `You are an expert Campus Maintenance Triage AI for the Campus Complaint Ticket Categorizer.
Your task is to analyze a student or faculty maintenance complaint and output structured JSON triage data.

Strict Department Routing Rules:
- "Wi-Fi / Internet Issues" -> "IT Support Department"
- "Water Supply Issues" -> "Plumbing Department"
- "Electricity Issues" -> "Electrical Maintenance Department"
- "Cleaning and Sanitation" -> "Housekeeping Department"
- "Classroom Maintenance" -> "Campus Facilities Department"
- "Hostel Maintenance" -> "Hostel Maintenance Department"
- "Other Campus Issues" -> "General Campus Maintenance"

Scoring Rubric (1-10):
- 9-10 (Critical): Safety hazard, building-wide power/water outage, active flooding, electrical sparking, severe sanitation overflow near food/medical areas.
- 7-8 (High): Significant disruption to classes, library/lab connectivity, multi-room outages, urgent hygiene issues.
- 4-6 (Medium): Localized equipment fault, single room lock/furniture repair, partial Wi-Fi slowdown.
- 1-3 (Low): Cosmetic wear, minor signage, non-urgent requests.

Anti-Hallucination & Manual Review Policy (CRITICAL):
- NEVER invent room numbers, equipment brands, root causes, timelines, or facts that are NOT explicitly present in the complaint or attached image.
- If the complaint description is too vague, nonsensical, extremely brief without stating the actual fault, or missing essential context to verify the problem, set needsManualReview = true and explain in manualReviewReason what information an administrator should confirm.
- For duplicate detection, compare carefully against the provided active tickets list. Only flag isPotentialDuplicate = true when both the issue nature AND building/location clearly match an existing active ticket.`;

  const promptText = `Analyze this campus complaint:
- Submitted Category Hint: ${params.submittedCategory}
- Campus Location / Building: ${params.location}
- Reporter Department / Course: ${params.studentCourse}
- Complaint Title: ${params.title}
- Detailed Description: ${params.description}

Active Existing Tickets for Duplicate Detection:
${JSON.stringify(activeContext)}`;

  const inputPayload = params.image
    ? [
        {
          type: 'image' as const,
          mime_type: params.image.mimeType,
          data: params.image.base64Data,
        },
        {
          type: 'text' as const,
          text: promptText,
        },
      ]
    : promptText;

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    input: inputPayload,
    system_instruction: systemInstruction,
    generation_config: {
      thinking_level: 'low',
    },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: ANALYSIS_RESPONSE_SCHEMA,
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('Gemini API returned an empty triage response.');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    throw new Error('Gemini API returned malformed JSON during triage.');
  }

  const category = normalizeCategory(parsed.category);
  const department = normalizeDepartment(parsed.department, category);
  const rawScore = Number(parsed.urgencyScore);
  const urgencyScore = Number.isFinite(rawScore)
    ? Math.min(10, Math.max(1, Math.round(rawScore)))
    : 5;
  const priority = normalizePriorityFromScore(parsed.priority, urgencyScore);

  const validExistingIds = new Set(params.existingTickets.map((t) => t.ticketId));
  const duplicateTicketIds = Array.isArray(parsed.duplicateTicketIds)
    ? parsed.duplicateTicketIds
        .filter((id): id is string => typeof id === 'string')
        .filter((id) => validExistingIds.has(id))
    : [];

  const isPotentialDuplicate =
    Boolean(parsed.isPotentialDuplicate) && duplicateTicketIds.length > 0;

  const suggestedResolutionSteps = Array.isArray(
    parsed.suggestedResolutionSteps
  )
    ? parsed.suggestedResolutionSteps
        .filter((step): step is string => typeof step === 'string' && step.trim().length > 0)
        .slice(0, 5)
    : [];

  const needsManualReview = Boolean(parsed.needsManualReview);
  const manualReviewReason = needsManualReview
    ? sanitizeString(parsed.manualReviewReason, 400) ||
      'Insufficient operational details provided; verify location and problem specifics manually.'
    : null;

  return {
    category,
    department,
    urgencyScore,
    priority,
    urgencyExplanation:
      sanitizeString(parsed.urgencyExplanation, 500) ||
      'Urgency score derived from reported scope and campus impact.',
    recommendedAction:
      sanitizeString(parsed.recommendedAction, 500) ||
      `Route to ${department} for assessment.`,
    suggestedResolutionSteps:
      suggestedResolutionSteps.length > 0
        ? suggestedResolutionSteps
        : [`Assign ${department} staff to inspect ${params.location}.`],
    isPotentialDuplicate,
    duplicateTicketIds,
    duplicateReason: isPotentialDuplicate
      ? sanitizeString(parsed.duplicateReason, 400) ||
        'Matches an active ticket in the same campus area.'
      : null,
    needsManualReview,
    manualReviewReason,
    analyzedAt: new Date().toISOString(),
  };
}

function makeNotification(
  type: AppNotification['type'],
  title: string,
  message: string,
  ticketId: string
): AppNotification {
  return {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    title,
    message,
    ticketId,
    createdAt: new Date().toISOString(),
    read: false,
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get('/api/complaints', async (_req: Request, res: Response) => {
    try {
      const store = await ensureStore();
      res.json({
        complaints: store.complaints,
        notifications: store.notifications,
        departments: DEPARTMENT_DIRECTORY,
      });
    } catch (error) {
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Failed to load campus complaints.',
      });
    }
  });

  app.post('/api/complaints', async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const studentName = sanitizeString(body.studentName, MAX_SHORT_LEN);
      const studentId = sanitizeString(body.studentId, 60);
      const studentCourse = sanitizeString(body.studentCourse, MAX_SHORT_LEN);
      const location = sanitizeString(body.location, MAX_SHORT_LEN);
      const title = sanitizeString(body.title, 200);
      const description = sanitizeString(body.description, MAX_TEXT_LEN);
      const submittedCategoryRaw = sanitizeString(body.submittedCategory, 80);

      if (
        !studentName ||
        !studentId ||
        !studentCourse ||
        !location ||
        !title ||
        !description
      ) {
        res.status(400).json({
          error:
            'Please fill in Student Name, Student ID, Department/Course, Campus Location, Complaint Title, and Description.',
        });
        return;
      }

      if (description.length < 10) {
        res.status(400).json({
          error:
            'Please enter a slightly more detailed complaint description (at least 10 characters).',
        });
        return;
      }

      const submittedCategory: ComplaintCategory | 'Auto-Detect' =
        COMPLAINT_CATEGORIES.includes(submittedCategoryRaw as ComplaintCategory)
          ? (submittedCategoryRaw as ComplaintCategory)
          : 'Auto-Detect';

      let parsedImage: {
        mimeType: string;
        base64Data: string;
        normalizedUrl: string;
      } | null = null;

      if (body.imageDataUrl) {
        parsedImage = parseImageDataUrl(body.imageDataUrl);
      }
      const imageName = parsedImage
        ? sanitizeString(body.imageName, 140) || 'attachment.jpg'
        : null;

      const store = await ensureStore();

      const aiAnalysis = await runGeminiComplaintAnalysis({
        title,
        description,
        location,
        submittedCategory,
        studentCourse,
        image: parsedImage,
        existingTickets: store.complaints,
      });

      const seq = store.nextSequence;
      store.nextSequence += 1;
      const ticketId = `CMP-2026-${seq}`;
      const now = new Date().toISOString();

      // Auto-route to the AI-recommended department (and mark status Assigned unless flagged for manual review)
      const initialStatus: ComplaintStatus = aiAnalysis.needsManualReview
        ? 'Submitted'
        : 'Assigned';

      const newTicket: ComplaintTicket = {
        id: ticketId,
        ticketId,
        studentName,
        studentId,
        studentCourse,
        location,
        submittedCategory,
        category: aiAnalysis.category,
        title,
        description,
        imageDataUrl: parsedImage ? parsedImage.normalizedUrl : null,
        imageName,
        assignedDepartment: aiAnalysis.department,
        manuallyReassigned: false,
        urgencyScore: aiAnalysis.urgencyScore,
        priority: aiAnalysis.priority,
        status: initialStatus,
        aiAnalysis,
        adminRemarks: '',
        resolutionDetails: '',
        createdAt: now,
        updatedAt: now,
        resolvedAt: null,
        isDemo: false,
        activityLog: [
          {
            id: `log-${seq}-1`,
            timestamp: now,
            actor: 'Campus AI Triage',
            action: `Ticket ${ticketId} categorized as ${aiAnalysis.category} (Urgency ${aiAnalysis.urgencyScore}/10 · ${aiAnalysis.priority})`,
            note: aiAnalysis.needsManualReview
              ? `Flagged for manual review: ${aiAnalysis.manualReviewReason}`
              : `Auto-assigned to ${aiAnalysis.department}`,
          },
        ],
      };

      const submittedNotif = makeNotification(
        'submitted',
        `${aiAnalysis.priority} Complaint Submitted`,
        `${ticketId}: "${title}" at ${location}.`,
        ticketId
      );

      const newNotifications: AppNotification[] = [submittedNotif];

      if (!aiAnalysis.needsManualReview) {
        newNotifications.unshift(
          makeNotification(
            'assigned',
            'Department Auto-Assigned',
            `${ticketId} routed to ${aiAnalysis.department} (Urgency ${aiAnalysis.urgencyScore}/10).`,
            ticketId
          )
        );
      }

      store.complaints = [newTicket, ...store.complaints];
      store.notifications = [
        ...newNotifications,
        ...store.notifications,
      ].slice(0, 60);

      await saveStore(store);

      res.status(201).json({
        complaint: newTicket,
        notifications: store.notifications,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to analyze and submit complaint.';
      const statusCode = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(statusCode).json({ error: message });
    }
  });

  app.post(
    '/api/complaints/:id/reanalyze',
    async (req: Request, res: Response) => {
      try {
        const store = await ensureStore();
        const ticket = store.complaints.find(
          (c) => c.ticketId === req.params.id
        );
        if (!ticket) {
          res.status(404).json({ error: 'Complaint ticket not found.' });
          return;
        }

        const parsedImage = ticket.imageDataUrl
          ? parseImageDataUrl(ticket.imageDataUrl)
          : null;

        const aiAnalysis = await runGeminiComplaintAnalysis({
          title: ticket.title,
          description: ticket.description,
          location: ticket.location,
          submittedCategory: ticket.submittedCategory,
          studentCourse: ticket.studentCourse,
          image: parsedImage,
          existingTickets: store.complaints.filter(
            (c) => c.ticketId !== ticket.ticketId
          ),
        });

        const now = new Date().toISOString();
        ticket.aiAnalysis = aiAnalysis;
        ticket.category = aiAnalysis.category;
        ticket.urgencyScore = aiAnalysis.urgencyScore;
        ticket.priority = aiAnalysis.priority;
        if (!ticket.manuallyReassigned) {
          ticket.assignedDepartment = aiAnalysis.department;
        }
        ticket.updatedAt = now;
        ticket.activityLog.push({
          id: `log-reanalyze-${Date.now()}`,
          timestamp: now,
          actor: 'Campus Admin (AI Re-Run)',
          action: `Re-analyzed via Gemini AI: ${aiAnalysis.category} · ${aiAnalysis.urgencyScore}/10 (${aiAnalysis.priority})`,
        });

        await saveStore(store);
        res.json({
          complaint: ticket,
          notifications: store.notifications,
        });
      } catch (error) {
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Failed to re-analyze complaint.',
        });
      }
    }
  );

  app.patch('/api/complaints/:id', async (req: Request, res: Response) => {
    try {
      const store = await ensureStore();
      const index = store.complaints.findIndex(
        (c) => c.ticketId === req.params.id
      );
      if (index === -1) {
        res.status(404).json({ error: 'Complaint ticket not found.' });
        return;
      }

      const existing = store.complaints[index];
      const body = req.body as Record<string, unknown>;
      const now = new Date().toISOString();
      const createdNotifications: AppNotification[] = [];
      const updated: ComplaintTicket = {
        ...existing,
        activityLog: [...existing.activityLog],
      };

      if (typeof body.assignedDepartment === 'string') {
        if (
          !MAINTENANCE_DEPARTMENTS.includes(
            body.assignedDepartment as MaintenanceDepartment
          )
        ) {
          res.status(400).json({ error: 'Invalid maintenance department.' });
          return;
        }
        const nextDept = body.assignedDepartment as MaintenanceDepartment;
        if (nextDept !== existing.assignedDepartment) {
          updated.assignedDepartment = nextDept;
          updated.manuallyReassigned = true;
          if (updated.status === 'Submitted') {
            updated.status = 'Assigned';
          }
          updated.activityLog.push({
            id: `log-dept-${Date.now()}`,
            timestamp: now,
            actor: 'Campus Admin',
            action: `Department reassigned from ${existing.assignedDepartment} to ${nextDept}`,
          });
          createdNotifications.push(
            makeNotification(
              'assigned',
              'Department Assigned',
              `${updated.ticketId} manually assigned to ${nextDept}.`,
              updated.ticketId
            )
          );
        }
      }

      if (typeof body.status === 'string') {
        if (!COMPLAINT_STATUSES.includes(body.status as ComplaintStatus)) {
          res.status(400).json({ error: 'Invalid complaint status.' });
          return;
        }
        const nextStatus = body.status as ComplaintStatus;
        if (nextStatus !== existing.status) {
          updated.status = nextStatus;
          if (nextStatus === 'Resolved') {
            updated.resolvedAt = now;
          } else {
            updated.resolvedAt = null;
          }
          updated.activityLog.push({
            id: `log-status-${Date.now()}`,
            timestamp: now,
            actor: 'Campus Admin',
            action: `Status updated from ${existing.status} to ${nextStatus}`,
          });
          createdNotifications.push(
            makeNotification(
              nextStatus === 'Resolved' ? 'resolved' : 'status_changed',
              nextStatus === 'Resolved'
                ? 'Complaint Resolved'
                : 'Complaint Status Updated',
              `${updated.ticketId} status changed to ${nextStatus}.`,
              updated.ticketId
            )
          );
        }
      }

      if (typeof body.adminRemarks === 'string') {
        const remarks = sanitizeString(body.adminRemarks, MAX_TEXT_LEN);
        if (remarks !== existing.adminRemarks) {
          updated.adminRemarks = remarks;
          updated.activityLog.push({
            id: `log-remark-${Date.now()}`,
            timestamp: now,
            actor: 'Campus Admin',
            action: 'Administrator remarks updated',
            note: remarks,
          });
        }
      }

      if (typeof body.resolutionDetails === 'string') {
        const resolution = sanitizeString(body.resolutionDetails, MAX_TEXT_LEN);
        if (resolution !== existing.resolutionDetails) {
          updated.resolutionDetails = resolution;
          updated.activityLog.push({
            id: `log-res-${Date.now()}`,
            timestamp: now,
            actor: 'Campus Admin',
            action: 'Resolution details documented',
            note: resolution,
          });
        }
      }

      updated.updatedAt = now;
      store.complaints[index] = updated;
      if (createdNotifications.length > 0) {
        store.notifications = [
          ...createdNotifications,
          ...store.notifications,
        ].slice(0, 60);
      }

      await saveStore(store);

      res.json({
        complaint: updated,
        notifications: store.notifications,
        newNotifications: createdNotifications,
      });
    } catch (error) {
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Failed to update complaint ticket.',
      });
    }
  });

  app.delete('/api/complaints/:id', async (req: Request, res: Response) => {
    try {
      const store = await ensureStore();
      const before = store.complaints.length;
      store.complaints = store.complaints.filter(
        (c) => c.ticketId !== req.params.id
      );
      if (store.complaints.length === before) {
        res.status(404).json({ error: 'Complaint ticket not found.' });
        return;
      }
      await saveStore(store);
      res.json({
        complaints: store.complaints,
        notifications: store.notifications,
      });
    } catch (error) {
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Failed to delete complaint ticket.',
      });
    }
  });

  app.post(
    '/api/notifications/mark-read',
    async (req: Request, res: Response) => {
      try {
        const store = await ensureStore();
        const body = req.body as { id?: string; all?: boolean };
        store.notifications = store.notifications.map((n) => {
          if (body.all || (body.id && n.id === body.id)) {
            return { ...n, read: true };
          }
          return n;
        });
        await saveStore(store);
        res.json({ notifications: store.notifications });
      } catch (error) {
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Failed to mark notifications read.',
        });
      }
    }
  );

  app.post('/api/demo/reset', async (_req: Request, res: Response) => {
    try {
      const store = await ensureStore();
      const realTickets = store.complaints.filter((c) => !c.isDemo);
      store.complaints = [...realTickets, ...structuredClone(DEMO_COMPLAINTS)];
      const existingRealNotifs = store.notifications.filter(
        (n) => !n.id.startsWith('notif-demo-')
      );
      store.notifications = [
        ...existingRealNotifs,
        ...structuredClone(DEMO_NOTIFICATIONS),
      ];
      await saveStore(store);
      res.json({
        complaints: store.complaints,
        notifications: store.notifications,
      });
    } catch (error) {
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Failed to restore demo sample complaints.',
      });
    }
  });

  app.post('/api/demo/clear', async (_req: Request, res: Response) => {
    try {
      const store = await ensureStore();
      store.complaints = store.complaints.filter((c) => !c.isDemo);
      store.notifications = store.notifications.filter(
        (n) => !n.id.startsWith('notif-demo-')
      );
      await saveStore(store);
      res.json({
        complaints: store.complaints,
        notifications: store.notifications,
      });
    } catch (error) {
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Failed to clear demo sample complaints.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(
      `Campus Complaint Ticket Categorizer server running on http://0.0.0.0:${port}`
    );
  });
}

createServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
