import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import {
  ActivityLogEntry,
  ActivityStatus,
  ChildId,
  ChildProfile,
  ContentCheckResult,
  GuardianAccount,
  GuardianPreferences,
  GuardrailSettings,
  LinkedOnlineAccount,
  MayaRequestStatus,
  SavedContentRule,
  ScreenId,
  TimeLimits,
  ToastMessage,
  ToastUndoAction,
  TransitionType,
} from '../types';

const STORAGE_KEY_STATE = 'ageguard_family_state_v1';
const SECURE_KEY_ACCOUNT = 'ageguard_guardian_account_v1';
const SECURE_KEY_AUTH = 'ageguard_guardian_auth_v1';

export interface DeletedChildSnapshot {
  profile: ChildProfile;
  guardrails: GuardrailSettings;
  timeLimits: TimeLimits;
  overrideMinutes: number;
  locked: boolean;
  previousSelectedChild: ChildId;
}

interface AppContextValue {
  isHydrated: boolean;
  screen: ScreenId;
  transitionType: TransitionType;
  navigate: (to: ScreenId, transition?: TransitionType) => void;

  selectedChild: ChildId;
  setSelectedChild: (child: ChildId) => void;

  childProfiles: Record<ChildId, ChildProfile>;
  addChildProfile: (input: {
    name: string;
    age: number;
    grade: string;
    device: string;
    tier: string;
  }) => { ok: boolean; profile?: ChildProfile; error?: string };
  updateChildProfile: (
    childId: ChildId,
    updates: Partial<Pick<ChildProfile, 'name' | 'age' | 'grade' | 'device' | 'tier'>>
  ) => { ok: boolean; previousProfile?: ChildProfile; error?: string };
  restoreChildSnapshot: (previousProfile: ChildProfile) => void;
  deleteChildProfile: (
    childId: ChildId
  ) => { ok: boolean; snapshot?: DeletedChildSnapshot; error?: string };
  restoreDeletedChild: (snapshot: DeletedChildSnapshot) => void;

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
  removeActivityById: (
    id: string
  ) => { entry: ActivityLogEntry; index: number } | null;
  restoreActivityEntry: (entry: ActivityLogEntry, index?: number) => void;
  resolvePlaylistActivity: (status: ActivityStatus) => void;

  isAuthenticated: boolean;
  unauthorizedPromptOpen: boolean;
  setUnauthorizedPromptOpen: (open: boolean) => void;
  ensureParentAuthorized: () => boolean;
  guardianAccount: GuardianAccount;
  updateGuardianProfile: (
    updates: Partial<Pick<GuardianAccount, 'name' | 'email' | 'username' | 'pin'>>
  ) => void;
  restoreGuardianAccount: (previous: GuardianAccount) => void;
  authenticateUser: (
    identifier: string,
    password: string,
    rememberDevice: boolean
  ) => { ok: boolean; error?: string };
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
    grade: '7th Grade',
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
    grade: '3rd Grade',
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
    status: 'allowed',
    icon: 'sports_esports',
    badgeText: 'Allowed · Safe for Leo',
    metaRight: 'Played for 45 mins',
  },
  {
    id: 'act-2',
    title: 'Discord Web Invite',
    category: 'Social Media · Ages 13+',
    childId: 'Leo',
    childName: 'Leo',
    timestamp: '15:42',
    status: 'blocked',
    icon: 'forum',
    alertTitle: 'Blocked automatically by Under-13 protection',
    alertDescription:
      'Intended for ages 13 and above. Your child cannot open this chat invite unless you approve it.',
    actionType: 'rule',
  },
  {
    id: 'act-3',
    title: 'Art & Craft Studio Channel',
    category: 'Video Channel',
    childId: 'Maya',
    childName: 'Maya',
    timestamp: '14:15',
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
    status: 'allowed',
    icon: 'school',
    badgeText: 'Allowed · Kid-Friendly Learning',
    metaRight: 'Schoolwork',
  },
  {
    id: 'act-5',
    title: 'Unknown App Download',
    category: 'Device Safety Check',
    childId: 'Leo',
    childName: 'Leo',
    timestamp: '10:30',
    status: 'blocked',
    icon: 'security',
    alertTitle: 'Unverified app install was stopped',
    alertDescription:
      'Apps from outside the official store are blocked to protect the device from unsafe software.',
    actionType: 'diagnostics',
  },
];

