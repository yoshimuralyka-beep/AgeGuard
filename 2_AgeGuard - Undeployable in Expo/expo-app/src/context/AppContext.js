import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const INITIAL_CHILD_PROFILES = {
  Leo: {
    id: "Leo",
    name: "Leo Jenkins",
    age: 12,
    grade: "7th Grade",
    tier: "Teen Guard (12–14 yrs)",
    tierSubtitle: "PEGI 12 / PG-13 Baseline Compliance",
    device: "Galaxy Tab S9 · iPhone 13",
    screenTimeUsedLabel: "1h 45m",
    screenTimeLimitLabel: "3h limit",
    screenTimePct: 58,
    initials: "LJ",
    linkedAccounts: [
      {
        id: "acc-leo-1",
        platform: "Google Workspace for Education",
        handle: "leo.jenkins@oakridge.edu",
        status: "Verified",
        category: "School",
      },
      {
        id: "acc-leo-2",
        platform: "Roblox Family Account",
        handle: "@LeoBuilder12",
        status: "Monitored",
        category: "Gaming",
      },
      {
        id: "acc-leo-3",
        platform: "Discord Web",
        handle: "leo_j#0412",
        status: "Restricted",
        category: "Social (13+)",
      },
    ],
  },
  Maya: {
    id: "Maya",
    name: "Maya Jenkins",
    age: 8,
    grade: "3rd Grade",
    tier: "Junior Guard (6–9 yrs)",
    tierSubtitle: "PEGI 7 / G-Rated Curated Mode",
    device: "iPad Mini",
    screenTimeUsedLabel: "45m",
    screenTimeLimitLabel: "1h 30m limit",
    screenTimePct: 50,
    initials: "MJ",
    linkedAccounts: [
      {
        id: "acc-maya-1",
        platform: "Khan Academy Kids",
        handle: "maya.jenkins@oakridge.edu",
        status: "Verified",
        category: "Education",
      },
      {
        id: "acc-maya-2",
        platform: "YouTube Kids",
        handle: "Maya Supervised Profile",
        status: "Monitored",
        category: "Media",
      },
    ],
  },
};

const INITIAL_ACTIVITIES = [
  {
    id: "act-1",
    title: "Roblox",
    category: "Gaming",
    childId: "Leo",
    childName: "Leo",
    timestamp: "16:40",
    status: "allowed",
    icon: "game-controller-outline",
    badgeText: "Verified Safe",
    metaRight: "Session: 45m",
  },
  {
    id: "act-2",
    title: "Discord Web Invite",
    category: "Social Media (13+)",
    childId: "Leo",
    childName: "Leo",
    timestamp: "15:42",
    status: "blocked",
    icon: "chatbubbles-outline",
    alertTitle: "Triggered Age-Gate Filter",
    alertDescription:
      "Child device set to strict Under-13 privacy policy. Domain access revoked automatically.",
    actionType: "rule",
  },
  {
    id: "act-3",
    title: "Art & Craft Studio Channel",
    category: "Streaming Media",
    childId: "Maya",
    childName: "Maya",
    timestamp: "14:15",
    status: "pending",
    icon: "play-circle-outline",
    actionType: "pending-playlist",
  },
  {
    id: "act-4",
    title: "Khan Academy",
    category: "Education & STEM",
    childId: "Maya",
    childName: "Maya",
    timestamp: "12:04",
    status: "allowed",
    icon: "school-outline",
    badgeText: "Age Certified (Under 8)",
    metaRight: "Curriculum Active",
  },
  {
    id: "act-5",
    title: "Unknown APK Package",
    category: "System Security Check",
    childId: "Leo",
    childName: "Leo",
    timestamp: "10:30",
    status: "blocked",
    icon: "shield-alert-outline",
    alertTitle: "Tamper Lock Prevented Installation",
    alertDescription:
      "Direct sideload blocked by hardware attestation profile. Device status stable.",
    actionType: "diagnostics",
  },
];

const SIMULATED_LIVE_EVENTS = [
  {
    title: "Google Classroom Sync",
    category: "Education & STEM",
    childId: "Leo",
    childName: "Leo",
    status: "allowed",
    icon: "book-outline",
    badgeText: "School Whitelisted",
    metaRight: "Homework Portal",
  },
  {
    title: "TikTok Web Redirect",
    category: "Social Media (13+)",
    childId: "Leo",
    childName: "Leo",
    status: "blocked",
    icon: "ban-outline",
    alertTitle: "Social Age Gate Enforced",
    alertDescription:
      "Blocked embedded short-video domain under active Teen Guard 13+ restriction.",
    actionType: "rule",
  },
  {
    title: "PBS Kids Science Lab",
    category: "Education & STEM",
    childId: "Maya",
    childName: "Maya",
    status: "allowed",
    icon: "flask-outline",
    badgeText: "Age Certified (Under 8)",
    metaRight: "Session: 18m",
  },
  {
    title: "Uncensored AI Chat Endpoint",
    category: "AI Assistant Filter",
    childId: "Leo",
    childName: "Leo",
    status: "blocked",
    icon: "hardware-chip-outline",
    alertTitle: "AI Guardrail Intercepted Request",
    alertDescription:
      "External unverified LLM endpoint halted at DNS resolver.",
    actionType: "diagnostics",
  },
  {
    title: "Spotify Kids Storytime",
    category: "Audio Media",
    childId: "Maya",
    childName: "Maya",
    status: "allowed",
    icon: "headset-outline",
    badgeText: "Verified Safe",
    metaRight: "Session: 22m",
  },
];

