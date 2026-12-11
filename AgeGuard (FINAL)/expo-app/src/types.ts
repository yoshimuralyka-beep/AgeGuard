export type ScreenId =
  | 'phone-setup'
  | 'child-setup'
  | 'onboarding'
  | 'login'
  | 'signup'
  | 'initial-child-setup'
  | 'initial-child-pairing'
  | 'dashboard'
  | 'activity'
  | 'content-warning'
  | 'profiles'
  | 'add-child'
  | 'settings';

export type DeviceRole = 'parent' | 'child' | null;
export type StartupPhase = 'loading' | 'splash' | 'ready';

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

export type ChildGender = 'Prefer not to say' | 'Girl' | 'Boy' | 'Non-binary';

export interface AddChildDraft {
  name: string;
  ageInput: string;
  gender: ChildGender;
  photoUri?: string;
}

export interface ChildProfile {
  id: ChildId;
  name: string;
  age: number;
  gender?: string;
  photoUri?: string;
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

export interface PairingTokenPayload {
  app: 'ageguard';
  v: 1;
  tokenId: string;
  shortCode: string;
  childId: ChildId;
  childName: string;
  childAge: number;
  childTier: string;
  parentName: string;
  issuedAt: number;
  expiresAt: number;
  mode: 'local-simulation';
}

export interface ActivePairingToken {
  payload: PairingTokenPayload;
  qrValue: string;
}

export interface SimulatedPairingRecord {
  id: string;
  childId: ChildId;
  childName: string;
  parentName: string;
  tokenId: string;
  shortCode: string;
  pairedAt: number;
  deviceLabel: string;
  mode: 'local-simulation';
  isDemo?: boolean;
  pairingSource?: 'demo' | 'scanner';
}

export type PairingValidationStatus = 'valid' | 'invalid' | 'expired' | 'already-used';

export interface PairingValidationResult {
  ok: boolean;
  status: PairingValidationStatus;
  payload?: PairingTokenPayload;
  title: string;
  message: string;
}

export type ActivityDateGroup = 'Today' | 'Yesterday' | 'Earlier';

export interface ActivityLogEntry {
  id: string;
  title: string;
  category: string;
  childId: ChildId;
  childName: string;
  timestamp: string;
  dateGroup?: ActivityDateGroup;
  durationMinutes?: number;
  sampleKey?: string;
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
  phoneNumber?: string;
  phoneVerified?: boolean;
  photoUri?: string;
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