const INITIAL_GUARDIAN_ACCOUNT: GuardianAccount = {
  name: 'Sarah Jenkins',
  username: 'sarah.jenkins',
  email: 'sarah.jenkins@example.com',
  password: 'guardian2025',
  pin: '2580',
  rememberDevice: true,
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
    title: 'Google Classroom',
    category: 'School & Learning',
    childId: 'Leo',
    childName: 'Leo',
    status: 'allowed',
    icon: 'menu_book',
    badgeText: 'Allowed · School Approved',
    metaRight: 'Homework Portal',
  },
  {
    title: 'TikTok Web Link',
    category: 'Social Media · Ages 13+',
    childId: 'Leo',
    childName: 'Leo',
    status: 'blocked',
    icon: 'block',
    alertTitle: 'Social app blocked by age rules',
    alertDescription:
      'Intended for ages 13 and above. Blocked automatically under Leo’s current safety rules.',
    actionType: 'rule',
  },
  {
    title: 'PBS Kids Science Lab',
    category: 'School & Learning',
    childId: 'Maya',
    childName: 'Maya',
    status: 'allowed',
    icon: 'science',
    badgeText: 'Allowed · Kid-Friendly',
    metaRight: '18 mins',
  },
  {
    title: 'Unmoderated AI Chat Site',
    category: 'AI Safety Filter',
    childId: 'Leo',
    childName: 'Leo',
    status: 'blocked',
    icon: 'smart_toy',
    alertTitle: 'Unfiltered chat website blocked',
    alertDescription:
      'External AI chat websites without child safety filters are turned off for this profile.',
    actionType: 'diagnostics',
  },
  {
    title: 'Spotify Kids Storytime',
    category: 'Audio & Stories',
    childId: 'Maya',
    childName: 'Maya',
    status: 'allowed',
    icon: 'headphones',
    badgeText: 'Allowed · Safe Audio',
    metaRight: '22 mins',
  },
];

function formatNowTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

async function readSecureItem(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  }
}

