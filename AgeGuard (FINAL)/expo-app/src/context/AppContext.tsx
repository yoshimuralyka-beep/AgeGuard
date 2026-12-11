import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import {
  ActivePairingToken,
  ActivityLogEntry,
  ActivityStatus,
  AddChildDraft,
  ChildId,
  ChildProfile,
  ContentCheckResult,
  DeviceRole,
  GuardianAccount,
  GuardianPreferences,
  GuardrailSettings,
  LinkedOnlineAccount,
  MayaRequestStatus,
  PairingValidationResult,
  SavedContentRule,
  ScreenId,
  SimulatedPairingRecord,
  StartupPhase,
  TimeLimits,
  ToastMessage,
  ToastUndoAction,
  TransitionType,
} from '../types';
import { normalizePhoneNumber, validatePhoneNumber } from '../services/phoneVerification';
import {
  createSimulatedPairingToken,
  getRecommendedTierForAge,
  validateScannedPairingPayload,
} from '../services/qrPairing';
import {
  evaluateContentCheckForChild,
  evaluateSafetyDecision,
  SafetyContentCategory,
} from '../services/safetyDecisionEngine';
import { hashSecret } from '../utils/security';

const STORAGE_KEY_STATE = 'ageguard_family_state_v2';
const SECURE_KEY_SECRETS = 'ageguard_guardian_secrets_v2';

const DEFAULT_DEMO_PASSWORD_HASH = hashSecret('guardian2025');
const DEFAULT_DEMO_PIN_HASH = hashSecret('2580');

export interface DeletedChildSnapshot {
  profile: ChildProfile;
  guardrails: GuardrailSettings;
  timeLimits: TimeLimits;
  overrideMinutes: number;
  locked: boolean;
  pairedDevice?: SimulatedPairingRecord;
  wasChildDevicePairing?: boolean;
  previousSelectedChild: ChildId;
}

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  pin?: string;
  phoneNumber?: string;
  phoneVerified?: boolean;
}

interface AppContextValue {
  isHydrated: boolean;
  startupPhase: StartupPhase;
  isFirstLaunch: boolean;
  deviceRole: DeviceRole;
  selectDeviceRole: (role: 'parent' | 'child') => void;
  clearDeviceRole: () => void;
  hasCompletedOnboarding: boolean;
  completeOnboarding: (nextScreen?: 'login' | 'signup') => void;
  resetOnboarding: () => void;
  resetFirstLaunchTourForDev: () => void;
  initialChildSetupPending: boolean;
  setInitialChildSetupPending: (pending: boolean) => void;

  sessionValid: boolean;
  sessionExpiredReason: string | null;
  authLoading: boolean;

  screen: ScreenId;
  transitionType: TransitionType;
  navigate: (to: ScreenId, transition?: TransitionType) => void;

  selectedChild: ChildId;
  setSelectedChild: (child: ChildId) => void;

  addChildDraft: AddChildDraft;
  setAddChildDraft: React.Dispatch<React.SetStateAction<AddChildDraft>>;
  resetAddChildDraft: () => void;

  childProfiles: Record<ChildId, ChildProfile>;
  addChildProfile: (input: {
    name: string;
    age: number;
    device: string;
    tier: string;
    gender?: string;
    photoUri?: string;
  }) => { ok: boolean; profile?: ChildProfile; error?: string };
  updateChildProfile: (
    childId: ChildId,
    updates: Partial<
      Pick<ChildProfile, 'name' | 'age' | 'device' | 'tier' | 'gender' | 'photoUri'>
    >
  ) => { ok: boolean; previousProfile?: ChildProfile; error?: string };
  restoreChildSnapshot: (previousProfile: ChildProfile) => void;
  deleteChildProfile: (
    childId: ChildId
  ) => { ok: boolean; snapshot?: DeletedChildSnapshot; error?: string };
  restoreDeletedChild: (snapshot: DeletedChildSnapshot) => void;
  loadSampleFamilyData: () => void;

  activePairingTokens: Record<ChildId, ActivePairingToken>;
  parentPairedDevices: Record<ChildId, SimulatedPairingRecord>;
  childDevicePairing: SimulatedPairingRecord | null;
  generatePairingTokenForChild: (childId: ChildId) => ActivePairingToken | null;
  verifyAndPairChildDevice: (rawQrOrCode: string) => PairingValidationResult;
  completeDemoPairingForChild: (
    childId: ChildId,
    token?: ActivePairingToken
  ) => SimulatedPairingRecord | null;
  unpairChildDevice: (
    childId?: ChildId
  ) => { record: SimulatedPairingRecord; wasChildDevicePairing: boolean } | null;
  restorePairedDevice: (
    record: SimulatedPairingRecord,
    restoreChildDevice?: boolean
  ) => void;

  addLinkedAccount: (
    childId: ChildId,
    account: Omit<LinkedOnlineAccount, 'id'>
  ) => { ok: boolean; account?: LinkedOnlineAccount; error?: string };
  updateLinkedAccount: (
    childId: ChildId,
    accountId: string,
    updates: Partial<LinkedOnlineAccount>
  ) => void;
  removeLinkedAccount: (
    childId: ChildId,
    accountId: string
  ) => { account: LinkedOnlineAccount; index: number } | null;
  restoreLinkedAccount: (
    childId: ChildId,
    account: LinkedOnlineAccount,
    index?: number
  ) => void;

  savedContentRules: SavedContentRule[];
  addSavedContentRule: (input: {
    name: string;
    childId: ChildId;
    rule: 'allowed' | 'blocked';
  }) => { ok: boolean; item?: SavedContentRule; error?: string };
  removeSavedContentRule: (
    id: string
  ) => { item: SavedContentRule; index: number } | null;
  restoreSavedContentRule: (item: SavedContentRule, index?: number) => void;

  activities: ActivityLogEntry[];
  liveStreamActive: boolean;
  setLiveStreamActive: (active: boolean) => void;
  pushActivity: (entry: Omit<ActivityLogEntry, 'id' | 'timestamp' | 'isLiveNew'>) => string;
  triggerSampleActivity: () => {
    ok: boolean;
    count: number;
    childCount: number;
  };
  removeActivityById: (
    id: string
  ) => { entry: ActivityLogEntry; index: number } | null;
  restoreActivityEntry: (entry: ActivityLogEntry, index?: number) => void;
  resolvePlaylistActivity: (status: ActivityStatus) => void;
  resolveActivityRequest: (id: string, status: ActivityStatus) => void;

  isAuthenticated: boolean;
  unauthorizedPromptOpen: boolean;
  setUnauthorizedPromptOpen: (open: boolean) => void;
  ensureParentAuthorized: () => boolean;
  guardianAccount: GuardianAccount;
  updateGuardianProfile: (
    updates: Partial<
      Pick<
        GuardianAccount,
        'name' | 'email' | 'username' | 'phoneNumber' | 'phoneVerified' | 'photoUri'
      >
    >
  ) => void;
  restoreGuardianAccount: (previous: GuardianAccount) => void;
  updateGuardianPin: (newPin: string) => void;
  restoreGuardianPinHash: (prevHash: string) => void;
  pinHash: string;
  hasCustomPin: boolean;
  verifyPin: (pin: string) => boolean;
  authenticateUser: (
    identifier: string,
    password: string,
    rememberDevice: boolean
  ) => { ok: boolean; error?: string };
  registerUser: (input: RegisterInput) => { ok: boolean; error?: string };
  authenticateWithBiometrics: () => void;
  resetGuardianPassword: (newPassword: string) => void;
  signOut: () => void;
  disconnectAllDevices: () => void;

  guardianPreferences: GuardianPreferences;
  updateGuardianPreferences: (updates: Partial<GuardianPreferences>) => void;

  tamperLockArmed: boolean;
  setTamperLockArmed: (val: boolean) => void;

  bedtimeActive: boolean;
  setBedtimeActive: (val: boolean) => void;

  netPaused: boolean;
  setNetPaused: (val: boolean) => void;

  mayaRequestStatus: MayaRequestStatus;
  setMayaRequestStatus: (status: MayaRequestStatus) => void;

  playlistRequestStatus: ActivityStatus;
  setPlaylistRequestStatus: (status: ActivityStatus) => void;

