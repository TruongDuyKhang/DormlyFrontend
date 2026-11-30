// app/(platform)/platform/operations/tickets/_components/types.ts
import type {
  TicketAllowedAction,
  TicketCloseReason,
  TicketReopenRequestDto,
  TicketStatus as BackendTicketStatus,
} from '@/types/models';

export type TicketPriority = 'high' | 'medium' | 'low';
export type TicketStatus =
  | 'pending'
  | 'assigned'
  | 'in_progress'
  | 'done'
  | 'closed'
  | 'rejected';
export type TicketCategory =
  | 'electrical'
  | 'ac'
  | 'plumbing'
  | 'internet'
  | 'lock'
  | 'bathroom'
  | 'maintenance'
  | 'facility'
  | 'roommate'
  | 'security'
  | 'billing'
  | 'transfer'
  | 'other';

export interface Attachment {
  id: string;
  fileName: string;
  fileUrl: string;
  fileType: 'image' | 'video' | 'document';
  fileSize: number;
  uploadedAt: string;
}

export interface TicketComment {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: 'student' | 'manager' | 'admin' | 'technician' | 'staff';
  content: string;
  internal?: boolean;
  createdAt: string;
  attachments?: Attachment[];
}

export interface TicketTimeline {
  id: string;
  action: string;
  description: string;
  author: string;
  authorRole: string;
  timestamp: string;
  icon?: string;
}

export interface TicketAssigneeInfo {
  id: string;
  name: string;
  email?: string;
  role: 'manager' | 'technician' | 'admin';
  avatar?: string;
}

export interface Ticket {
  id: string;
  code: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority | null;
  status: TicketStatus;
  backendStatus: BackendTicketStatus;
  blockId: string;
  blockName: string;
  floorLevel: number;
  roomNumber: string;
  createdBy: {
    id: string;
    name: string;
    studentId: string;
    avatar?: string;
  };
  assignedTo?: TicketAssigneeInfo;
  assignees: TicketAssigneeInfo[];
  assignedBy?: {
    id: string;
    name: string;
  };
  attachments: Attachment[];
  comments: TicketComment[];
  timeline: TicketTimeline[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  closedAt?: string;
  rejectedReason?: string;
  resolutionNote?: string;
  deadline?: string;

  // Phase 3 fields
  version: number;
  cycleNo?: number | null;
  allowedActions?: TicketAllowedAction[];
  responseDueAt?: string | null;
  resolutionDueAt?: string | null;
  confirmationDueAt?: string | null;
  confirmationRemindedAt?: string | null;
  reopenEligibleUntil?: string | null;
  closeReason?: TicketCloseReason | null;
  pendingReopenRequest?: boolean;
  needsReassignment?: boolean;
  reopenRequest?: TicketReopenRequestDto | null;
  replayed?: boolean | null;
}

export interface FilterOptions {
  blockId: string;
  floorLevel: string;
  roomNumber: string;
  category: string;
  priority: string;
  status: string;
  dateFrom: string;
  dateTo: string;
}
