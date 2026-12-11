import React, { useEffect, useState } from "react";
import {
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import BottomNav from "../components/BottomNav";
import { useApp } from "../context/AppContext";

const GUARDRAIL_ITEMS = [
  {
    key: "social",
    title: "Social Media Age Gates",
    badge: "13+ Lock",
    desc: "Blocks TikTok, Discord, and Snapchat without parental co-signed token.",
  },
  {
    key: "games",
    title: "Mature & Unrated Games",
    badge: "PEGI 12",
    desc: "Restricts 16+/18+ App Store titles and suppresses in-app microtransactions.",
  },
  {
    key: "web",
    title: "Explicit Web & SafeSearch",
    badge: "DNS Locked",
    desc: "Forces SafeSearch and filters adult domains at the DNS resolver.",
  },
  {
    key: "ai",
    title: "AI Assistant Restrictions",
    badge: "Filtered",
    desc: "Enforces moderated age-safe prompt filtering on external AI endpoints.",
  },
];

const NEXT_STATUS = {
  Verified: "Monitored",
  Monitored: "Restricted",
  Restricted: "Verified",
};

export default function ChildProfileManagementScreen() {
  const {
    navigate,
    selectedChild,
    setSelectedChild,
    childProfiles,
    updateChildProfile,
    addLinkedAccount,
    updateLinkedAccount,
    removeLinkedAccount,
    guardrails,
    toggleGuardrail,
    overrideMinutes,
    addOverrideMinutes,
    timeLimits,
    updateTimeLimits,
    leoLocked,
    setLeoLocked,
    pushActivity,
    showBanner,
  } = useApp();

  const profile = childProfiles[selectedChild];
  const childGuardrails = guardrails[selectedChild];
  const activeCount = Object.values(childGuardrails).filter(Boolean).length;

  // Profile Editor State
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const [draftAge, setDraftAge] = useState(String(profile.age));
  const [draftGrade, setDraftGrade] = useState(profile.grade);
  const [draftDevice, setDraftDevice] = useState(profile.device);
  const [draftTier, setDraftTier] = useState(profile.tier);

  useEffect(() => {
    setDraftName(profile.name);
    setDraftAge(String(profile.age));
    setDraftGrade(profile.grade);
    setDraftDevice(profile.device);
    setDraftTier(profile.tier);
    setEditingProfile(false);
  }, [selectedChild, profile.name, profile.age, profile.grade, profile.device, profile.tier]);

  // Add Linked Account Modal
  const [addAccOpen, setAddAccOpen] = useState(false);
  const [accPlatform, setAccPlatform] = useState("");
  const [accHandle, setAccHandle] = useState("");
  const [accCategory, setAccCategory] = useState("Education");
  const [accStatus, setAccStatus] = useState("Monitored");

  // Fine-tune Limits Modal
  const [limitsOpen, setLimitsOpen] = useState(false);
  const [draftLimits, setDraftLimits] = useState(timeLimits[selectedChild]);

  // Lockdown Confirmation Modal
  const [lockModalOpen, setLockModalOpen] = useState(false);

  const handleSaveProfile = () => {
    const parsedAge = parseInt(draftAge, 10);
    updateChildProfile(selectedChild, {
      name: draftName.trim() || profile.name,
      age: Number.isFinite(parsedAge) && parsedAge > 0 ? parsedAge : profile.age,
      grade: draftGrade.trim() || profile.grade,
      device: draftDevice.trim() || profile.device,
      tier: draftTier.trim() || profile.tier,
    });
    setEditingProfile(false);
    showBanner("Child profile details saved", "success");
  };

  const handleAddAccount = () => {
    if (!accPlatform.trim() || !accHandle.trim()) {
      showBanner("Enter platform name and handle", "danger");
      return;
    }
    addLinkedAccount(selectedChild, {
      platform: accPlatform.trim(),
      handle: accHandle.trim(),
      category: accCategory.trim() || "General",
      status: accStatus,
    });
    setAccPlatform("");
    setAccHandle("");
    setAddAccOpen(false);
    showBanner("Linked online account added", "success");
  };

  const handleCycleStatus = (acc) => {
    const next = NEXT_STATUS[acc.status] || "Monitored";
    updateLinkedAccount(selectedChild, acc.id, { status: next });
    showBanner(`${acc.platform} set to ${next}`);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigate("dashboard")}
        >
          <Ionicons name="arrow-back" size={20} color="#ffffff" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.topTitle}>Child Detail</Text>
          <Text style={styles.topSub}>AGEGUARD MANAGED</Text>
        </View>
        <TouchableOpacity
          style={styles.auditBtn}
          onPress={() => navigate("activity")}
        >
          <Ionicons name="pulse-outline" size={16} color="#2dd4bf" />
          <Text style={styles.auditBtnText}>Audit Log</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Child Switcher */}
        <View style={styles.switcherRow}>
          {["Leo", "Maya"].map((id) => {
            const c = childProfiles[id];
            const active = selectedChild === id;
            return (
              <TouchableOpacity
                key={id}
                style={[styles.switchPill, active && styles.switchPillActive]}
                onPress={() => setSelectedChild(id)}
              >
                <Text style={[styles.switchText, active && styles.switchTextActive]}>
                  {c.name.split(" ")[0]} ({c.age}y)
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Dark Identity Hero Card */}
        <View style={styles.identityCard}>
          <View style={styles.identityTop}>
            <View style={styles.enforcedPill}>
              <View style={styles.enforcedDot} />
              <Text style={styles.enforcedText}>
                {selectedChild === "Leo" && leoLocked
                  ? "DEVICE LOCKED"
                  : "ENFORCEMENT ACTIVE"}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.editTrigger}
              onPress={() => setEditingProfile((prev) => !prev)}
            >
              <Ionicons name="create-outline" size={14} color="#2dd4bf" />
              <Text style={styles.editTriggerText}>
                {editingProfile ? "Cancel" : "Edit Profile"}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.identityRow}>
            <View style={styles.initialsBox}>
              <Text style={styles.initialsText}>{profile.initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.nameRow}>
                <Text style={styles.profileName}>{profile.name}</Text>
                <View style={styles.agePill}>
                  <Text style={styles.agePillText}>Age {profile.age}</Text>
                </View>
              </View>
              <Text style={styles.profileMeta}>
                {profile.grade} · {profile.device}
              </Text>
              <Text style={styles.profileTier}>{profile.tier}</Text>
            </View>
          </View>

          {editingProfile && (
            <View style={styles.editorBox}>
              <Text style={styles.editorLabel}>Full Name</Text>
              <TextInput
                style={styles.editorInput}
                value={draftName}
                onChangeText={setDraftName}
                placeholder="Child full name"
                placeholderTextColor="#94a3b8"
              />
              <View style={styles.editorRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.editorLabel}>Age</Text>
                  <TextInput
                    style={styles.editorInput}
                    value={draftAge}
                    onChangeText={setDraftAge}
                    keyboardType="number-pad"
                  />
                </View>
                <View style={{ flex: 2 }}>
                  <Text style={styles.editorLabel}>Grade</Text>
                  <TextInput
                    style={styles.editorInput}
                    value={draftGrade}
                    onChangeText={setDraftGrade}
                    placeholder="e.g. 7th Grade"
                    placeholderTextColor="#94a3b8"
                  />
                </View>
              </View>
              <Text style={styles.editorLabel}>Primary Device</Text>
              <TextInput
                style={styles.editorInput}
                value={draftDevice}
                onChangeText={setDraftDevice}
              />
              <Text style={styles.editorLabel}>Safety Tier</Text>
              <TextInput
                style={styles.editorInput}
                value={draftTier}
                onChangeText={setDraftTier}
              />
              <TouchableOpacity style={styles.saveProfileBtn} onPress={handleSaveProfile}>
                <Text style={styles.saveProfileText}>Save Profile Details</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Linked Online Accounts Section */}
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.cardTitle}>Linked Online Accounts</Text>
              <Text style={styles.cardSub}>
                Tap status badge to cycle Verified / Monitored / Restricted
              </Text>
            </View>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => setAddAccOpen(true)}
            >
              <Ionicons name="add" size={16} color="#ffffff" />
              <Text style={styles.addBtnText}>Add</Text>
            </TouchableOpacity>
          </View>

          {profile.linkedAccounts.length === 0 ? (
            <Text style={styles.emptyText}>No linked online accounts yet.</Text>
          ) : (
            profile.linkedAccounts.map((acc) => (
              <View key={acc.id} style={styles.accountRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.accPlatform}>{acc.platform}</Text>
                  <Text style={styles.accHandle}>
                    {acc.handle} · {acc.category}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[
                    styles.statusChip,
                    acc.status === "Verified"
                      ? styles.chipVerified
                      : acc.status === "Restricted"
                      ? styles.chipRestricted
                      : styles.chipMonitored,
                  ]}
                  onPress={() => handleCycleStatus(acc)}
                >
                  <Text
                    style={[
                      styles.statusChipText,
                      acc.status === "Verified"
                        ? { color: "#047857" }
                        : acc.status === "Restricted"
                        ? { color: "#ba1a1a" }
                        : { color: "#0369a1" },
                    ]}
                  >
                    {acc.status}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    removeLinkedAccount(selectedChild, acc.id);
                    showBanner(`Removed ${acc.platform}`);
                  }}
                  style={styles.deleteBtn}
                >
                  <Ionicons name="trash-outline" size={17} color="#94a3b8" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        {/* Temporary Permission Gate */}
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.cardTitle}>Temporary Permission Gate</Text>
            {overrideMinutes[selectedChild] > 0 && (
              <Text style={styles.overrideBadge}>
                +{overrideMinutes[selectedChild]}m active
              </Text>
            )}
          </View>
          <Text style={styles.cardSub}>
            Temporarily relax non-critical limits for supervised study or weekend media.
          </Text>
          <View style={styles.btnRow}>
            <TouchableOpacity
              style={styles.primaryActionBtn}
              onPress={() => {
                const next = addOverrideMinutes(selectedChild, 30);
                pushActivity({
                  title: `${profile.name.split(" ")[0]} +30m Screen Override`,
                  category: "Temporary Permission Gate",
                  childId: selectedChild,
                  childName: profile.name.split(" ")[0],
                  status: "allowed",
                  icon: "timer-outline",
                  badgeText: "Guardian Granted",
                  metaRight: `${next}m active`,
                });
                showBanner(`Granted +30m override (${next}m total)`, "success");
              }}
            >
              <Ionicons name="timer-outline" size={16} color="#ffffff" />
              <Text style={styles.primaryActionText}>+30m Override</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryActionBtn}
              onPress={() => {
                setDraftLimits(timeLimits[selectedChild]);
                setLimitsOpen(true);
              }}
            >
              <Ionicons name="options-outline" size={16} color="#0b1329" />
              <Text style={styles.secondaryActionText}>Fine-tune Limits</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Age Guardrails */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Age Guardrails</Text>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{activeCount} of 4 ON</Text>
          </View>
        </View>

        {GUARDRAIL_ITEMS.map((item) => {
          const isOn = childGuardrails[item.key];
          return (
            <View key={item.key} style={styles.guardCard}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <View style={styles.guardHeader}>
                  <Text style={styles.guardTitle}>{item.title}</Text>
                  <View style={styles.guardBadge}>
                    <Text style={styles.guardBadgeText}>{item.badge}</Text>
                  </View>
                </View>
                <Text style={styles.guardDesc}>{item.desc}</Text>
              </View>
              <Switch
                value={isOn}
                onValueChange={() => {
                  const next = toggleGuardrail(selectedChild, item.key);
                  showBanner(`${item.title} ${next ? "enabled" : "disabled"}`);
                }}
                trackColor={{ false: "#cbd5e1", true: "#0b1329" }}
                thumbColor="#ffffff"
              />
            </View>
          );
        })}

        {/* Instant Device Lockdown */}
        <TouchableOpacity
          style={styles.lockdownBtn}
          onPress={() => setLockModalOpen(true)}
        >
          <MaterialCommunityIcons name="shield-lock-outline" size={19} color="#ffffff" />
          <Text style={styles.lockdownText}>
            {selectedChild === "Leo" && leoLocked
              ? "Release Instant Device Lockdown"
              : "Instant Device Lockdown"}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <BottomNav currentTab="profiles" />

      {/* Add Linked Account Modal */}
      <Modal visible={addAccOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.modalTitle}>Link Online Account</Text>
              <TouchableOpacity onPress={() => setAddAccOpen(false)}>
                <Ionicons name="close" size={22} color="#475569" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalLabel}>Platform / Service</Text>
            <TextInput
              style={styles.modalInput}
              value={accPlatform}
              onChangeText={setAccPlatform}
              placeholder="e.g. Duolingo, Minecraft"
            />
            <Text style={styles.modalLabel}>Username or Email Handle</Text>
            <TextInput
              style={styles.modalInput}
              value={accHandle}
              onChangeText={setAccHandle}
              placeholder="e.g. @leo_plays"
            />
            <Text style={styles.modalLabel}>Category</Text>
            <TextInput
              style={styles.modalInput}
              value={accCategory}
              onChangeText={setAccCategory}
              placeholder="Education / Gaming / Social"
            />
            <Text style={styles.modalLabel}>Initial Governance Status</Text>
            <View style={styles.statusSelectRow}>
              {["Verified", "Monitored", "Restricted"].map((st) => (
                <TouchableOpacity
                  key={st}
                  style={[
                    styles.statusOption,
                    accStatus === st && styles.statusOptionActive,
                  ]}
                  onPress={() => setAccStatus(st)}
                >
                  <Text
                    style={[
                      styles.statusOptionText,
                      accStatus === st && { color: "#ffffff" },
                    ]}
                  >
                    {st}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={styles.modalSaveBtn} onPress={handleAddAccount}>
              <Text style={styles.modalSaveText}>Link Account to Profile</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Fine-tune Limits Modal */}
      <Modal visible={limitsOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Daily Category Limits (Minutes)</Text>
            <Text style={styles.cardSub}>Adjust daily quotas for {profile.name}</Text>
            {["social", "games", "web"].map((cat) => (
              <View key={cat} style={styles.limitRow}>
                <Text style={styles.limitLabel}>{cat.toUpperCase()}</Text>
                <View style={styles.limitControls}>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() =>
                      setDraftLimits((p) => ({
                        ...p,
                        [cat]: Math.max(0, p[cat] - 15),
                      }))
                    }
                  >
                    <Text style={styles.stepText}>-15</Text>
                  </TouchableOpacity>
                  <Text style={styles.limitValue}>{draftLimits[cat]}m</Text>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() =>
                      setDraftLimits((p) => ({ ...p, [cat]: p[cat] + 15 }))
                    }
                  >
                    <Text style={styles.stepText}>+15</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
            <TouchableOpacity
              style={styles.modalSaveBtn}
              onPress={() => {
                updateTimeLimits(selectedChild, draftLimits);
                setLimitsOpen(false);
                showBanner("Category time limits updated", "success");
              }}
            >
              <Text style={styles.modalSaveText}>Apply Time Limits</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Instant Lockdown Modal */}
      <Modal visible={lockModalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {selectedChild === "Leo" && leoLocked
                ? "Restore Device Access?"
                : `Lock ${profile.name}'s Device?`}
            </Text>
            <Text style={styles.cardSub}>
              Immediately suspends non-emergency apps & external DNS traffic.
            </Text>
            <View style={styles.btnRow}>
              <TouchableOpacity
                style={styles.secondaryActionBtn}
                onPress={() => setLockModalOpen(false)}
              >
                <Text style={styles.secondaryActionText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.primaryActionBtn, { backgroundColor: "#ba1a1a" }]}
                onPress={() => {
                  if (selectedChild === "Leo") setLeoLocked(!leoLocked);
                  setLockModalOpen(false);
                  pushActivity({
                    title: `${profile.name.split(" ")[0]} Device Lockdown`,
                    category: "Emergency Supervision",
                    childId: selectedChild,
                    childName: profile.name.split(" ")[0],
                    status: "blocked",
                    icon: "lock-closed-outline",
                    alertTitle: "Guardian Lockdown Toggled",
                    alertDescription: "Device hardware enforcement state updated.",
                    actionType: "diagnostics",
                  });
                  showBanner("Device lockdown state updated", "danger");
                }}
              >
                <Text style={styles.primaryActionText}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f4f7fb" },
  topBar: {
    backgroundColor: "#0b1329",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: { color: "#ffffff", fontSize: 15, fontWeight: "800" },
  topSub: { color: "#2dd4bf", fontSize: 10, fontWeight: "700", letterSpacing: 0.6 },
  auditBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(45,212,191,0.14)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  auditBtnText: { color: "#2dd4bf", fontSize: 12, fontWeight: "700" },
  scrollContent: { padding: 16, paddingBottom: 28 },
  switcherRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  switchPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    alignItems: "center",
  },
  switchPillActive: { backgroundColor: "#0b1329", borderColor: "#0b1329" },
  switchText: { fontSize: 13, fontWeight: "700", color: "#475569" },
  switchTextActive: { color: "#ffffff" },
  identityCard: {
    backgroundColor: "#0b1329",
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
  },
  identityTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  enforcedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(45,212,191,0.15)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  enforcedDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#2dd4bf" },
  enforcedText: { color: "#2dd4bf", fontSize: 10, fontWeight: "800" },
  editTrigger: { flexDirection: "row", alignItems: "center", gap: 4 },
  editTriggerText: { color: "#2dd4bf", fontSize: 12, fontWeight: "700" },
  identityRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  initialsBox: {
    width: 52,
    height: 52,
    borderRadius: 15,
    backgroundColor: "#334155",
    alignItems: "center",
    justifyContent: "center",
  },
  initialsText: { color: "#ffffff", fontSize: 18, fontWeight: "800" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  profileName: { color: "#ffffff", fontSize: 18, fontWeight: "800" },
  agePill: {
    backgroundColor: "rgba(45,212,191,0.2)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  agePillText: { color: "#5eead4", fontSize: 11, fontWeight: "700" },
  profileMeta: { color: "#cbd5e1", fontSize: 12, marginTop: 3 },
  profileTier: { color: "#94a3b8", fontSize: 11, marginTop: 2 },
  editorBox: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.12)",
    gap: 8,
  },
  editorRow: { flexDirection: "row", gap: 8 },
  editorLabel: { color: "#94a3b8", fontSize: 11, fontWeight: "700" },
  editorInput: {
    backgroundColor: "#162447",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: "#ffffff",
    fontSize: 13,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
  },
  saveProfileBtn: {
    backgroundColor: "#00838f",
    paddingVertical: 11,
    borderRadius: 11,
    alignItems: "center",
    marginTop: 4,
  },
  saveProfileText: { color: "#ffffff", fontSize: 13, fontWeight: "800" },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  cardTitle: { fontSize: 14, fontWeight: "800", color: "#0b1329" },
  cardSub: { fontSize: 12, color: "#64748b", marginTop: 2, lineHeight: 17 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#0b1329",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  addBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "700" },
  emptyText: { fontSize: 12, color: "#64748b", paddingVertical: 8 },
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  accPlatform: { fontSize: 13, fontWeight: "700", color: "#0f172a" },
  accHandle: { fontSize: 11, color: "#64748b", marginTop: 2 },
  statusChip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  chipVerified: { backgroundColor: "#d1fae5" },
  chipMonitored: { backgroundColor: "#e0f2fe" },
  chipRestricted: { backgroundColor: "#fee2e2" },
  statusChipText: { fontSize: 11, fontWeight: "800" },
  deleteBtn: { padding: 4 },
  overrideBadge: {
    backgroundColor: "#ccfbf1",
    color: "#0f766e",
    fontSize: 11,
    fontWeight: "800",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  btnRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  primaryActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#0b1329",
    paddingVertical: 11,
    borderRadius: 11,
  },
  primaryActionText: { color: "#ffffff", fontSize: 13, fontWeight: "700" },
  secondaryActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#f1f5f9",
    paddingVertical: 11,
    borderRadius: 11,
  },
  secondaryActionText: { color: "#0b1329", fontSize: 13, fontWeight: "700" },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: "#0b1329" },
  countPill: {
    backgroundColor: "#e0f2fe",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
  },
  countPillText: { fontSize: 11, fontWeight: "800", color: "#0369a1" },
  guardCard: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
  },
  guardHeader: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  guardTitle: { fontSize: 13, fontWeight: "800", color: "#0f172a" },
  guardBadge: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  guardBadgeText: { fontSize: 10, fontWeight: "700", color: "#475569" },
  guardDesc: { fontSize: 11, color: "#64748b", marginTop: 4, lineHeight: 16 },
  lockdownBtn: {
    backgroundColor: "#ba1a1a",
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 6,
  },
  lockdownText: { color: "#ffffff", fontSize: 14, fontWeight: "800" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(11,19,41,0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: { fontSize: 17, fontWeight: "800", color: "#0b1329" },
  modalLabel: { fontSize: 12, fontWeight: "700", color: "#334155", marginTop: 10, marginBottom: 4 },
  modalInput: {
    backgroundColor: "#f1f5f9",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: "#0f172a",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  statusSelectRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  statusOption: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
  },
  statusOptionActive: { backgroundColor: "#0b1329" },
  statusOptionText: { fontSize: 12, fontWeight: "700", color: "#334155" },
  modalSaveBtn: {
    backgroundColor: "#0b1329",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 16,
  },
  modalSaveText: { color: "#ffffff", fontSize: 14, fontWeight: "700" },
  limitRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  limitLabel: { fontSize: 13, fontWeight: "800", color: "#0f172a" },
  limitControls: { flexDirection: "row", alignItems: "center", gap: 10 },
  stepBtn: {
    backgroundColor: "#e2e8f0",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  stepText: { fontSize: 12, fontWeight: "800", color: "#0f172a" },
  limitValue: { fontSize: 14, fontWeight: "800", color: "#00838f", minWidth: 42, textAlign: "center" },
});