  notificationsRead: boolean;
  setNotificationsRead: (val: boolean) => void;
  readNotificationIds: string[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (ids: string[]) => void;

  leoLocked: boolean;
  setLeoLocked: (val: boolean) => void;
  lockedChildren: Record<ChildId, boolean>;
  setChildLocked: (childId: ChildId, locked: boolean) => void;

  guardrails: Record<ChildId, GuardrailSettings>;
  toggleGuardrail: (child: ChildId, key: keyof GuardrailSettings) => boolean;
  setGuardrailsForChild: (child: ChildId, next: GuardrailSettings) => void;

  overrideMinutes: Record<ChildId, number>;
  addOverrideMinutes: (child: ChildId, mins: number) => number;
  clearOverrideMinutes: (child: ChildId) => void;

  timeLimits: Record<ChildId, TimeLimits>;
  updateTimeLimits: (child: ChildId, limits: TimeLimits) => void;

  checkContentSafety: (query: string, childId: ChildId) => ContentCheckResult;

  toast: ToastMessage | null;
  showToast: (
    message: string,
    icon?: string,
    variant?: 'default' | 'danger' | 'success',
    undoAction?: ToastUndoAction,
    durationMs?: number
  ) => void;
  dismissToast: () => void;
  triggerToastUndo: () => void;
}

const TIER_SUBTITLES: Record<string, string> = {
  'Junior Guard (6–9 yrs)': 'Safe for ages 6–9 · Only kid-friendly content allowed',
  'Pre-Teen Guard (10–11 yrs)': 'Safe for ages 10–11 · Social media & mature games blocked',
  'Teen Guard (12–14 yrs)': 'Safe for ages 12–14 · Mature 16+ apps & adult sites blocked',
  'Youth Guard (15–17 yrs)': 'Safe for ages 15–17 · Explicit adult & unsafe sites blocked',
};

const INITIAL_CHILD_PROFILES: Record<ChildId, ChildProfile> = {
  Leo: {
    id: 'Leo',
    name: 'Leo Jenkins',
    age: 12,
    tier: 'Teen Guard (12–14 yrs)',
    tierSubtitle: 'Safe for ages 12–14 · Mature 16+ apps & adult sites blocked',
    device: 'Galaxy Tab S9 · iPhone 13',
    screenTimeUsedLabel: '1h 45m',
    screenTimeLimitLabel: '3h daily limit',
    screenTimePct: 58,
    avatar: 'leo',
    initials: 'LJ',
    linkedAccounts: [
      {
        id: 'acc-leo-1',
        platform: 'Google Workspace for Education',
        handle: 'leo.jenkins@oakridge.edu',
        status: 'Verified',
        category: 'School',
      },
      {
        id: 'acc-leo-2',
        platform: 'Roblox Family Account',
        handle: '@LeoBuilder12',
        status: 'Monitored',
        category: 'Gaming',
      },
      {
        id: 'acc-leo-3',
        platform: 'Discord Web',
        handle: 'leo_j#0412',
        status: 'Restricted',
        category: 'Social (13+)',
      },
    ],
  },
  Maya: {
    id: 'Maya',
    name: 'Maya Jenkins',
    age: 8,
    tier: 'Junior Guard (6–9 yrs)',
    tierSubtitle: 'Safe for ages 6–9 · Only kid-friendly content allowed',
    device: 'iPad Mini',
    screenTimeUsedLabel: '45m',
    screenTimeLimitLabel: '1h 30m daily limit',
    screenTimePct: 50,
    avatar: 'maya',
    initials: 'MJ',
    linkedAccounts: [
      {
        id: 'acc-maya-1',
        platform: 'Khan Academy Kids',
        handle: 'maya.jenkins@oakridge.edu',
        status: 'Verified',
        category: 'Education',
      },
      {
        id: 'acc-maya-2',
        platform: 'YouTube Kids',
        handle: 'Maya Supervised Profile',
        status: 'Monitored',
        category: 'Media',
      },
    ],
  },
};

const INITIAL_SAVED_RULES: SavedContentRule[] = [
  {
    id: 'rule-1',
    name: 'Khan Academy',
    childId: 'Maya',
    childName: 'Maya',
    rule: 'allowed',
    addedAt: 'Saved for school',
  },
  {
    id: 'rule-2',
    name: 'Discord Web',
    childId: 'Leo',
    childName: 'Leo',
    rule: 'blocked',
    addedAt: 'Blocked (13+)',
  },
];

const INITIAL_ACTIVITIES: ActivityLogEntry[] = [
  {
    id: 'act-1',
    title: 'Roblox',
    category: 'Gaming',
    childId: 'Leo',
    childName: 'Leo',
    timestamp: '16:40',
    dateGroup: 'Today',
    durationMinutes: 45,
    status: 'allowed',
    icon: 'sports_esports',
    badgeText: 'Allowed · Safe for Leo',
    metaRight: '45 mins',
  },
  {
    id: 'act-2',
    title: 'Discord Web Invite',
    category: 'Social Media · Ages 13+',
    childId: 'Leo',
    childName: 'Leo',
    timestamp: '15:42',
    dateGroup: 'Today',
    durationMinutes: 0,
    status: 'blocked',
    icon: 'forum',
    alertTitle: 'Blocked by Under-13 protection',
    alertDescription:
      'Intended for ages 13+. Blocked unless you approve it.',
    actionType: 'rule',
  },
  {
    id: 'act-3',
    title: 'Art & Craft Studio Channel',
    category: 'Video Channel',
    childId: 'Maya',
    childName: 'Maya',
    timestamp: '14:15',
    dateGroup: 'Today',
    durationMinutes: 0,
    status: 'pending',
    icon: 'smart_display',
    actionType: 'pending-playlist',
  },
  {
    id: 'act-4',
    title: 'Khan Academy',
    category: 'School & Learning',
    childId: 'Maya',
    childName: 'Maya',
    timestamp: '12:04',
    dateGroup: 'Today',
    durationMinutes: 45,
    status: 'allowed',
    icon: 'school',
    badgeText: 'Allowed · Learning',
    metaRight: '45 mins',
  },
  {
    id: 'act-6',
    title: 'Google Classroom',
    category: 'School & Learning',
    childId: 'Leo',
    childName: 'Leo',
    timestamp: '10:15',
    dateGroup: 'Today',
    durationMinutes: 60,
    status: 'allowed',
    icon: 'menu_book',
    badgeText: 'Allowed · Schoolwork',
    metaRight: '1h',
  },
  {
    id: 'act-5',
    title: 'Unknown App Download',
    category: 'Device Safety Check',
    childId: 'Leo',
    childName: 'Leo',
    timestamp: '18:30',
    dateGroup: 'Yesterday',
    durationMinutes: 0,
    status: 'blocked',
    icon: 'security',
    alertTitle: 'Unverified app install stopped',
    alertDescription:
      'Apps outside the official store are blocked for safety.',
    actionType: 'diagnostics',
  },
  {
    id: 'act-7',
    title: 'YouTube Kids',
    category: 'Videos & Audio',
    childId: 'Maya',
    childName: 'Maya',
    timestamp: '17:10',
    dateGroup: 'Yesterday',
    durationMinutes: 30,
    status: 'allowed',
    icon: 'smart_display',
    badgeText: 'Allowed · Safe Video',
    metaRight: '30 mins',
  },
  {
    id: 'act-8',
    title: 'Scratch Coding',
    category: 'School & Learning',
    childId: 'Leo',
    childName: 'Leo',
    timestamp: 'Mon · 16:05',
    dateGroup: 'Earlier',
    durationMinutes: 40,
    status: 'allowed',
    icon: 'school',
    badgeText: 'Allowed · Learning',
    metaRight: '40 mins',
  },
];

const INITIAL_GUARDIAN_ACCOUNT: GuardianAccount = {
  name: 'Sarah Jenkins',
  username: 'sarah.jenkins',
  email: 'sarah.jenkins@example.com',
  rememberDevice: true,
  isDemoAccount: true,
};

const INITIAL_ADD_CHILD_DRAFT: AddChildDraft = {
  name: '',
  ageInput: '10',
  gender: 'Prefer not to say',
  photoUri: undefined,
};

const INITIAL_PREFERENCES: GuardianPreferences = {
  biometricLaunch: true,
  tamperAlerts: true,
  realtimeAlerts: true,
  dailyDigest: true,
  digestTime: '20:00',
  smsFallback: true,
  protectionStrength: 'Balanced Protection (Recommended)',
  syncRate: 'Every 2 Minutes (Recommended)',
};

const SIMULATED_LIVE_EVENTS: Array<
  Omit<ActivityLogEntry, 'id' | 'timestamp' | 'isLiveNew'>
> = [
  {
    sampleKey: 'sample-pbs-science',
    title: 'PBS Kids Science Lab',
    category: 'School & Learning',
    childId: 'Maya',
    childName: 'Maya',
    dateGroup: 'Today',
    durationMinutes: 15,
    status: 'allowed',
    icon: 'science',
    badgeText: 'Allowed · Kid-Friendly',
    metaRight: '15 mins',
  },
  {
    sampleKey: 'sample-minecraft-creative',
    title: 'Minecraft Creative Mode',
    category: 'Gaming',
    childId: 'Leo',
    childName: 'Leo',
    dateGroup: 'Today',
    durationMinutes: 25,
    status: 'allowed',
    icon: 'sports_esports',
    badgeText: 'Allowed · Safe Play',
    metaRight: '25 mins',
  },
  {
    sampleKey: 'sample-tiktok-block',
    title: 'TikTok Web Link',
    category: 'Social Media · Ages 13+',
    childId: 'Leo',
    childName: 'Leo',
    dateGroup: 'Today',
    durationMinutes: 0,
    status: 'blocked',
    icon: 'block',
    alertTitle: 'Social app blocked by age rules',
    alertDescription: 'Intended for ages 13+ and blocked under current rules.',
    actionType: 'rule',
  },
  {
    sampleKey: 'sample-spotify-storytime',
    title: 'Spotify Kids Storytime',
    category: 'Audio & Stories',
    childId: 'Maya',
    childName: 'Maya',
    dateGroup: 'Today',
    durationMinutes: 20,
    status: 'allowed',
    icon: 'headphones',
    badgeText: 'Allowed · Safe Audio',
    metaRight: '20 mins',
  },
  {
    sampleKey: 'sample-ai-chat-block',
    title: 'Unmoderated AI Chat Site',
    category: 'AI Safety Filter',
    childId: 'Leo',
    childName: 'Leo',
    dateGroup: 'Today',
    durationMinutes: 0,
    status: 'blocked',
    icon: 'smart_toy',
    alertTitle: 'Unfiltered chat website blocked',
    alertDescription: 'External AI chat sites without child filters are off.',
    actionType: 'diagnostics',
  },
  {
    sampleKey: 'sample-duolingo-kids',
    title: 'Duolingo ABC',
    category: 'School & Learning',
    childId: 'Maya',
    childName: 'Maya',
    dateGroup: 'Today',
    durationMinutes: 10,
    status: 'allowed',
    icon: 'school',
    badgeText: 'Allowed · Learning',
    metaRight: '10 mins',
  },
];

function formatDurationMinutes(totalMins: number): string {
  const safe = Math.max(0, Math.round(totalMins));
  if (safe === 0) return '0m';
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

function formatDailyLimitLabel(totalMins: number): string {
  return `${formatDurationMinutes(totalMins)} daily limit`;
}

function formatNowTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function sanitizeHydratedChildProfiles(
  raw: Record<string, unknown>
): Record<ChildId, ChildProfile> {
  const normalized: Record<ChildId, ChildProfile> = {};
  for (const [id, value] of Object.entries(raw)) {
    if (!value || typeof value !== 'object') continue;
    const legacy = value as Record<string, unknown> & Partial<ChildProfile>;
    if (typeof legacy.name !== 'string') continue;

    // Safely strip legacy school-grade values from previously saved profiles
    const copy: Record<string, unknown> = { ...legacy };
    delete copy.grade;

    const age =
      typeof legacy.age === 'number' && Number.isFinite(legacy.age) ? legacy.age : 10;
    const tier =
      typeof legacy.tier === 'string' && legacy.tier
        ? legacy.tier
        : getRecommendedTierForAge(age);

    normalized[id] = {
      ...(copy as Partial<ChildProfile>),
      id: typeof legacy.id === 'string' ? legacy.id : id,
      name: legacy.name,
      age,
      tier,
      tierSubtitle:
        typeof legacy.tierSubtitle === 'string' && legacy.tierSubtitle
          ? legacy.tierSubtitle
          : TIER_SUBTITLES[tier] || 'Protected under family safety settings',
      device:
        typeof legacy.device === 'string' && legacy.device
          ? legacy.device
          : 'Child device',
      screenTimeUsedLabel:
        typeof legacy.screenTimeUsedLabel === 'string' ? legacy.screenTimeUsedLabel : '0m',
      screenTimeLimitLabel:
        typeof legacy.screenTimeLimitLabel === 'string'
          ? legacy.screenTimeLimitLabel
          : age <= 9
          ? '1h 30m daily limit'
          : '2h 30m daily limit',
      screenTimePct:
        typeof legacy.screenTimePct === 'number' && Number.isFinite(legacy.screenTimePct)
          ? legacy.screenTimePct
          : 0,
      avatar:
        legacy.avatar === 'leo' || legacy.avatar === 'maya'
          ? legacy.avatar
          : age <= 9
          ? 'maya'
          : 'leo',
      initials:
        typeof legacy.initials === 'string' && legacy.initials
          ? legacy.initials
          : legacy.name.slice(0, 2).toUpperCase(),
      linkedAccounts: Array.isArray(legacy.linkedAccounts) ? legacy.linkedAccounts : [],
    };
  }
  return normalized;
}

/**
 * Hardware-backed SecureStore access ONLY — never falls back to writing secrets into AsyncStorage.
 */
async function readHardwareSecureItem(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writeHardwareSecureItem(key: string, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    // Do not fall back to unencrypted AsyncStorage for credential hashes
  }
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isHydrated, setIsHydrated] = useState(false);
  const [startupPhase, setStartupPhase] = useState<StartupPhase>('splash');
  const [isFirstLaunch, setIsFirstLaunch] = useState(true);
  const [deviceRole, setDeviceRole] = useState<DeviceRole>(null);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [initialChildSetupPending, setInitialChildSetupPending] = useState(false);
  const [sessionValid, setSessionValid] = useState(false);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);
  const [sessionExpiredReason, setSessionExpiredReason] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [screen, setScreen] = useState<ScreenId>('phone-setup');
  const [transitionType, setTransitionType] = useState<TransitionType>('none');
  const [selectedChild, setSelectedChild] = useState<ChildId>('Leo');