async function writeSecureItem(key: string, value: string): Promise<boolean> {
  try {
    await SecureStore.setItemAsync(key, value);
    return true;
  } catch {
    try {
      await AsyncStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isHydrated, setIsHydrated] = useState(false);
  const [screen, setScreen] = useState<ScreenId>('dashboard');
  const [transitionType, setTransitionType] = useState<TransitionType>('none');
  const [selectedChild, setSelectedChild] = useState<ChildId>('Leo');

  const [childProfiles, setChildProfiles] =
    useState<Record<ChildId, ChildProfile>>(INITIAL_CHILD_PROFILES);

  const [savedContentRules, setSavedContentRules] =
    useState<SavedContentRule[]>(INITIAL_SAVED_RULES);

  const [activities, setActivities] = useState<ActivityLogEntry[]>(INITIAL_ACTIVITIES);
  const [liveStreamActive, setLiveStreamActive] = useState(true);
  const simIndexRef = useRef(0);

  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [unauthorizedPromptOpen, setUnauthorizedPromptOpen] = useState(false);

  const [guardianAccount, setGuardianAccount] =
    useState<GuardianAccount>(INITIAL_GUARDIAN_ACCOUNT);
  const [guardianPreferences, setGuardianPreferences] =
    useState<GuardianPreferences>(INITIAL_PREFERENCES);

  const [tamperLockArmed, setTamperLockArmed] = useState(true);
  const [bedtimeActive, setBedtimeActive] = useState(false);
  const [netPaused, setNetPaused] = useState(false);
  const [mayaRequestStatus, setMayaRequestStatus] = useState<MayaRequestStatus>('pending');
  const [playlistRequestStatus, setPlaylistRequestStatus] =
    useState<ActivityStatus>('pending');
  const [notificationsRead, setNotificationsRead] = useState(false);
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
    Leo: { social: 45, games: 90, web: 60 },
    Maya: { social: 0, games: 45, web: 45 },
  });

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
      const effectiveDuration = durationMs ?? (undoAction ? 6500 : 3200);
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

  // Hydrate persisted family state on startup
  useEffect(() => {
    let active = true;
    async function loadPersistedState() {
      try {
        const [rawState, rawAccount, rawAuth] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY_STATE),
          readSecureItem(SECURE_KEY_ACCOUNT),
          readSecureItem(SECURE_KEY_AUTH),
        ]);

        if (!active) return;

        if (rawState) {
          const parsed = JSON.parse(rawState);
          if (parsed.childProfiles && Object.keys(parsed.childProfiles).length > 0) {
            setChildProfiles(parsed.childProfiles);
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
          if (parsed.lockedChildren) setLockedChildren(parsed.lockedChildren);
          if (parsed.guardrails) setGuardrails(parsed.guardrails);
          if (parsed.overrideMinutes) setOverrideMinutes(parsed.overrideMinutes);
          if (parsed.timeLimits) setTimeLimits(parsed.timeLimits);
          if (parsed.guardianPreferences) {
            setGuardianPreferences((prev) => ({ ...prev, ...parsed.guardianPreferences }));
          }
        }

        if (rawAccount) {
          const acc = JSON.parse(rawAccount);
          if (acc && acc.email) {
            setGuardianAccount((prev) => ({ ...prev, ...acc }));
          }
        }

        if (rawAuth !== null) {
          setIsAuthenticated(rawAuth === 'true');
        }
      } catch {
        // Fallback smoothly to initial seeded state if storage is corrupt or unavailable
      } finally {
        if (active) setIsHydrated(true);
      }
    }
    loadPersistedState();
    return () => {
      active = false;
    };
  }, []);

  // Persist non-sensitive family settings to AsyncStorage
  useEffect(() => {
    if (!isHydrated) return;
    const payload = JSON.stringify({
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
      lockedChildren,
      guardrails,
      overrideMinutes,
      timeLimits,
      guardianPreferences,
    });
    AsyncStorage.setItem(STORAGE_KEY_STATE, payload).catch(() => {
      // Do not fail silently without notifying if local storage write rejects
      showToast(
        'Could not save changes to device storage. Please check free space.',
        'error',
        'danger'
      );
    });
  }, [
    isHydrated,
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
    lockedChildren,
    guardrails,
    overrideMinutes,
    timeLimits,
    guardianPreferences,
    showToast,
  ]);

  // Persist guardian credentials & auth state securely
  useEffect(() => {
    if (!isHydrated) return;
    writeSecureItem(SECURE_KEY_ACCOUNT, JSON.stringify(guardianAccount));
    writeSecureItem(SECURE_KEY_AUTH, String(isAuthenticated));
  }, [isHydrated, guardianAccount, isAuthenticated]);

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

  const navigate = useCallback((to: ScreenId, transition: TransitionType = 'none') => {
    setTransitionType(transition);
    setScreen(to);
  }, []);

  const ensureParentAuthorized = useCallback(() => {
    if (!isAuthenticated) {
      setUnauthorizedPromptOpen(true);
      showToast(
        'Only the parent or guardian can change this setting.',
        'lock',
        'danger'
      );
      return false;
    }
    return true;
  }, [isAuthenticated, showToast]);

  const pushActivity = useCallback(
    (entry: Omit<ActivityLogEntry, 'id' | 'timestamp' | 'isLiveNew'>) => {
      const id = `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newEntry: ActivityLogEntry = {
        ...entry,
        id,
        timestamp: formatNowTime(),
        isLiveNew: true,
      };
      setActivities((prev) => [newEntry, ...prev]);
      return id;
    },
    []
  );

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
    if (!liveStreamActive) return;
    const intervalId = setInterval(() => {
      const template =
        SIMULATED_LIVE_EVENTS[simIndexRef.current % SIMULATED_LIVE_EVENTS.length];
      simIndexRef.current += 1;

      setChildProfiles((currentProfiles) => {
        const targetChild = currentProfiles[template.childId];
        if (!targetChild) return currentProfiles;
        const firstName = targetChild.name.split(' ')[0];
        pushActivity({
          ...template,
          childName: firstName,
        });
        return currentProfiles;
      });
    }, 14000);

    return () => clearInterval(intervalId);
  }, [liveStreamActive, pushActivity]);

  const resolvePlaylistActivity = useCallback((status: ActivityStatus) => {
    setPlaylistRequestStatus(status);
    setActivities((prev) =>
      prev.map((item) =>
        item.id === 'act-3'
          ? {
              ...item,
              status,
              badgeText: status === 'allowed' ? 'Allowed · Approved by you' : undefined,
              metaRight:
                status === 'allowed'
                  ? 'Approved just now'
                  : status === 'blocked'
                  ? 'Blocked by you'
                  : undefined,
              alertTitle: status === 'blocked' ? 'Blocked by parent decision' : undefined,
              alertDescription:
                status === 'blocked'
                  ? 'Your child cannot access this video channel.'
                  : undefined,
            }
          : item
      )
    );
  }, []);

  const addChildProfile = useCallback(
    (input: { name: string; age: number; grade: string; device: string; tier: string }) => {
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

      const newProfile: ChildProfile = {
        id,
        name: cleanName,
        age: input.age,
        grade: input.grade.trim() || 'Student',
        tier: input.tier,
        tierSubtitle:
          TIER_SUBTITLES[input.tier] || 'Protected under family safety settings',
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
      updates: Partial<Pick<ChildProfile, 'name' | 'age' | 'grade' | 'device' | 'tier'>>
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
      const nextTier = updates.tier !== undefined ? updates.tier : current.tier;

      setChildProfiles((prev) => ({
        ...prev,
        [childId]: {
          ...current,
          ...updates,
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
        metaRight: updates.grade || current.grade,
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
      const keys = Object.keys(childProfiles);
      if (keys.length <= 1) {
        return {
          ok: false,
          error: 'You need at least one child profile in AgeGuard.',
        };
      }
      const target = childProfiles[childId];
      if (!target) {
        return {
          ok: false,
          error: 'Something went wrong. Your changes were not saved. Please try again.',
        };
      }

      const snapshot: DeletedChildSnapshot = {
        profile: { ...target, linkedAccounts: [...target.linkedAccounts] },
        guardrails: {
          ...(guardrails[childId] || { social: true, games: true, web: true, ai: true }),
        },
        timeLimits: { ...(timeLimits[childId] || { social: 30, games: 60, web: 60 }) },
        overrideMinutes: overrideMinutes[childId] || 0,
        locked: Boolean(lockedChildren[childId]),
        previousSelectedChild: selectedChild,
      };

      const remainingIds = keys.filter((k) => k !== childId);
      setChildProfiles((prev) => {
        const copy = { ...prev };
        delete copy[childId];
        return copy;
      });
      if (selectedChild === childId && remainingIds.length > 0) {
        setSelectedChild(remainingIds[0]);
      }

      return { ok: true, snapshot };
    },
    [childProfiles, guardrails, lockedChildren, overrideMinutes, selectedChild, timeLimits]
  );

  const restoreDeletedChild = useCallback((snapshot: DeletedChildSnapshot) => {
    const id = snapshot.profile.id;
    setChildProfiles((prev) => ({ ...prev, [id]: snapshot.profile }));
    setGuardrails((prev) => ({ ...prev, [id]: snapshot.guardrails }));
    setTimeLimits((prev) => ({ ...prev, [id]: snapshot.timeLimits }));
    setOverrideMinutes((prev) => ({ ...prev, [id]: snapshot.overrideMinutes }));
    setLockedChildren((prev) => ({ ...prev, [id]: snapshot.locked }));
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
    (updates: Partial<Pick<GuardianAccount, 'name' | 'email' | 'username' | 'pin'>>) => {
      setGuardianAccount((prev) => ({ ...prev, ...updates }));
    },
    []
  );

  const restoreGuardianAccount = useCallback((previous: GuardianAccount) => {
    setGuardianAccount(previous);
  }, []);

  const updateGuardianPreferences = useCallback((updates: Partial<GuardianPreferences>) => {
    setGuardianPreferences((prev) => ({ ...prev, ...updates }));
  }, []);

  const authenticateUser = useCallback(
    (identifier: string, password: string, rememberDevice: boolean) => {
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
            'We could not find an account with that email or username. Please check for typos (try sarah.jenkins@example.com).',
        };
      }
      if (password !== guardianAccount.password) {
        return {
          ok: false,
          error:
            'That password does not match our records. Try again or tap "Forgot password?" to create a new one.',
        };
      }
      setGuardianAccount((prev) => ({ ...prev, rememberDevice }));
      setIsAuthenticated(true);
      setUnauthorizedPromptOpen(false);
      pushActivity({
        title: 'Parent Account Signed In',
        category: 'Account Security',
        childId: 'Leo',
        childName: 'Parent',
        status: 'allowed',
        icon: 'verified_user',
        badgeText: 'Parent Verified',
        metaRight: rememberDevice ? 'Remembered 30 days' : 'This session only',
      });
      return { ok: true };
    },
    [guardianAccount.email, guardianAccount.password, guardianAccount.username, pushActivity]
  );

  const authenticateWithBiometrics = useCallback(() => {
    setIsAuthenticated(true);
    setUnauthorizedPromptOpen(false);
    pushActivity({
      title: 'Signed In with Face ID',
      category: 'Account Security',
      childId: 'Leo',
      childName: 'Parent',
      status: 'allowed',
      icon: 'face',
      badgeText: 'Face ID Verified',
      metaRight: 'Just now',
    });
  }, [pushActivity]);

  const resetGuardianPassword = useCallback((newPassword: string) => {
    setGuardianAccount((prev) => ({ ...prev, password: newPassword }));
  }, []);

  const signOut = useCallback(() => {
    setIsAuthenticated(false);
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
    pushActivity({
      title: 'All Child Devices Disconnected',
      category: 'Device Reset',
      childId: Object.keys(childProfiles)[0] || 'Leo',
      childName: 'All Children',
      status: 'blocked',
      icon: 'phonelink_erase',
      alertTitle: 'Devices unlinked by parent',
      alertDescription:
        'All paired phones and tablets were removed from this parent account.',
    });
  }, [childProfiles, pushActivity]);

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
      const q = query.toLowerCase();
      const child = childProfiles[childId] || Object.values(childProfiles)[0];
      const firstName = child ? child.name.split(' ')[0] : 'your child';
      const childAge = child ? child.age : 12;

      if (
        q.includes('khan') ||
        q.includes('pbs') ||
        q.includes('duolingo') ||
        q.includes('national geographic') ||
        q.includes('scratch')
      ) {
        return {
          query,
          verdict: 'allowed',
          headline: `Safe for ${firstName} (Age ${childAge})`,
          ageGuidance: 'Suitable for all ages (6+)',
          reason:
            'This is a trusted learning site with no unmoderated public chat or mature content.',
          recommendation: `${firstName} can use this freely without needing extra approval.`,
        };
      }

      if (q.includes('minecraft') || q.includes('roblox') || q.includes('youtube kids')) {
        const isYoung = childAge < 10;
        return {
          query,
          verdict: isYoung ? 'caution' : 'allowed',
          headline: isYoung
            ? `Okay with supervision for ${firstName}`
            : `Appropriate for ${firstName} (Age ${childAge})`,
          ageGuidance: 'Intended for ages 7–12 with parent settings',
          reason: isYoung
            ? `Includes online player interactions or open video browsing that works best with ${firstName}'s parent controls turned on.`
            : `Matches ${firstName}'s age settings when chat filters and purchase blocks remain active.`,
          recommendation: isYoung
            ? 'Keep chat disabled and set a daily time limit.'
            : 'Allowed under your current game and media protection rules.',
        };
      }

      if (
        q.includes('discord') ||
        q.includes('tiktok') ||
        q.includes('snapchat') ||
        q.includes('instagram') ||
        q.includes('reddit') ||
        q.includes('social-stream') ||
        q.includes('omegle') ||
        q.includes('gta') ||
        q.includes('call of duty')
      ) {
        const isTeen16 =
          q.includes('reddit') ||
          q.includes('gta') ||
          q.includes('call of duty') ||
          q.includes('social-stream');
        const minAge = isTeen16 ? 16 : 13;
        return {
          query,
          verdict: childAge >= minAge ? 'caution' : 'restricted',
          headline:
            childAge >= minAge
              ? `Requires caution for ${firstName}`
              : `Restricted for ${firstName} (Age ${childAge})`,
          ageGuidance: `Intended for ages ${minAge} and above`,
          reason:
            childAge >= minAge
              ? 'Contains open public messaging or mature user content.'
              : `Because ${firstName} is ${childAge}, AgeGuard blocks apps and sites meant for ages ${minAge}+ to prevent contact with strangers and mature themes.`,
          recommendation:
            childAge >= minAge
              ? 'Review privacy settings together before allowing.'
              : 'Your child cannot access this content unless you grant temporary permission.',
        };
      }

      return {
        query,
        verdict: 'unknown',
        headline: "We couldn't determine if this content is suitable",
        ageGuidance: 'Not yet rated in our family safety directory',
        reason:
          'This website or app name was not found in our verified library, or it may be too new to have an age rating.',
        recommendation: `Keep it blocked until you check the website yourself, or turn on "Ask Parent First" for ${firstName}.`,
      };
    },
    [childProfiles]
  );

  return (
    <AppContext.Provider
      value={{
        isHydrated,
        screen,
        transitionType,
        navigate,
        selectedChild,
        setSelectedChild,
        childProfiles,
        addChildProfile,
        updateChildProfile,
        restoreChildSnapshot,
        deleteChildProfile,
        restoreDeletedChild,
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
        removeActivityById,
        restoreActivityEntry,
        resolvePlaylistActivity,
        isAuthenticated,
        unauthorizedPromptOpen,
        setUnauthorizedPromptOpen,
        ensureParentAuthorized,
        guardianAccount,
        updateGuardianProfile,
        restoreGuardianAccount,
        authenticateUser,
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
