import type { ShareScope } from './share-link';

// What a share link shows (3.11, FR-ID-04): the rows of the share_*_v views (migration 0033), as the page reads them. Only
// what the owner chose to share, and never money, contracts, the owner, identity numbers, storage paths or photos.

export type SharedPhaseStatus = 'not_started' | 'in_progress' | 'closing' | 'done' | 'blocked';
export type SharedTaskStatus = 'todo' | 'doing' | 'done';
export type SharedItemResult = 'ok' | 'issue' | 'na';

export interface SharedInfo {
  name: string;
  city: string | null;
  projectType: 'new' | 'add_floor';
  /** What this link includes. */
  scope: ShareScope[];
  /** ISO timestamp: when the link stops working. */
  expiresAt: string;
}

export interface SharedPhase {
  id: string;
  position: number;
  name: string;
  status: SharedPhaseStatus;
  plannedStart: string | null;
  plannedEnd: string | null;
  actualStart: string | null;
  actualEnd: string | null;
}

export interface SharedTask {
  phaseId: string | null;
  title: string;
  status: SharedTaskStatus;
  dueDate: string | null;
}

export interface SharedChecklist {
  id: string;
  phaseId: string | null;
  phaseName: string | null;
  kind: string;
  title: string;
  status: 'open' | 'completed';
  /** «unreviewed»: the template has not been approved by an engineer (said on the page). */
  templateStatus: 'unreviewed' | 'approved';
  createdAt: string;
  completedAt: string | null;
}

export interface SharedChecklistItem {
  id: string;
  checklistId: string;
  position: number;
  text: string;
  /** null = not checked yet. */
  result: SharedItemResult | null;
  note: string | null;
  responsible: string | null;
  recheckOn: string | null;
  checkedAt: string | null;
  /** Said on the page; the photo itself is not shared. */
  requiresPhoto: boolean;
}

export interface SharedIssue {
  id: string;
  phaseId: string | null;
  kind: string;
  severity: 'minor' | 'major' | 'critical';
  status: 'open' | 'in_progress' | 'closed';
  title: string;
  location: string | null;
  responsible: string | null;
  description: string | null;
  dueOn: string | null;
  startedAt: string | null;
  closedAt: string | null;
  createdAt: string;
}

export interface SharedPour {
  id: string;
  phaseId: string | null;
  pouredOn: string;
  location: string;
  /** Decimal text ("30.000"), never a JS number. */
  qtyM3: string;
  supplier: string;
  cubeSamples: number;
  mixRef: string | null;
  deliveryRef: string | null;
  curingUntil: string | null;
  formworkOn: string | null;
  curingDoneAt: string | null;
  formworkDoneAt: string | null;
  note: string | null;
  createdAt: string;
}

export interface SharedReportData {
  info: SharedInfo;
  phases: SharedPhase[];
  tasks: SharedTask[];
  checklists: SharedChecklist[];
  items: SharedChecklistItem[];
  issues: SharedIssue[];
  pours: SharedPour[];
}
