export type WorkspaceRole = 'kepala' | 'tim_media';

export type ApprovalStatus = 'MENUNGGU' | 'DISETUJUI' | 'PERLU_REVISI';

export interface WorkspaceMember {
  uid: string;
  displayName: string;
  role: WorkspaceRole;
  joinedAt: string;
}

export interface CustomFieldLabels {
  status: string;
  caption: string;
  cta: string;
  hashtags: string;
  copyPaste: string;
  notes: string;
  customText2: string;
}

export interface CalendarSettings {
  contentPillars: string[];
  formats: string[];
  goals: string[];
  statuses: string[];
  includePillarInCalendar: boolean;
  includeFormatInCalendar: boolean;
  includeGoalInCalendar: boolean;
  fieldLabels: CustomFieldLabels;
  checkboxLabels: [string, string, string, string, string, string, string];
  ideaCharLimit: number;
  calendarStartDate: string;
  highlightDate: string;
  addExtraLineSpace: boolean;
}

export interface Workspace {
  id: string;
  name: string;
  institutionName: string;
  mainGoal: string;
  ownerId: string;
  ownerName: string;
  memberUids: string[];
  kepalaUids: string[];
  settings: CalendarSettings;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceInvite {
  id: string;
  workspaceId: string;
  workspaceName: string;
  ownerId: string;
  ownerName: string;
  inviteeEmail: string;
  role: WorkspaceRole;
  createdAt: string;
}

export interface ContentPost {
  id: string;
  postNumber: number;
  contentPillar: string;
  format: string;
  goal: string;
  idea: string;
  date: string;
  time: string;
  status: string;
  caption: string;
  cta: string;
  hashtags: string;
  notes: string;
  customText2: string;
  checks: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
  approvalStatus: ApprovalStatus;
  kepalaNotes: string;
  reviewedByUid: string;
  reviewedByName: string;
  reviewedAt: string;
  createdByUid: string;
  createdByName: string;
  updatedByUid: string;
  updatedByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ImportantDate {
  id: string;
  itemNumber: number;
  date: string;
  time: string;
  event: string;
  createdByUid: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface BrainDumpIdea {
  id: string;
  ideaNumber: number;
  contentPillar: string;
  format: string;
  goal: string;
  idea: string;
  linksToInspo: string;
  used: boolean;
  promotedPostId: string;
  createdByUid: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export type ActiveTab =
  | 'report'
  | 'schedule'
  | 'calendar'
  | 'detail'
  | 'dates'
  | 'braindump'
  | 'settings';