  const [childProfiles, setChildProfiles] =
    useState<Record<ChildId, ChildProfile>>(INITIAL_CHILD_PROFILES);

  const [savedContentRules, setSavedContentRules] =
    useState<SavedContentRule[]>(INITIAL_SAVED_RULES);

  const [activities, setActivities] = useState<ActivityLogEntry[]>(INITIAL_ACTIVITIES);
  const [liveStreamActive, setLiveStreamActive] = useState(true);
  const simIndexRef = useRef(0);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [unauthorizedPromptOpen, setUnauthorizedPromptOpen] = useState(false);
  const authGuardRef = useRef({
    deviceRole: null as DeviceRole,
    isAuthenticated: false,
    sessionValid: false,
    hasCompletedOnboarding: false,
  });
  authGuardRef.current = {
    deviceRole,
    isAuthenticated,
    sessionValid,
    hasCompletedOnboarding,
  };

  const [guardianAccount, setGuardianAccount] =
    useState<GuardianAccount>(INITIAL_GUARDIAN_ACCOUNT);
  const [passwordHash, setPasswordHash] = useState<string>(DEFAULT_DEMO_PASSWORD_HASH);
  const [pinHash, setPinHash] = useState<string>(DEFAULT_DEMO_PIN_HASH);
  const [hasCustomPin, setHasCustomPin] = useState<boolean>(false);

  const [guardianPreferences, setGuardianPreferences] =
    useState<GuardianPreferences>(INITIAL_PREFERENCES);

  const [tamperLockArmed, setTamperLockArmed] = useState(true);
  const [bedtimeActive, setBedtimeActive] = useState(false);
  const [netPaused, setNetPaused] = useState(false);
  const [mayaRequestStatus, setMayaRequestStatus] = useState<MayaRequestStatus>('pending');
  const [playlistRequestStatus, setPlaylistRequestStatus] =
    useState<ActivityStatus>('pending');
  const [notificationsRead, setNotificationsRead] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [lockedChildren, setLockedChildren] = useState<Record<ChildId, boolean>>({
    Leo: false,
    Maya: false,
  });

  const [guardrails, setGuardrails] = useState<Record<ChildId, GuardrailSettings>>({
    Leo: { social: true, games: true, web: true, ai: true },
    Maya: { social: true, games: true, web: true, ai: true },
  });

  const [overrideMinutes, setOverrideMinutes] = useState<Record<ChildId, number>>({
    Leo: 0,
    Maya: 0,
  });

  const [timeLimits, setTimeLimits] = useState<Record<ChildId, TimeLimits>>({
    Leo: { social: 45, games: 75, web: 60 },
    Maya: { social: 0, games: 45, web: 45 },
  });

  const [activePairingTokens, setActivePairingTokens] = useState<
    Record<ChildId, ActivePairingToken>
  >({});
  const [usedPairingTokenIds, setUsedPairingTokenIds] = useState<string[]>([]);
  const [parentPairedDevices, setParentPairedDevices] = useState<
    Record<ChildId, SimulatedPairingRecord>
  >({});
  const [childDevicePairing, setChildDevicePairing] =
    useState<SimulatedPairingRecord | null>(null);
  const [addChildDraft, setAddChildDraft] =
    useState<AddChildDraft>(INITIAL_ADD_CHILD_DRAFT);

