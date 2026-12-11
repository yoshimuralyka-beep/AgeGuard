export type ScreenId =
  | 'onboarding'
  | 'login'
  | 'signup'
  | 'dashboard'
  | 'activity'
  | 'content-warning'
  | 'profiles'
  | 'settings';

export type TransitionType = 'none' | 'push' | 'push_back';

export type ChildId = string;

export type MayaRequestStatus = 'pending' | 'approved_30m' | 'whitelisted' | 'denied';

export type ActivityStatus = 'allowed' | 'blocked' | 'pending';

export interface LinkedOnlineAccount {
  id: string;
  platform: string;
  handle: string;
  status: 'Verified' | 'Monitored' | 'Restricted';
  category: string;
}

export interface ChildProfile {
  id: ChildId;
  name: string;
  age: number;
  grade: string;
  tier: string;
  tierSubtitle: string;
  device: string;
  screenTimeUsedLabel: string;
  screenTimeLimitLabel: string;
  screenTimePct: number;
  avatar: 'leo' | 'maya';
  initials: string;
  linkedAccounts: LinkedOnlineAccount[];
}

export interface ActivityLogEntry {
  id: string;
  title: string;
  category: string;
  childId: ChildId;
  childName: string;
  timestamp: string;
  status: ActivityStatus;
  icon: string;
  badgeText?: string;
  metaRight?: string;
  alertTitle?: string;
  alertDescription?: string;
  actionType?: 'rule' | 'diagnostics' | 'pending-playlist';
  isLiveNew?: boolean;
}

export interface ToastUndoAction {
  label?: string;
  onUndo: () => void;
}

export interface ToastMessage {
  id: number;
  message: string;
  icon?: string;
  variant?: 'default' | 'danger' | 'success';
  durationMs?: number;
  undoAction?: ToastUndoAction;
}

export interface GuardrailSettings {
  social: boolean;
  games: boolean;
  web: boolean;
  ai: boolean;
}

export interface TimeLimits {
  social: number;
  games: number;
  web: number;
}

export interface GuardianAccount {
  name: string;
  username: string;
  email: string;
  rememberDevice: boolean;
  isDemoAccount?: boolean;
}

export interface GuardianPreferences {
  biometricLaunch: boolean;
  tamperAlerts: boolean;
  realtimeAlerts: boolean;
  dailyDigest: boolean;
  digestTime: string;
  smsFallback: boolean;
  protectionStrength: string;
  syncRate: string;
}

export interface ContentCheckResult {
  query: string;
  verdict: 'allowed' | 'restricted' | 'caution' | 'unknown';
  headline: string;
  ageGuidance: string;
  reason: string;
  recommendation: string;
}

export interface SavedContentRule {
  id: string;
  name: string;
  childId: ChildId;
  childName: string;
  rule: 'allowed' | 'blocked';
  addedAt: string;
}