function formatNowTime() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [screen, setScreen] = useState("dashboard");
  const [selectedChild, setSelectedChild] = useState("Leo");
  const [childProfiles, setChildProfiles] = useState(INITIAL_CHILD_PROFILES);

  const [activities, setActivities] = useState(INITIAL_ACTIVITIES);
  const [liveStreamActive, setLiveStreamActive] = useState(true);
  const simIndexRef = useRef(0);

  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [guardianAccount, setGuardianAccount] = useState({
    name: "Sarah Jenkins",
    username: "sarah.jenkins",
    email: "sarah.jenkins@example.com",
    password: "password123",
    rememberDevice: true,
  });

  const [tamperLockArmed, setTamperLockArmed] = useState(true);
  const [bedtimeActive, setBedtimeActive] = useState(false);
  const [netPaused, setNetPaused] = useState(false);
  const [mayaRequestStatus, setMayaRequestStatus] = useState("pending");
  const [playlistRequestStatus, setPlaylistRequestStatus] = useState("pending");
  const [leoLocked, setLeoLocked] = useState(false);

  const [guardrails, setGuardrails] = useState({
    Leo: { social: true, games: true, web: true, ai: true },
    Maya: { social: true, games: true, web: true, ai: true },
  });

  const [overrideMinutes, setOverrideMinutes] = useState({ Leo: 0, Maya: 0 });
  const [timeLimits, setTimeLimits] = useState({
    Leo: { social: 45, games: 90, web: 60 },
    Maya: { social: 0, games: 45, web: 45 },
  });

  const [bannerMessage, setBannerMessage] = useState(null);
  const bannerTimerRef = useRef(null);

  const showBanner = useCallback((text, tone = "default") => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setBannerMessage({ text, tone });
    bannerTimerRef.current = setTimeout(() => setBannerMessage(null), 2600);
  }, []);

  const navigate = useCallback((to) => {
    setScreen(to);
  }, []);

  const pushActivity = useCallback((entry) => {
    const newEntry = {
      ...entry,
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: formatNowTime(),
      isLiveNew: true,
    };
    setActivities((prev) => [newEntry, ...prev]);
  }, []);

  useEffect(() => {
    if (!liveStreamActive) return;
    const id = setInterval(() => {
      const template =
        SIMULATED_LIVE_EVENTS[simIndexRef.current % SIMULATED_LIVE_EVENTS.length];
      simIndexRef.current += 1;
      setChildProfiles((currentProfiles) => {
        const target = currentProfiles[template.childId];
        const firstName = target ? target.name.split(" ")[0] : template.childName;
        pushActivity({ ...template, childName: firstName });
        return currentProfiles;
      });
    }, 9000);
    return () => clearInterval(id);
  }, [liveStreamActive, pushActivity]);

  const resolvePlaylistActivity = useCallback((status) => {
    setPlaylistRequestStatus(status);
    setActivities((prev) =>
      prev.map((item) =>
        item.id === "act-3"
          ? {
              ...item,
              status,
              badgeText: status === "allowed" ? "Approved by Parent" : undefined,
              metaRight: status === "allowed" ? "Allowed just now" : "Blocked",
            }
          : item
      )
    );
  }, []);

  const updateChildProfile = useCallback(
    (childId, updates) => {
      setChildProfiles((prev) => {
        const current = prev[childId];
        const nextName = updates.name !== undefined ? updates.name : current.name;
        const parts = nextName.trim().split(/\s+/);
        const initials =
          parts.length >= 2
            ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
            : nextName.slice(0, 2).toUpperCase();
        return {
          ...prev,
          [childId]: {
            ...current,
            ...updates,
            initials: initials || current.initials,
          },
        };
      });
      if (updates.name) {
        const shortName = updates.name.trim().split(/\s+/)[0];
        setActivities((prev) =>
          prev.map((a) => (a.childId === childId ? { ...a, childName: shortName } : a))
        );
      }
      pushActivity({
        title: `Profile Updated (${updates.name || childId})`,
        category: "Guardian Policy Change",
        childId,
        childName: (updates.name || childId).split(" ")[0],
        status: "allowed",
        icon: "person-outline",
        badgeText: "Synced to Device",
        metaRight: updates.grade || "Updated",
      });
    },
    [pushActivity]
  );

  const addLinkedAccount = useCallback(
    (childId, account) => {
      const newAcc = { ...account, id: `acc-${Date.now()}` };
      setChildProfiles((prev) => ({
        ...prev,
        [childId]: {
          ...prev[childId],
          linkedAccounts: [...prev[childId].linkedAccounts, newAcc],
        },
      }));
      pushActivity({
        title: `Linked ${account.platform}`,
        category: "Account Governance",
        childId,
        childName: childId,
        status: account.status === "Restricted" ? "blocked" : "allowed",
        icon: "link-outline",
        badgeText: account.status,
        metaRight: account.handle,
      });
    },
    [pushActivity]
  );

  const updateLinkedAccount = useCallback((childId, accountId, updates) => {
    setChildProfiles((prev) => ({
      ...prev,
      [childId]: {
        ...prev[childId],
        linkedAccounts: prev[childId].linkedAccounts.map((acc) =>
          acc.id === accountId ? { ...acc, ...updates } : acc
        ),
      },
    }));
  }, []);

  const removeLinkedAccount = useCallback((childId, accountId) => {
    setChildProfiles((prev) => ({
      ...prev,
      [childId]: {
        ...prev[childId],
        linkedAccounts: prev[childId].linkedAccounts.filter((acc) => acc.id !== accountId),
      },
    }));
  }, []);

  const updateGuardianProfile = useCallback((updates) => {
    setGuardianAccount((prev) => ({ ...prev, ...updates }));
  }, []);

  const authenticateUser = useCallback(
    (identifier, password, rememberDevice) => {
      const cleanId = identifier.trim().toLowerCase();
      if (!cleanId || !password.trim()) {
        return { ok: false, error: "Please fill in both email/username and security passcode." };
      }
      const matchesUser =
        cleanId === guardianAccount.email.toLowerCase() ||
        cleanId === guardianAccount.username.toLowerCase();
      if (!matchesUser) {
        return {
          ok: false,
          error: "Account not found. Try sarah.jenkins@example.com or sarah.jenkins.",
        };
      }
      if (password !== guardianAccount.password) {
        return {
          ok: false,
          error: "Incorrect security passcode. Use Forgot passcode? to reset.",
        };
      }
      setGuardianAccount((prev) => ({ ...prev, rememberDevice }));
      setIsAuthenticated(true);
      pushActivity({
        title: "Guardian Portal Sign-In",
        category: "Authentication Audit",
        childId: "Leo",
        childName: "Family Admin",
        status: "allowed",
        icon: "shield-checkmark-outline",
        badgeText: "256-bit Enclave Verified",
        metaRight: rememberDevice ? "Trusted 30d" : "Session Only",
      });
      return { ok: true };
    },
    [guardianAccount.email, guardianAccount.password, guardianAccount.username, pushActivity]
  );

  const authenticateWithBiometrics = useCallback(() => {
    setIsAuthenticated(true);
    pushActivity({
      title: "Face ID Hardware Enclave Sign-In",
      category: "Biometric Audit",
      childId: "Leo",
      childName: "Family Admin",
      status: "allowed",
      icon: "scan-outline",
      badgeText: "Biometric Confirmed",
      metaRight: "Enclave Auth",
    });
  }, [pushActivity]);

  const resetGuardianPassword = useCallback((newPassword) => {
    setGuardianAccount((prev) => ({ ...prev, password: newPassword }));
  }, []);

  const signOut = useCallback(() => {
    setIsAuthenticated(false);
    setScreen("login");
  }, []);

  const toggleGuardrail = useCallback((child, key) => {
    let nextVal = false;
    setGuardrails((prev) => {
      nextVal = !prev[child][key];
      return {
        ...prev,
        [child]: { ...prev[child], [key]: nextVal },
      };
    });
    return nextVal;
  }, []);

  const addOverrideMinutes = useCallback((child, mins) => {
    let nextTotal = 0;
    setOverrideMinutes((prev) => {
      nextTotal = prev[child] + mins;
      return { ...prev, [child]: nextTotal };
    });
    return nextTotal;
  }, []);

  const clearOverrideMinutes = useCallback((child) => {
    setOverrideMinutes((prev) => ({ ...prev, [child]: 0 }));
  }, []);

  const updateTimeLimits = useCallback((child, limits) => {
    setTimeLimits((prev) => ({ ...prev, [child]: limits }));
  }, []);

  return (
    <AppContext.Provider
      value={{
        screen,
        navigate,
        selectedChild,
        setSelectedChild,
        childProfiles,
        updateChildProfile,
        addLinkedAccount,
        updateLinkedAccount,
        removeLinkedAccount,
        activities,
        liveStreamActive,
        setLiveStreamActive,
        pushActivity,
        resolvePlaylistActivity,
        isAuthenticated,
        guardianAccount,
        updateGuardianProfile,
        authenticateUser,
        authenticateWithBiometrics,
        resetGuardianPassword,
        signOut,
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
        leoLocked,
        setLeoLocked,
        guardrails,
        toggleGuardrail,
        overrideMinutes,
        addOverrideMinutes,
        clearOverrideMinutes,
        timeLimits,
        updateTimeLimits,
        bannerMessage,
        showBanner,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