  const resetAddChildDraft = useCallback(() => {
    setAddChildDraft(INITIAL_ADD_CHILD_DRAFT);
  }, []);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const executedUndoIdsRef = useRef<Set<number>>(new Set());

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (
      message: string,
      icon = 'check_circle',
      variant: 'default' | 'danger' | 'success' = 'default',
      undoAction?: ToastUndoAction,
      durationMs?: number
    ) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      const effectiveDuration =
        durationMs ?? (undoAction ? 3600 : variant === 'danger' ? 3200 : 2200);
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToast({
        id,
        message,
        icon,
        variant,
        durationMs: effectiveDuration,
        undoAction,
      });
      toastTimerRef.current = setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
      }, effectiveDuration);
    },
    []
  );

  // Hydrate persisted family state and evaluate launch flow on startup
  useEffect(() => {
    let active = true;
    let splashTimer: ReturnType<typeof setTimeout> | null = null;

    async function loadPersistedState() {
      const startTime = Date.now();
      let nextOnboarding = false;
      let nextInitialChildSetupPending = false;
      let nextProfileCount = Object.keys(INITIAL_CHILD_PROFILES).length;
      let nextRole: DeviceRole = null;
      let nextAuth = false;
      let nextSessionValid = false;
      let nextExpiredReason: string | null = null;
      let detectedFirstLaunch = true;

      try {
        const [rawState, rawSecrets] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY_STATE),
          readHardwareSecureItem(SECURE_KEY_SECRETS),
        ]);

        if (!active) return;

        if (rawState) {
          const parsed = JSON.parse(rawState);
          if (parsed.deviceRole === 'parent' || parsed.deviceRole === 'child') {
            nextRole = parsed.deviceRole;
          }
          if (typeof parsed.hasCompletedOnboarding === 'boolean') {
            nextOnboarding = parsed.hasCompletedOnboarding;
          }
          if (typeof parsed.initialChildSetupPending === 'boolean') {
            nextInitialChildSetupPending = parsed.initialChildSetupPending;
          }
          detectedFirstLaunch = !nextOnboarding;

          if (parsed.childProfiles && typeof parsed.childProfiles === 'object') {
            const sanitizedProfiles = sanitizeHydratedChildProfiles(
              parsed.childProfiles as Record<string, unknown>
            );
            setChildProfiles(sanitizedProfiles);
            nextProfileCount = Object.keys(sanitizedProfiles).length;
          }
          if (parsed.selectedChild) setSelectedChild(parsed.selectedChild);
          if (Array.isArray(parsed.savedContentRules)) {
            setSavedContentRules(parsed.savedContentRules);
          }
          if (Array.isArray(parsed.activities)) setActivities(parsed.activities);
          if (typeof parsed.tamperLockArmed === 'boolean') {
            setTamperLockArmed(parsed.tamperLockArmed);
          }
          if (typeof parsed.bedtimeActive === 'boolean') {
            setBedtimeActive(parsed.bedtimeActive);
          }
          if (typeof parsed.netPaused === 'boolean') setNetPaused(parsed.netPaused);
          if (parsed.mayaRequestStatus) setMayaRequestStatus(parsed.mayaRequestStatus);
          if (parsed.playlistRequestStatus) {
            setPlaylistRequestStatus(parsed.playlistRequestStatus);
          }
          if (typeof parsed.notificationsRead === 'boolean') {
            setNotificationsRead(parsed.notificationsRead);
          }
          if (Array.isArray(parsed.readNotificationIds)) {
            setReadNotificationIds(
              parsed.readNotificationIds.filter((id: unknown) => typeof id === 'string')
            );
          }
          if (parsed.lockedChildren) setLockedChildren(parsed.lockedChildren);
          if (parsed.guardrails) setGuardrails(parsed.guardrails);
          if (parsed.overrideMinutes) setOverrideMinutes(parsed.overrideMinutes);
          if (parsed.timeLimits) setTimeLimits(parsed.timeLimits);
          if (parsed.activePairingTokens && typeof parsed.activePairingTokens === 'object') {
            setActivePairingTokens(parsed.activePairingTokens);
          }
          if (Array.isArray(parsed.usedPairingTokenIds)) {
            setUsedPairingTokenIds(parsed.usedPairingTokenIds);
          }
          if (parsed.parentPairedDevices && typeof parsed.parentPairedDevices === 'object') {
            setParentPairedDevices(parsed.parentPairedDevices);
          }
          if (parsed.childDevicePairing && typeof parsed.childDevicePairing === 'object') {
            setChildDevicePairing(parsed.childDevicePairing);
          }
          if (parsed.guardianPreferences) {
            setGuardianPreferences((prev) => ({ ...prev, ...parsed.guardianPreferences }));
          }
          if (parsed.guardianAccount && parsed.guardianAccount.email) {
            setGuardianAccount({
              name: parsed.guardianAccount.name || INITIAL_GUARDIAN_ACCOUNT.name,
              username: parsed.guardianAccount.username || INITIAL_GUARDIAN_ACCOUNT.username,
              email: parsed.guardianAccount.email,
              phoneNumber:
                typeof parsed.guardianAccount.phoneNumber === 'string'
                  ? parsed.guardianAccount.phoneNumber
                  : undefined,
              phoneVerified: Boolean(parsed.guardianAccount.phoneVerified),
              photoUri:
                typeof parsed.guardianAccount.photoUri === 'string'
                  ? parsed.guardianAccount.photoUri
                  : undefined,
              rememberDevice: Boolean(parsed.guardianAccount.rememberDevice),
              isDemoAccount: Boolean(parsed.guardianAccount.isDemoAccount),
            });
          }

          const storedExp =
            typeof parsed.sessionExpiresAt === 'number' ? parsed.sessionExpiresAt : null;
          setSessionExpiresAt(storedExp);

          if (nextRole !== 'child' && parsed.isAuthenticated && storedExp) {
            if (Date.now() < storedExp) {
              nextAuth = true;
              nextSessionValid = true;
            } else {
              nextAuth = false;
              nextSessionValid = false;
              nextExpiredReason =
                'Your parent session expired for your safety. Please sign in again.';
            }
          }
        }

        if (rawSecrets) {
          const sec = JSON.parse(rawSecrets);
          if (sec.passwordHash) setPasswordHash(sec.passwordHash);
          if (sec.pinHash) {
            setPinHash(sec.pinHash);
            setHasCustomPin(
              Boolean(sec.hasCustomPin) || sec.pinHash !== DEFAULT_DEMO_PIN_HASH
            );
          }
        }
      } catch {
        // Fallback smoothly to initial state if storage is unavailable
      } finally {
        const elapsed = Date.now() - startTime;
        // 1. Splash animation (~2.2s on first launch, ~0.65s on returning launch)
        const targetSplashMs = detectedFirstLaunch ? 2200 : 650;
        if (elapsed < targetSplashMs) {
          await new Promise((res) => setTimeout(res, targetSplashMs - elapsed));
        }
        if (active) {
          setIsFirstLaunch(detectedFirstLaunch);
          setDeviceRole(nextRole);
          setHasCompletedOnboarding(nextOnboarding);
          setInitialChildSetupPending(nextInitialChildSetupPending);
          const resolvedAuth = nextRole === 'child' ? false : nextAuth;
          const resolvedSession = nextRole === 'child' ? false : nextSessionValid;
          setIsAuthenticated(resolvedAuth);
          setSessionValid(resolvedSession);
          setSessionExpiredReason(nextExpiredReason);
          authGuardRef.current = {
            deviceRole: nextRole,
            isAuthenticated: resolvedAuth,
            sessionValid: resolvedSession,
            hasCompletedOnboarding: nextOnboarding,
          };

          if (!nextOnboarding) {
            setScreen('onboarding');
          } else if (nextRole === 'child') {
            setScreen('child-setup');
          } else if (!nextAuth || !nextSessionValid) {
            setScreen('login');
          } else if (nextInitialChildSetupPending) {
            setScreen(nextProfileCount === 0 ? 'initial-child-setup' : 'initial-child-pairing');
          } else {
            setScreen('dashboard');
          }

          setIsHydrated(true);
          // 2. In-app loading screen (~1.2s on first launch, ~0.45s on returning launch)
          setStartupPhase('loading');
          const loadingDelayMs = detectedFirstLaunch ? 1200 : 450;
          splashTimer = setTimeout(() => {
            if (active) {
              setStartupPhase('ready');
            }
          }, loadingDelayMs);
        }
      }
    }
    loadPersistedState();
    return () => {
      active = false;
      if (splashTimer) clearTimeout(splashTimer);
    };
  }, []);

  // Persist non-sensitive family settings and session metadata (never plaintext passwords/PINs/OTPs)
  useEffect(() => {
    if (!isHydrated) return;
    const payload = JSON.stringify({
      deviceRole,
      hasCompletedOnboarding,
      initialChildSetupPending,
      isAuthenticated,
      sessionExpiresAt,
      guardianAccount: {
        name: guardianAccount.name,
        username: guardianAccount.username,
        email: guardianAccount.email,
        phoneNumber: guardianAccount.phoneNumber,
        phoneVerified: Boolean(guardianAccount.phoneVerified),
        photoUri: guardianAccount.photoUri,
        rememberDevice: guardianAccount.rememberDevice,
        isDemoAccount: guardianAccount.isDemoAccount,
      },
      selectedChild,
      childProfiles,
      savedContentRules,
      activities: activities.slice(0, 60),
      tamperLockArmed,
      bedtimeActive,
      netPaused,
      mayaRequestStatus,
      playlistRequestStatus,
      notificationsRead,
      readNotificationIds: readNotificationIds.slice(-60),
      lockedChildren,
      guardrails,
      overrideMinutes,
      timeLimits,
      guardianPreferences,
      activePairingTokens,
      usedPairingTokenIds: usedPairingTokenIds.slice(-40),
      parentPairedDevices,
      childDevicePairing,
    });
    AsyncStorage.setItem(STORAGE_KEY_STATE, payload).catch(() => {
      showToast(
        'Could not save changes to device storage. Please check free space.',
        'error',
        'danger'
      );
    });
  }, [
    isHydrated,
    deviceRole,
    hasCompletedOnboarding,
    initialChildSetupPending,
    isAuthenticated,
    sessionExpiresAt,
    guardianAccount,
    selectedChild,
    childProfiles,
    savedContentRules,
    activities,
    tamperLockArmed,
    bedtimeActive,
    netPaused,
    mayaRequestStatus,
    playlistRequestStatus,
    notificationsRead,
    readNotificationIds,
    lockedChildren,
    guardrails,
    overrideMinutes,
    timeLimits,
    guardianPreferences,
    activePairingTokens,
    usedPairingTokenIds,
    parentPairedDevices,
    childDevicePairing,
    showToast,
  ]);

  // Persist hashed credential digests ONLY to hardware SecureStore
  useEffect(() => {
    if (!isHydrated) return;
    writeHardwareSecureItem(
      SECURE_KEY_SECRETS,
      JSON.stringify({ passwordHash, pinHash, hasCustomPin })
    );
  }, [isHydrated, passwordHash, pinHash, hasCustomPin]);

  const triggerToastUndo = useCallback(() => {
    setToast((current) => {
      if (!current?.undoAction) return null;
      if (executedUndoIdsRef.current.has(current.id)) {
        return null;
      }
      executedUndoIdsRef.current.add(current.id);
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      const fn = current.undoAction.onUndo;
      setTimeout(() => fn(), 0);
      return null;
    });
  }, []);

  const navigate = useCallback(
    (to: ScreenId, transition: TransitionType = 'none') => {
      const guard = authGuardRef.current;
      if (guard.deviceRole === 'child' && to !== 'child-setup' && to !== 'phone-setup') {
        setTransitionType(transition);
        setScreen('child-setup');
        return;
      }

      const protectedParentScreens: ScreenId[] = [
        'initial-child-setup',
        'initial-child-pairing',
        'dashboard',
        'activity',
        'content-warning',
        'profiles',
        'add-child',
        'settings',
      ];

      if (
        protectedParentScreens.includes(to) &&
        (!guard.isAuthenticated || !guard.sessionValid)
      ) {
        setTransitionType(transition);
        if (!guard.deviceRole) {
          setScreen('phone-setup');
        } else if (!guard.hasCompletedOnboarding) {
          setScreen('onboarding');
        } else {
          setUnauthorizedPromptOpen(true);
          setScreen('login');
        }
        return;
      }

      setTransitionType(transition);
      setScreen(to);
    },
    []
  );

  const selectDeviceRole = useCallback(
    (role: 'parent' | 'child') => {
      setDeviceRole(role);
      authGuardRef.current.deviceRole = role;
      if (role === 'child') {
        setInitialChildSetupPending(false);
        setIsAuthenticated(false);
        setSessionValid(false);
        setSessionExpiresAt(null);
        setUnauthorizedPromptOpen(false);
        authGuardRef.current.isAuthenticated = false;
        authGuardRef.current.sessionValid = false;
        setTransitionType('push');
        setScreen('child-setup');
        return;
      }
      setTransitionType('push');
      if (!hasCompletedOnboarding) {
        setScreen('onboarding');
      } else if (isAuthenticated && sessionValid) {
        setScreen('dashboard');
      } else {
        setScreen('login');
      }
    },
    [hasCompletedOnboarding, isAuthenticated, sessionValid]
  );

  const clearDeviceRole = useCallback(() => {
    setDeviceRole(null);
    authGuardRef.current.deviceRole = null;
    setTransitionType('push_back');
    setScreen('phone-setup');
  }, []);

  const completeOnboarding = useCallback(
    (nextScreen?: 'login' | 'signup') => {
      setDeviceRole((prev) => prev || 'parent');
      setHasCompletedOnboarding(true);
      authGuardRef.current.deviceRole = authGuardRef.current.deviceRole || 'parent';
      authGuardRef.current.hasCompletedOnboarding = true;
      setTransitionType('push');
      if (isAuthenticated && sessionValid) {
        setScreen('dashboard');
      } else {
        setScreen(nextScreen || 'login');
      }
    },
    [isAuthenticated, sessionValid]
  );

  const resetOnboarding = useCallback(() => {
    setTransitionType('push');
    setScreen('onboarding');
  }, []);

  const resetFirstLaunchTourForDev = useCallback(() => {
    setHasCompletedOnboarding(false);
    setIsFirstLaunch(true);
    authGuardRef.current.hasCompletedOnboarding = false;
    setScreen('onboarding');
    setStartupPhase('splash');
    setTimeout(() => {
      setStartupPhase('loading');
      setTimeout(() => {
        setStartupPhase('ready');
      }, 1200);
    }, 2200);
  }, []);

  const ensureParentAuthorized = useCallback(() => {
    if (!isAuthenticated || !sessionValid) {
      setUnauthorizedPromptOpen(true);
      showToast(
        'Only the parent or guardian can change this setting.',
        'lock',
        'danger'
      );
      return false;
    }
    return true;
  }, [isAuthenticated, sessionValid, showToast]);

  const pushActivity = useCallback(
    (entry: Omit<ActivityLogEntry, 'id' | 'timestamp' | 'isLiveNew'>) => {
      const id = `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newEntry: ActivityLogEntry = {
        ...entry,
        id,
        dateGroup: entry.dateGroup || 'Today',
        timestamp: formatNowTime(),
        isLiveNew: true,
      };
      setActivities((prev) => [newEntry, ...prev]);
      if (entry.status === 'blocked' || entry.status === 'pending') {
        setNotificationsRead(false);
      }
      return id;
    },
    []
  );

  const triggerSampleActivity = useCallback(() => {
    const children = Object.values(childProfiles);
    if (children.length === 0) {
      return { ok: false, count: 0, childCount: 0 };
    }

    const sampleScenarios: Array<{
      slotKey: string;
      title: string;
      categoryHint: SafetyContentCategory;
      minAgeRating: number;
      durationMinutes: number;
      icon: string;
    }> = [
      {
        slotKey: 'kid-learning',
        title: 'PBS Kids Science Lab',
        categoryHint: 'kid-friendly',
        minAgeRating: 6,
        durationMinutes: 15,
        icon: 'science',
      },
      {
        slotKey: 'creators-hub',
        title: 'YouTube Creators Hub',
        categoryHint: 'age-appropriate-general',
        minAgeRating: 10,
        durationMinutes: 20,
        icon: 'smart_display',
      },
      {
        slotKey: 'social-app',
        title: 'TikTok Social App',
        categoryHint: 'social-media',
        minAgeRating: 13,
        durationMinutes: 15,
        icon: 'public',
      },
      {
        slotKey: 'new-unclassified',
        title: 'StudyBuddy New App',
        categoryHint: 'unclassified-new',
        minAgeRating: 12,
        durationMinutes: 10,
        icon: 'apps',
      },
      {
        slotKey: 'harmful-site',
        title: 'Unsafe Ad & Payment Trap',
        categoryHint: 'harmful-or-payments',
        minAgeRating: 18,
        durationMinutes: 0,
        icon: 'gpp_maybe',
      },
    ];

    const nowTime = formatNowTime();
    const generatedEntries: ActivityLogEntry[] = [];

    children.forEach((child) => {
      const firstName = child.name.split(' ')[0] || child.id;
      sampleScenarios.forEach((scenario) => {
        const evalRes = evaluateSafetyDecision({
          title: scenario.title,
          childAge: child.age,
          guardLevelLabel: child.tier,
          categoryHint: scenario.categoryHint,
          minAgeRating: scenario.minAgeRating,
          durationMinutes: scenario.durationMinutes,
        });

        generatedEntries.push({
          id: `sample-${child.id}-${scenario.slotKey}`,
          sampleKey: `batch-sample-${child.id}-${scenario.slotKey}`,
          title: scenario.title,
          category: evalRes.categoryLabel,
          childId: child.id,
          childName: firstName,
          dateGroup: 'Today',
          timestamp: nowTime,
          durationMinutes:
            evalRes.decision === 'allowed' ? scenario.durationMinutes : 0,
          status: evalRes.decision,
          icon: scenario.icon,
          badgeText: evalRes.badgeText,
          alertTitle: evalRes.alertTitle,
          alertDescription: evalRes.alertDescription,
          metaRight: evalRes.metaRight,
          actionType:
            evalRes.decision === 'pending'
              ? 'pending-playlist'
              : evalRes.decision === 'blocked'
              ? 'rule'
              : undefined,
          isLiveNew: true,
        });
      });
    });

    setActivities((prev) => {
      const preserved = prev.filter(
        (item) => !item.sampleKey?.startsWith('batch-sample-')
      );
      return [...generatedEntries, ...preserved];
    });
    setNotificationsRead(false);

    return {
      ok: true,
      count: generatedEntries.length,
      childCount: children.length,
    };
  }, [childProfiles]);

  const markNotificationRead = useCallback((id: string) => {
    setReadNotificationIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const markAllNotificationsRead = useCallback((ids: string[]) => {
    setNotificationsRead(true);
    setReadNotificationIds((prev) => {
      const merged = new Set([...prev, ...ids]);
      return Array.from(merged).slice(-60);
    });
  }, []);

  const removeActivityById = useCallback(
    (id: string) => {
      const index = activities.findIndex((a) => a.id === id);
      if (index === -1) return null;
      const entry = activities[index];
      setActivities((prev) => prev.filter((a) => a.id !== id));
      return { entry, index };
    },
    [activities]
  );

  const restoreActivityEntry = useCallback((entry: ActivityLogEntry, index = 0) => {
    setActivities((prev) => {
      if (prev.some((a) => a.id === entry.id)) return prev;
      const copy = [...prev];
      const clamped = Math.max(0, Math.min(index, copy.length));
      copy.splice(clamped, 0, entry);
      return copy;
    });
  }, []);

  useEffect(() => {
    if (!liveStreamActive || !isAuthenticated || Object.keys(childProfiles).length === 0) {
      return;
    }
    const intervalId = setInterval(() => {
      const template =
        SIMULATED_LIVE_EVENTS[simIndexRef.current % SIMULATED_LIVE_EVENTS.length];
      simIndexRef.current += 1;

      setActivities((currentActivities) => {
        if (
          template.sampleKey &&
          currentActivities.some((a) => a.sampleKey === template.sampleKey)
        ) {
          return currentActivities;
        }
        const targetChild = childProfiles[template.childId];
        if (!targetChild) return currentActivities;
        const firstName = targetChild.name.split(' ')[0];
        const id = `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const entry: ActivityLogEntry = {
          ...template,
          id,
          childName: firstName,
          dateGroup: 'Today',
          timestamp: formatNowTime(),
          isLiveNew: true,
        };
        if (entry.status === 'blocked' || entry.status === 'pending') {
          setNotificationsRead(false);
        }
        return [entry, ...currentActivities];
      });
    }, 18000);

    return () => clearInterval(intervalId);
  }, [liveStreamActive, isAuthenticated, childProfiles]);

  const resolveActivityRequest = useCallback(
    (id: string, status: ActivityStatus) => {
      if (id === 'act-3') {
        setPlaylistRequestStatus(status);
      }
      setActivities((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          return {
            ...item,
            status,
            isLiveNew: false,
            badgeText:
              status === 'allowed' ? 'Allowed · Approved by you' : undefined,
            metaRight:
              status === 'allowed'
                ? 'Approved just now'
                : status === 'blocked'
                ? 'Blocked by you'
                : 'Waiting for approval',
            alertTitle:
              status === 'blocked' ? 'Blocked by parent' : undefined,
            alertDescription:
              status === 'blocked'
                ? 'Blocked by your decision. You can allow it later in Activity.'
                : undefined,
          };
        })
      );
    },
    []
  );

  const resolvePlaylistActivity = useCallback(
    (status: ActivityStatus) => {
      resolveActivityRequest('act-3', status);
    },
    [resolveActivityRequest]
  );

  const loadSampleFamilyData = useCallback(() => {
    setChildProfiles(INITIAL_CHILD_PROFILES);
    setSavedContentRules(INITIAL_SAVED_RULES);
    setActivities(INITIAL_ACTIVITIES);
    setSelectedChild('Leo');
    setMayaRequestStatus('pending');
    setPlaylistRequestStatus('pending');
    setGuardrails({
      Leo: { social: true, games: true, web: true, ai: true },
      Maya: { social: true, games: true, web: true, ai: true },
    });
    setTimeLimits({
      Leo: { social: 45, games: 75, web: 60 },
      Maya: { social: 0, games: 45, web: 45 },
    });
    setOverrideMinutes({ Leo: 0, Maya: 0 });
    setLockedChildren({ Leo: false, Maya: false });
    setActivePairingTokens({});
    setParentPairedDevices({});
    setUsedPairingTokenIds([]);
    setInitialChildSetupPending(false);
    showToast('Sample family profiles loaded.', 'family_restroom', 'success');
  }, [showToast]);

  const addChildProfile = useCallback(
    (input: {
      name: string;
      age: number;
      device: string;
      tier: string;
      gender?: string;
      photoUri?: string;
    }) => {
      const cleanName = input.name.trim();
      const firstName = cleanName.split(/\s+/)[0] || '';
      if (!cleanName || !input.device.trim() || Number.isNaN(input.age)) {
        return {
          ok: false,
          error: 'Please complete all required fields before continuing.',
        };
      }

      const duplicate = Object.values(childProfiles).some(
        (c) =>
          c.name.trim().toLowerCase() === cleanName.toLowerCase() ||
          c.name.trim().split(/\s+/)[0].toLowerCase() === firstName.toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          error: 'This profile already exists.',
        };
      }

      const id = `${firstName}-${Date.now().toString(36).slice(-4)}`;
      const parts = cleanName.split(/\s+/);
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
          : cleanName.slice(0, 2).toUpperCase();

      const resolvedTier = input.tier || getRecommendedTierForAge(input.age);
      const cleanGender = input.gender?.trim();

      const newProfile: ChildProfile = {
        id,
        name: cleanName,
        age: input.age,
        gender:
          cleanGender && cleanGender !== 'Prefer not to say' ? cleanGender : undefined,
        photoUri: input.photoUri || undefined,
        tier: resolvedTier,
        tierSubtitle:
          TIER_SUBTITLES[resolvedTier] || 'Protected under family safety settings',
        device: input.device.trim(),
        screenTimeUsedLabel: '0m',
        screenTimeLimitLabel: input.age <= 9 ? '1h 30m daily limit' : '2h 30m daily limit',
        screenTimePct: 0,
        avatar: input.age <= 9 ? 'maya' : 'leo',
        initials,
        linkedAccounts: [],
      };

      setChildProfiles((prev) => ({ ...prev, [id]: newProfile }));
      setGuardrails((prev) => ({
        ...prev,
        [id]: { social: true, games: true, web: true, ai: true },
      }));
      setTimeLimits((prev) => ({
        ...prev,
        [id]: {
          social: input.age < 13 ? 0 : 45,
          games: input.age <= 9 ? 45 : 75,
          web: 60,
        },
      }));
      setOverrideMinutes((prev) => ({ ...prev, [id]: 0 }));
      setLockedChildren((prev) => ({ ...prev, [id]: false }));
      setSelectedChild(id);

      pushActivity({
        title: `Added Child Profile (${cleanName})`,
        category: 'Family Setup',
        childId: id,
        childName: firstName,
        status: 'allowed',
        icon: 'person_add',
        badgeText: 'Protection Active',
        metaRight: `Age ${input.age}`,
      });

      return { ok: true, profile: newProfile };
    },
    [childProfiles, pushActivity]
  );

  const updateChildProfile = useCallback(
    (
      childId: ChildId,
      updates: Partial<
        Pick<ChildProfile, 'name' | 'age' | 'device' | 'tier' | 'gender' | 'photoUri'>
      >
    ) => {
      const current = childProfiles[childId];
      if (!current) {
        return {
          ok: false,
          error: 'Something went wrong. Your changes were not saved. Please try again.',
        };
      }

      if (updates.name !== undefined) {
        const cleanName = updates.name.trim();
        const duplicate = Object.values(childProfiles).some(
          (c) =>
            c.id !== childId &&
            c.name.trim().toLowerCase() === cleanName.toLowerCase()
        );
        if (duplicate) {
          return {
            ok: false,
            error: 'This profile already exists.',
          };
        }
      }

      const previousProfile = { ...current, linkedAccounts: [...current.linkedAccounts] };

      const nextName = updates.name !== undefined ? updates.name : current.name;
      const nameParts = nextName.trim().split(/\s+/);
      const initials =
        nameParts.length >= 2
          ? `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase()
          : nextName.slice(0, 2).toUpperCase();
      const nextTier =
        updates.tier !== undefined
          ? updates.tier
          : updates.age !== undefined
          ? getRecommendedTierForAge(updates.age)
          : current.tier;

      setChildProfiles((prev) => ({
        ...prev,
        [childId]: {
          ...current,
          ...updates,
          tier: nextTier,
          tierSubtitle: TIER_SUBTITLES[nextTier] || current.tierSubtitle,
          initials: initials || current.initials,
        },
      }));

      if (updates.name) {
        const shortName = updates.name.trim().split(/\s+/)[0];
        setActivities((prev) =>
          prev.map((a) => (a.childId === childId ? { ...a, childName: shortName } : a))
        );
      }

      pushActivity({
        title: `Updated Profile (${updates.name || current.name})`,
        category: 'Parent Update',
        childId,
        childName: (updates.name || current.name).split(' ')[0],
        status: 'allowed',
        icon: 'manage_accounts',
        badgeText: 'Saved & Active',
        metaRight: `Age ${updates.age ?? current.age}`,
      });

      return { ok: true, previousProfile };
    },
    [childProfiles, pushActivity]
  );

  const restoreChildSnapshot = useCallback((previousProfile: ChildProfile) => {
    setChildProfiles((prev) => ({
      ...prev,
      [previousProfile.id]: previousProfile,
    }));
    const shortName = previousProfile.name.trim().split(/\s+/)[0];
    setActivities((prev) =>
      prev.map((a) => (a.childId === previousProfile.id ? { ...a, childName: shortName } : a))
    );
  }, []);

  const deleteChildProfile = useCallback(
    (childId: ChildId) => {
      const target = childProfiles[childId];
      if (!target) {
        return {
          ok: false,
          error: 'Something went wrong. Your changes were not saved. Please try again.',
        };
      }

      const hadChildDevicePairing = childDevicePairing?.childId === childId;
      const snapshot: DeletedChildSnapshot = {
        profile: { ...target, linkedAccounts: [...target.linkedAccounts] },
        guardrails: {
          ...(guardrails[childId] || { social: true, games: true, web: true, ai: true }),
        },
        timeLimits: { ...(timeLimits[childId] || { social: 30, games: 60, web: 60 }) },
        overrideMinutes: overrideMinutes[childId] || 0,
        locked: Boolean(lockedChildren[childId]),
        pairedDevice:
          parentPairedDevices[childId] || (hadChildDevicePairing ? childDevicePairing! : undefined),
        wasChildDevicePairing: hadChildDevicePairing,
        previousSelectedChild: selectedChild,
      };

      const remainingIds = Object.keys(childProfiles).filter((k) => k !== childId);
      setChildProfiles((prev) => {
        const copy = { ...prev };
        delete copy[childId];
        return copy;
      });
      setParentPairedDevices((prev) => {
        if (!prev[childId]) return prev;
        const copy = { ...prev };
        delete copy[childId];
        return copy;
      });
      if (hadChildDevicePairing) {
        setChildDevicePairing(null);
      }
      setActivePairingTokens((prev) => {
        if (!prev[childId]) return prev;
        const copy = { ...prev };
        delete copy[childId];
        return copy;
      });
      setSelectedChild(remainingIds[0] || '');

      return { ok: true, snapshot };
    },
    [
      childDevicePairing,
      childProfiles,
      guardrails,
      lockedChildren,
      overrideMinutes,
      parentPairedDevices,
      selectedChild,
      timeLimits,
    ]
  );

  const restoreDeletedChild = useCallback((snapshot: DeletedChildSnapshot) => {
    const id = snapshot.profile.id;
    setChildProfiles((prev) => ({ ...prev, [id]: snapshot.profile }));
    setGuardrails((prev) => ({ ...prev, [id]: snapshot.guardrails }));
    setTimeLimits((prev) => ({ ...prev, [id]: snapshot.timeLimits }));
    setOverrideMinutes((prev) => ({ ...prev, [id]: snapshot.overrideMinutes }));
    setLockedChildren((prev) => ({ ...prev, [id]: snapshot.locked }));
    if (snapshot.pairedDevice) {
      setParentPairedDevices((prev) => ({ ...prev, [id]: snapshot.pairedDevice! }));
      if (snapshot.wasChildDevicePairing) {
        setChildDevicePairing(snapshot.pairedDevice);
      }
    }
    setSelectedChild(id);
  }, []);

  const addLinkedAccount = useCallback(
    (childId: ChildId, account: Omit<LinkedOnlineAccount, 'id'>) => {
      const target = childProfiles[childId];
      if (!target) {
        return {
          ok: false,
          error: 'Something went wrong. Your changes were not saved. Please try again.',
        };
      }
      const cleanPlat = account.platform.trim().toLowerCase();
      const cleanHandle = account.handle.trim().toLowerCase();
      const duplicate = target.linkedAccounts.some(
        (acc) =>
          acc.platform.trim().toLowerCase() === cleanPlat &&
          acc.handle.trim().toLowerCase() === cleanHandle
      );
      if (duplicate) {
        return {
          ok: false,
          error: 'This account is already saved for this child.',
        };
      }

      const newAcc: LinkedOnlineAccount = {
        ...account,
        id: `acc-${Date.now()}`,
      };
      setChildProfiles((prev) => ({
        ...prev,
        [childId]: {
          ...prev[childId],
          linkedAccounts: [...prev[childId].linkedAccounts, newAcc],
        },
      }));
      pushActivity({
        title: `Connected ${account.platform}`,
        category: 'Connected Account',
        childId,
        childName: target.name.split(' ')[0] || childId,
        status: account.status === 'Restricted' ? 'blocked' : 'allowed',
        icon: 'link',
        badgeText: account.status,
        metaRight: account.handle,
      });
      return { ok: true, account: newAcc };
    },
    [childProfiles, pushActivity]
  );

  const updateLinkedAccount = useCallback(
    (childId: ChildId, accountId: string, updates: Partial<LinkedOnlineAccount>) => {
      setChildProfiles((prev) => {
        const current = prev[childId];
        if (!current) return prev;
        return {
          ...prev,
          [childId]: {
            ...current,
            linkedAccounts: current.linkedAccounts.map((acc) =>
              acc.id === accountId ? { ...acc, ...updates } : acc
            ),
          },
        };
      });
    },
    []
  );

  const removeLinkedAccount = useCallback(
    (childId: ChildId, accountId: string) => {
      const target = childProfiles[childId];
      if (!target) return null;
      const index = target.linkedAccounts.findIndex((acc) => acc.id === accountId);
      if (index === -1) return null;
      const removedAcc = target.linkedAccounts[index];
      setChildProfiles((prev) => ({
        ...prev,
        [childId]: {
          ...prev[childId],
          linkedAccounts: prev[childId].linkedAccounts.filter((acc) => acc.id !== accountId),
        },
      }));
      return { account: removedAcc, index };
    },
    [childProfiles]
  );

  const restoreLinkedAccount = useCallback(
    (childId: ChildId, account: LinkedOnlineAccount, index = 0) => {
      setChildProfiles((prev) => {
        const current = prev[childId];
        if (!current) return prev;
        if (current.linkedAccounts.some((a) => a.id === account.id)) return prev;
        const copy = [...current.linkedAccounts];
        const clamped = Math.max(0, Math.min(index, copy.length));
        copy.splice(clamped, 0, account);
        return {
          ...prev,
          [childId]: {
            ...current,
            linkedAccounts: copy,
          },
        };
      });
    },
    []
  );

  const addSavedContentRule = useCallback(
    (input: { name: string; childId: ChildId; rule: 'allowed' | 'blocked' }) => {
      const clean = input.name.trim();
      if (!clean) {
        return {
          ok: false,
          error: 'Please complete all required fields before continuing.',
        };
      }
      const duplicate = savedContentRules.some(
        (r) =>
          r.childId === input.childId &&
          r.name.trim().toLowerCase() === clean.toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          error: 'This game or website is already in your saved list.',
        };
      }
      const child = childProfiles[input.childId];
      const item: SavedContentRule = {
        id: `rule-${Date.now()}`,
        name: clean,
        childId: input.childId,
        childName: child ? child.name.split(' ')[0] : input.childId,
        rule: input.rule,
        addedAt: 'Saved just now',
      };
      setSavedContentRules((prev) => [item, ...prev]);
      return { ok: true, item };
    },
    [childProfiles, savedContentRules]
  );

  const removeSavedContentRule = useCallback(
    (id: string) => {
      const index = savedContentRules.findIndex((r) => r.id === id);
      if (index === -1) return null;
      const item = savedContentRules[index];
      setSavedContentRules((prev) => prev.filter((r) => r.id !== id));
      return { item, index };
    },
    [savedContentRules]
  );

  const restoreSavedContentRule = useCallback((item: SavedContentRule, index = 0) => {
    setSavedContentRules((prev) => {
      if (prev.some((r) => r.id === item.id)) return prev;
      const copy = [...prev];
      const clamped = Math.max(0, Math.min(index, copy.length));
      copy.splice(clamped, 0, item);
      return copy;
    });
  }, []);

  const updateGuardianProfile = useCallback(
    (
      updates: Partial<
        Pick<
          GuardianAccount,
          'name' | 'email' | 'username' | 'phoneNumber' | 'phoneVerified' | 'photoUri'
        >
      >
    ) => {
      setGuardianAccount((prev) => ({ ...prev, ...updates }));
    },
    []
  );

  const restoreGuardianAccount = useCallback((previous: GuardianAccount) => {
    setGuardianAccount(previous);
  }, []);

  const updateGuardianPin = useCallback((newPin: string) => {
    setPinHash(hashSecret(newPin));
    setHasCustomPin(true);
  }, []);

  const restoreGuardianPinHash = useCallback((prevHash: string) => {
    setPinHash(prevHash);
  }, []);

  const verifyPin = useCallback(
    (pin: string) => hashSecret(pin) === pinHash,
    [pinHash]
  );

  const updateGuardianPreferences = useCallback((updates: Partial<GuardianPreferences>) => {
    setGuardianPreferences((prev) => ({ ...prev, ...updates }));
  }, []);

  const authenticateUser = useCallback(
    (identifier: string, password: string, rememberDevice: boolean) => {
      setAuthLoading(true);
      try {
        const cleanId = identifier.trim().toLowerCase();
        if (!cleanId || !password.trim()) {
          return {
            ok: false,
            error: 'Please complete all required fields before continuing.',
          };
        }
        if (cleanId.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanId)) {
          return {
            ok: false,
            error: 'Please enter a valid email address.',
          };
        }
        const matchesUser =
          cleanId === guardianAccount.email.toLowerCase() ||
          cleanId === guardianAccount.username.toLowerCase();
        if (!matchesUser) {
          return {
            ok: false,
            error:
              'We could not find an account with that email or username. Please check for typos or create a new account.',
          };
        }
        if (hashSecret(password) !== passwordHash) {
          return {
            ok: false,
            error:
              'That password does not match our records. Try again or tap "Forgot password?" to create a new one.',
          };
        }

        const durationMs = rememberDevice
          ? 30 * 24 * 60 * 60 * 1000
          : 12 * 60 * 60 * 1000;
        setGuardianAccount((prev) => ({ ...prev, rememberDevice }));
        setHasCompletedOnboarding(true);
        setInitialChildSetupPending(false);
        setIsAuthenticated(true);
        setSessionValid(true);
        authGuardRef.current.hasCompletedOnboarding = true;
        authGuardRef.current.isAuthenticated = true;
        authGuardRef.current.sessionValid = true;
        setSessionExpiresAt(Date.now() + durationMs);
        setSessionExpiredReason(null);
        setUnauthorizedPromptOpen(false);
        pushActivity({
          title: 'Parent Account Signed In',
          category: 'Account Security',
          childId: Object.keys(childProfiles)[0] || 'Parent',
          childName: 'Parent',
          status: 'allowed',
          icon: 'verified_user',
          badgeText: 'Parent Verified',
          metaRight: rememberDevice ? 'Remembered 30 days' : 'This session only',
        });
        return { ok: true };
      } finally {
        setAuthLoading(false);
      }
    },
    [
      childProfiles,
      guardianAccount.email,
      guardianAccount.username,
      passwordHash,
      pushActivity,
    ]
  );

  const registerUser = useCallback(
    (input: RegisterInput) => {
      setAuthLoading(true);
      try {
        const cleanName = input.name.trim();
        const cleanEmail = input.email.trim().toLowerCase();
        const cleanPassword = input.password;
        const cleanPin = (input.pin || '2580').trim();
        const cleanPhone = input.phoneNumber
          ? normalizePhoneNumber(input.phoneNumber)
          : '';

        if (!cleanName || !cleanEmail || !cleanPassword) {
          return {
            ok: false,
            error: 'Please complete all required fields before continuing.',
          };
        }
        if (cleanName.length < 2) {
          return {
            ok: false,
            error: 'Please enter your full name (at least 2 characters).',
          };
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
          return {
            ok: false,
            error: 'Please enter a valid email address.',
          };
        }
        if (cleanPhone) {
          const phoneCheck = validatePhoneNumber(cleanPhone);
          if (!phoneCheck.valid) {
            return {
              ok: false,
              error: phoneCheck.error || 'Please enter a valid phone number.',
            };
          }
        }
        if (cleanPassword.length < 6) {
          return {
            ok: false,
            error: 'Please choose a password with at least 6 characters.',
          };
        }

        const username = cleanEmail.split('@')[0] || 'parent';
        setDeviceRole('parent');
        setGuardianAccount({
          name: cleanName,
          username,
          email: cleanEmail,
          phoneNumber: cleanPhone || undefined,
          phoneVerified: Boolean(input.phoneVerified),
          rememberDevice: true,
          isDemoAccount: false,
        });
        setPasswordHash(hashSecret(cleanPassword));
        setPinHash(hashSecret(cleanPin));

        // Fresh account starts cleanly so empty states are accurate & helpful
        setChildProfiles({});
        setSelectedChild('');
        setSavedContentRules([]);
        setActivities([]);
        setMayaRequestStatus('denied');
        setPlaylistRequestStatus('allowed');
        setGuardrails({});
        setTimeLimits({});
        setOverrideMinutes({});
        setLockedChildren({});
        setActivePairingTokens({});
        setParentPairedDevices({});
        setUsedPairingTokenIds([]);
        setNotificationsRead(true);

        setHasCompletedOnboarding(true);
        setInitialChildSetupPending(true);
        setIsAuthenticated(true);
        setSessionValid(true);
        authGuardRef.current.deviceRole = 'parent';
        authGuardRef.current.hasCompletedOnboarding = true;
        authGuardRef.current.isAuthenticated = true;
        authGuardRef.current.sessionValid = true;
        setSessionExpiresAt(Date.now() + 30 * 24 * 60 * 60 * 1000);
        setSessionExpiredReason(null);
        setUnauthorizedPromptOpen(false);
        return { ok: true };
      } finally {
        setAuthLoading(false);
      }
    },
    []
  );

  const authenticateWithBiometrics = useCallback(() => {
    setHasCompletedOnboarding(true);
    setInitialChildSetupPending(false);
    setIsAuthenticated(true);
    setSessionValid(true);
    authGuardRef.current.hasCompletedOnboarding = true;
    authGuardRef.current.isAuthenticated = true;
    authGuardRef.current.sessionValid = true;
    setSessionExpiresAt(Date.now() + 30 * 24 * 60 * 60 * 1000);
    setSessionExpiredReason(null);
    setUnauthorizedPromptOpen(false);
    pushActivity({
      title: 'Signed In with Face ID',
      category: 'Account Security',
      childId: Object.keys(childProfiles)[0] || 'Parent',
      childName: 'Parent',
      status: 'allowed',
      icon: 'face',
      badgeText: 'Face ID Verified',
      metaRight: 'Just now',
    });
  }, [childProfiles, pushActivity]);

  const resetGuardianPassword = useCallback((newPassword: string) => {
    setPasswordHash(hashSecret(newPassword));
  }, []);

  const signOut = useCallback(() => {
    setInitialChildSetupPending(false);
    setAddChildDraft(INITIAL_ADD_CHILD_DRAFT);
    setIsAuthenticated(false);
    setSessionValid(false);
    authGuardRef.current.isAuthenticated = false;
    authGuardRef.current.sessionValid = false;
    setSessionExpiresAt(null);
    setSessionExpiredReason(null);
    navigate('login', 'push');
  }, [navigate]);

  const disconnectAllDevices = useCallback(() => {
    setLockedChildren((prev) => {
      const next: Record<ChildId, boolean> = {};
      Object.keys(prev).forEach((id) => {
        next[id] = false;
      });
      return next;
    });
    setChildProfiles((prev) => {
      const next: Record<ChildId, ChildProfile> = {};
      Object.entries(prev).forEach(([id, prof]) => {
        next[id] = {
          ...prof,
          device: 'No device paired',
        };
      });
      return next;
    });
    setParentPairedDevices({});
    setChildDevicePairing(null);
    setActivePairingTokens({});
    pushActivity({
      title: 'All Child Devices Disconnected',
      category: 'Device Reset',
      childId: Object.keys(childProfiles)[0] || 'Parent',
      childName: 'All Children',
      status: 'blocked',
      icon: 'phonelink_erase',
      alertTitle: 'Devices unlinked by parent',
      alertDescription:
        'All paired phones and tablets were removed from this parent account.',
    });
  }, [childProfiles, pushActivity]);

  const generatePairingTokenForChild = useCallback(
    (childId: ChildId): ActivePairingToken | null => {
      const child = childProfiles[childId];
      if (!child) return null;
      const nextToken = createSimulatedPairingToken({
        childId: child.id,
        childName: child.name,
        childAge: child.age,
        childTier: child.tier,
        parentName: guardianAccount.name,
      });
      setActivePairingTokens((prev) => ({
        ...prev,
        [childId]: nextToken,
      }));
      pushActivity({
        title: `Generated QR Code for ${child.name.split(' ')[0]}`,
        category: 'Device Pairing (Local)',
        childId: child.id,
        childName: child.name.split(' ')[0] || child.id,
        status: 'allowed',
        icon: 'qr_code_2',
        badgeText: nextToken.payload.shortCode,
        metaRight: 'Expires in 10m',
      });
      return nextToken;
    },
    [childProfiles, guardianAccount.name, pushActivity]
  );

  const verifyAndPairChildDevice = useCallback(
    (rawQrOrCode: string): PairingValidationResult => {
      const result = validateScannedPairingPayload(rawQrOrCode, {
        usedTokenIds: usedPairingTokenIds,
        activeTokens: activePairingTokens,
      });

      if (!result.ok || !result.payload) {
        return result;
      }

      const payload = result.payload;
      const record: SimulatedPairingRecord = {
        id: `pair-${Date.now()}`,
        childId: payload.childId,
        childName: payload.childName,
        parentName: payload.parentName,
        tokenId: payload.tokenId,
        shortCode: payload.shortCode,
        pairedAt: Date.now(),
        deviceLabel: `Child Phone (${payload.shortCode})`,
        mode: 'local-simulation',
      };

      setUsedPairingTokenIds((prev) => [...prev.slice(-39), payload.tokenId]);
      setChildDevicePairing(record);
      setParentPairedDevices((prev) => ({
        ...prev,
        [payload.childId]: record,
      }));

      setChildProfiles((prev) => {
        const existing = prev[payload.childId];
        if (!existing) return prev;
        const needsDeviceUpdate =
          !existing.device ||
          existing.device === 'No device paired' ||
          existing.device === 'Family iPad';
        return {
          ...prev,
          [payload.childId]: {
            ...existing,
            device: needsDeviceUpdate
              ? `Paired Phone (${payload.shortCode})`
              : existing.device,
          },
        };
      });

      pushActivity({
        title: `Paired Device to ${payload.childName.split(' ')[0]} (Simulated)`,
        category: 'Device Pairing (Local)',
        childId: payload.childId,
        childName: payload.childName.split(' ')[0] || payload.childId,
        status: 'allowed',
        icon: 'phonelink_setup',
        badgeText: 'Local Simulation',
        metaRight: payload.shortCode,
      });

      return result;
    },
    [activePairingTokens, pushActivity, usedPairingTokenIds]
  );

  const completeDemoPairingForChild = useCallback(
    (childId: ChildId, token?: ActivePairingToken): SimulatedPairingRecord | null => {
      const child = childProfiles[childId];
      if (!child) return null;

      const existingToken = token || activePairingTokens[childId];
      const now = Date.now();
      const resolvedToken =
        existingToken && existingToken.payload.expiresAt > now
          ? existingToken
          : createSimulatedPairingToken({
              childId: child.id,
              childName: child.name,
              childAge: child.age,
              childTier: child.tier,
              parentName: guardianAccount.name,
            });

      setActivePairingTokens((prev) => ({
        ...prev,
        [childId]: resolvedToken,
      }));

      const record: SimulatedPairingRecord = {
        id: `demo-pair-${now}`,
        childId: child.id,
        childName: child.name,
        parentName: guardianAccount.name,
        tokenId: resolvedToken.payload.tokenId,
        shortCode: resolvedToken.payload.shortCode,
        pairedAt: now,
        deviceLabel: "Child's Phone",
        mode: 'local-simulation',
        isDemo: true,
        pairingSource: 'demo',
      };

      setUsedPairingTokenIds((prev) => [
        ...prev.slice(-39),
        resolvedToken.payload.tokenId,
      ]);
      setParentPairedDevices((prev) => ({
        ...prev,
        [child.id]: record,
      }));

      setChildProfiles((prev) => {
        const existing = prev[child.id];
        if (!existing) return prev;
        const needsDeviceUpdate =
          !existing.device ||
          existing.device === 'No device paired' ||
          existing.device === 'Not paired yet' ||
          existing.device === 'Family iPad' ||
          existing.device.includes('pending pairing') ||
          existing.device.includes('ready to pair');
        return {
          ...prev,
          [child.id]: {
            ...existing,
            device: needsDeviceUpdate ? "Child's Phone (Demo Paired)" : existing.device,
          },
        };
      });

      const firstName = child.name.split(' ')[0] || child.id;
      pushActivity({
        title: `Demo Paired Device for ${firstName}`,
        category: 'Simulated Pairing',
        childId: child.id,
        childName: firstName,
        status: 'allowed',
        icon: 'phonelink_setup',
        badgeText: 'Demo Paired',
        metaRight: "Child's Phone",
      });

      return record;
    },
    [activePairingTokens, childProfiles, guardianAccount.name, pushActivity]
  );

  const unpairChildDevice = useCallback(
    (
      childId?: ChildId
    ): { record: SimulatedPairingRecord; wasChildDevicePairing: boolean } | null => {
      if (childId) {
        const wasChild = childDevicePairing?.childId === childId;
        const record =
          parentPairedDevices[childId] || (wasChild ? childDevicePairing : null);
        setParentPairedDevices((prev) => {
          if (!prev[childId]) return prev;
          const copy = { ...prev };
          delete copy[childId];
          return copy;
        });
        setChildProfiles((prev) => {
          const existing = prev[childId];
          if (!existing) return prev;
          if (
            existing.device === "Child's Phone (Demo Paired)" ||
            existing.device.startsWith('Paired Phone (')
          ) {
            return {
              ...prev,
              [childId]: {
                ...existing,
                device: 'Child device (ready to pair)',
              },
            };
          }
          return prev;
        });
        if (wasChild) {
          setChildDevicePairing(null);
        }
        return record ? { record, wasChildDevicePairing: wasChild } : null;
      }

      if (!childDevicePairing) return null;
      const existing = childDevicePairing;
      setParentPairedDevices((map) => {
        if (!map[existing.childId]) return map;
        const copy = { ...map };
        delete copy[existing.childId];
        return copy;
      });
      setChildDevicePairing(null);
      return { record: existing, wasChildDevicePairing: true };
    },
    [childDevicePairing, parentPairedDevices]
  );

  const restorePairedDevice = useCallback(
    (record: SimulatedPairingRecord, restoreChildDevice = false) => {
      setParentPairedDevices((prev) => ({
        ...prev,
        [record.childId]: record,
      }));
      if (restoreChildDevice) {
        setChildDevicePairing(record);
      }
    },
    []
  );

  const toggleGuardrail = useCallback((child: ChildId, key: keyof GuardrailSettings) => {
    let nextValue = false;
    setGuardrails((prev) => {
      const curr = prev[child] || { social: true, games: true, web: true, ai: true };
      nextValue = !curr[key];
      return {
        ...prev,
        [child]: {
          ...curr,
          [key]: nextValue,
        },
      };
    });
    return nextValue;
  }, []);

  const setGuardrailsForChild = useCallback((child: ChildId, next: GuardrailSettings) => {
    setGuardrails((prev) => ({
      ...prev,
      [child]: { ...next },
    }));
  }, []);

  const addOverrideMinutes = useCallback((child: ChildId, mins: number) => {
    let nextTotal = 0;
    setOverrideMinutes((prev) => {
      nextTotal = Math.max(0, (prev[child] || 0) + mins);
      return { ...prev, [child]: nextTotal };
    });
    return nextTotal;
  }, []);

  const clearOverrideMinutes = useCallback((child: ChildId) => {
    setOverrideMinutes((prev) => ({ ...prev, [child]: 0 }));
  }, []);

  const updateTimeLimits = useCallback((child: ChildId, limits: TimeLimits) => {
    setTimeLimits((prev) => ({ ...prev, [child]: limits }));
    const totalMins = Math.max(0, limits.social + limits.games + limits.web);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    const limitLabel =
      totalMins === 0
        ? '0m daily limit'
        : hrs === 0
        ? `${mins}m daily limit`
        : mins === 0
        ? `${hrs}h daily limit`
        : `${hrs}h ${mins}m daily limit`;
    setChildProfiles((prev) => {
      const existing = prev[child];
      if (!existing) return prev;
      return {
        ...prev,
        [child]: {
          ...existing,
          screenTimeLimitLabel: limitLabel,
        },
      };
    });
  }, []);

  const setChildLocked = useCallback((childId: ChildId, locked: boolean) => {
    setLockedChildren((prev) => ({ ...prev, [childId]: locked }));
  }, []);

  const setLeoLocked = useCallback(
    (val: boolean) => {
      setChildLocked('Leo', val);
    },
    [setChildLocked]
  );

  const checkContentSafety = useCallback(
    (rawQuery: string, childId: ChildId): ContentCheckResult => {
      const query = rawQuery.trim();
      const child = childProfiles[childId] || Object.values(childProfiles)[0];
      return evaluateContentCheckForChild(query, child);
    },
    [childProfiles]
  );

  // Single source of truth: compute each child's daily screen time from Today's recorded allowed activities
  const enrichedChildProfiles = useMemo(() => {
    const next: Record<ChildId, ChildProfile> = {};
    for (const [id, profile] of Object.entries(childProfiles)) {
      const usedMinutes = activities.reduce((sum, entry) => {
        if (
          entry.childId === id &&
          (entry.dateGroup ?? 'Today') === 'Today' &&
          entry.status === 'allowed' &&
          typeof entry.durationMinutes === 'number' &&
          entry.durationMinutes > 0
        ) {
          return sum + entry.durationMinutes;
        }
        return sum;
      }, 0);

      const limits = timeLimits[id];
      const baseLimitMins = limits
        ? Math.max(0, limits.social + limits.games + limits.web)
        : profile.age <= 9
        ? 90
        : 150;
      const effectiveLimitMins = baseLimitMins + (overrideMinutes[id] || 0);
      const screenTimePct =
        usedMinutes === 0
          ? 0
          : effectiveLimitMins <= 0
          ? 100
          : Math.min(100, Math.round((usedMinutes / effectiveLimitMins) * 100));

      next[id] = {
        ...profile,
        screenTimeUsedLabel: formatDurationMinutes(usedMinutes),
        screenTimeLimitLabel: formatDailyLimitLabel(baseLimitMins),
        screenTimePct,
      };
    }
    return next;
  }, [activities, childProfiles, overrideMinutes, timeLimits]);

  return (
    <AppContext.Provider
      value={{
        isHydrated,
        startupPhase,
        isFirstLaunch,
        deviceRole,
        selectDeviceRole,
        clearDeviceRole,
        hasCompletedOnboarding,
        completeOnboarding,
        resetOnboarding,
        resetFirstLaunchTourForDev,
        initialChildSetupPending,
        setInitialChildSetupPending,
        sessionValid,
        sessionExpiredReason,
        authLoading,
        screen,
        transitionType,
        navigate,
        selectedChild,
        setSelectedChild,
        addChildDraft,
        setAddChildDraft,
        resetAddChildDraft,
        childProfiles: enrichedChildProfiles,
        addChildProfile,
        updateChildProfile,
        restoreChildSnapshot,
        deleteChildProfile,
        restoreDeletedChild,
        loadSampleFamilyData,
        activePairingTokens,
        parentPairedDevices,
        childDevicePairing,
        generatePairingTokenForChild,
        verifyAndPairChildDevice,
        completeDemoPairingForChild,
        unpairChildDevice,
        restorePairedDevice,
        addLinkedAccount,
        updateLinkedAccount,
        removeLinkedAccount,
        restoreLinkedAccount,
        savedContentRules,
        addSavedContentRule,
        removeSavedContentRule,
        restoreSavedContentRule,
        activities,
        liveStreamActive,
        setLiveStreamActive,
        pushActivity,
        triggerSampleActivity,
        removeActivityById,
        restoreActivityEntry,
        resolvePlaylistActivity,
        resolveActivityRequest,
        isAuthenticated,
        unauthorizedPromptOpen,
        setUnauthorizedPromptOpen,
        ensureParentAuthorized,
        guardianAccount,
        updateGuardianProfile,
        restoreGuardianAccount,
        updateGuardianPin,
        restoreGuardianPinHash,
        pinHash,
        hasCustomPin,
        verifyPin,
        authenticateUser,
        registerUser,
        authenticateWithBiometrics,
        resetGuardianPassword,
        signOut,
        disconnectAllDevices,
        guardianPreferences,
        updateGuardianPreferences,
        tamperLockArmed,
        setTamperLockArmed,
        bedtimeActive,
        setBedtimeActive,
        netPaused,
        setNetPaused,
        mayaRequestStatus,
        setMayaRequestStatus,
        playlistRequestStatus,
        setPlaylistRequestStatus,
        notificationsRead,
        setNotificationsRead,
        readNotificationIds,
        markNotificationRead,
        markAllNotificationsRead,
        leoLocked: Boolean(lockedChildren.Leo),
        setLeoLocked,
        lockedChildren,
        setChildLocked,
        guardrails,
        toggleGuardrail,
        setGuardrailsForChild,
        overrideMinutes,
        addOverrideMinutes,
        clearOverrideMinutes,
        timeLimits,
        updateTimeLimits,
        checkContentSafety,
        toast,
        showToast,
        dismissToast,
        triggerToastUndo,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
