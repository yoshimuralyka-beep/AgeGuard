import React, { useState } from "react";
import {
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import BottomNav from "../components/BottomNav";
import { useApp } from "../context/AppContext";

const WEEKLY_TELEMETRY = [
  { day: "Mon", hrs: "2.4h", pct: 48 },
  { day: "Tue", hrs: "3.1h", pct: 64 },
  { day: "Wed", hrs: "2.0h", pct: 40 },
  { day: "Thu", hrs: "3.6h", pct: 74 },
  { day: "Fri", hrs: "2.8h", pct: 58 },
  { day: "Sat", hrs: "4.1h", pct: 84 },
  { day: "Sun", hrs: "2.5h", pct: 52 },
];

export default function ParentDashboardScreen() {
  const {
    navigate,
    setSelectedChild,
    childProfiles,
    guardianAccount,
    tamperLockArmed,
    setTamperLockArmed,
    bedtimeActive,
    setBedtimeActive,
    netPaused,
    setNetPaused,
    mayaRequestStatus,
    setMayaRequestStatus,
    pushActivity,
    activities,
    showBanner,
  } = useApp();

  const [mayaModalOpen, setMayaModalOpen] = useState(false);

  const leo = childProfiles.Leo;
  const maya = childProfiles.Maya;

  const blockedCount = activities.filter((a) => a.status === "blocked").length;

  const handleOpenProfile = (childId) => {
    setSelectedChild(childId);
    navigate("profiles");
  };

  const handleMayaDecision = (decision, label) => {
    setMayaRequestStatus(decision);
    setMayaModalOpen(false);
    pushActivity({
      title: "YouTube Kids Access",
      category: "Streaming Media",
      childId: "Maya",
      childName: maya.name.split(" ")[0],
      status: decision === "denied" ? "blocked" : "allowed",
      icon: "play-circle-outline",
      badgeText: decision === "denied" ? undefined : label,
      metaRight: decision === "denied" ? "Denied" : "Guardian Approved",
    });
    showBanner(`Maya's request: ${label}`, decision === "denied" ? "danger" : "success");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Navy Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoBox}>
            <MaterialCommunityIcons name="shield-check" size={19} color="#2dd4bf" />
          </View>
          <View>
            <Text style={styles.brandText}>AgeGuard</Text>
            <Text style={styles.statusTag}>PROTECTED · LIVE</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigate("activity")}
          >
            <Ionicons name="notifications-outline" size={20} color="#ffffff" />
            <View style={styles.notifDot} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.avatarBtn}
            onPress={() => navigate("login")}
          >
            <Text style={styles.avatarText}>
              {guardianAccount.name
                .split(" ")
                .map((s) => s[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Welcome / Protection Hero */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroPill}>
              <View style={styles.heroPillDot} />
              <Text style={styles.heroPillText}>FAMILY SHIELD ACTIVE</Text>
            </View>
            <Text style={styles.heroGuardian}>{guardianAccount.name}</Text>
          </View>
          <Text style={styles.heroTitle}>2 Protected Devices Online</Text>
          <Text style={styles.heroSub}>
            Hardware DNS filtering & under-13 safe-harbor rules enforced across all profiles.
          </Text>
          <View style={styles.heroMetricsRow}>
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricVal}>2h 30m</Text>
              <Text style={styles.heroMetricLbl}>Total Screen Time</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricVal}>{blockedCount}</Text>
              <Text style={styles.heroMetricLbl}>Interceptions Today</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroMetric}>
              <Text style={styles.heroMetricVal}>99.8%</Text>
              <Text style={styles.heroMetricLbl}>Policy Compliance</Text>
            </View>
          </View>
        </View>

        {/* Action Required: Maya Request */}
        {mayaRequestStatus === "pending" && (
          <View style={styles.alertCard}>
            <View style={styles.alertHeader}>
              <View style={styles.alertIconWrap}>
                <Ionicons name="time-outline" size={18} color="#b45309" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.alertTitle}>
                  {maya.name.split(" ")[0]} requested YouTube Kids
                </Text>
                <Text style={styles.alertSub}>
                  +30m supervised video request · Junior Guard ({maya.grade})
                </Text>
              </View>
            </View>
            <View style={styles.alertActions}>
              <TouchableOpacity
                style={styles.alertPrimaryBtn}
                onPress={() => setMayaModalOpen(true)}
              >
                <Text style={styles.alertPrimaryText}>Review Request</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.alertSecondaryBtn}
                onPress={() => handleMayaDecision("denied", "Denied")}
              >
                <Text style={styles.alertSecondaryText}>Decline</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Child Profiles Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Protected Children</Text>
          <TouchableOpacity onPress={() => navigate("profiles")}>
            <Text style={styles.sectionLink}>Manage Profiles</Text>
          </TouchableOpacity>
        </View>

        {[leo, maya].map((child) => (
          <TouchableOpacity
            key={child.id}
            style={styles.childCard}
            activeOpacity={0.85}
            onPress={() => handleOpenProfile(child.id)}
          >
            <View style={styles.childTop}>
              <View style={styles.childAvatar}>
                <Text style={styles.childInitials}>{child.initials}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.childNameRow}>
                  <Text style={styles.childName}>{child.name}</Text>
                  <View style={styles.ageTag}>
                    <Text style={styles.ageTagText}>Age {child.age}</Text>
                  </View>
                </View>
                <Text style={styles.childMeta}>
                  {child.grade} · {child.device}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
            </View>

            <View style={styles.progressMeta}>
              <Text style={styles.progressLeft}>
                {child.screenTimeUsedLabel} used ({child.screenTimeLimitLabel})
              </Text>
              <Text style={styles.progressRight}>
                {child.linkedAccounts.length} linked accounts
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[styles.progressFill, { width: `${child.screenTimePct}%` }]}
              />
            </View>
          </TouchableOpacity>
        ))}

        {/* Supervisory Quick Controls */}
        <Text style={[styles.sectionTitle, { marginTop: 8, marginBottom: 10 }]}>
          Supervisory Controls
        </Text>
        <View style={styles.controlsGrid}>
          <TouchableOpacity
            style={[styles.controlBtn, tamperLockArmed && styles.controlBtnActive]}
            onPress={() => {
              const next = !tamperLockArmed;
              setTamperLockArmed(next);
              showBanner(next ? "Tamper Lock armed" : "Tamper Lock disarmed");
            }}
          >
            <Ionicons
              name="lock-closed-outline"
              size={20}
              color={tamperLockArmed ? "#ffffff" : "#0b1329"}
            />
            <Text
              style={[styles.controlLabel, tamperLockArmed && styles.controlLabelActive]}
            >
              Tamper Lock
            </Text>
            <Text style={[styles.controlState, tamperLockArmed && { color: "#2dd4bf" }]}>
              {tamperLockArmed ? "ARMED" : "OFF"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.controlBtn, bedtimeActive && styles.controlBtnActive]}
            onPress={() => {
              const next = !bedtimeActive;
              setBedtimeActive(next);
              showBanner(next ? "Bedtime downtime enforced" : "Bedtime mode paused");
            }}
          >
            <Ionicons
              name="moon-outline"
              size={20}
              color={bedtimeActive ? "#ffffff" : "#0b1329"}
            />
            <Text
              style={[styles.controlLabel, bedtimeActive && styles.controlLabelActive]}
            >
              Bedtime
            </Text>
            <Text style={[styles.controlState, bedtimeActive && { color: "#2dd4bf" }]}>
              {bedtimeActive ? "ACTIVE" : "21:00"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.controlBtn, netPaused && styles.controlBtnDanger]}
            onPress={() => {
              const next = !netPaused;
              setNetPaused(next);
              showBanner(
                next ? "Family internet paused" : "Family internet restored",
                next ? "danger" : "success"
              );
            }}
          >
            <Ionicons
              name="wifi-outline"
              size={20}
              color={netPaused ? "#ffffff" : "#0b1329"}
            />
            <Text style={[styles.controlLabel, netPaused && styles.controlLabelActive]}>
              Pause Net
            </Text>
            <Text style={[styles.controlState, netPaused && { color: "#fecaca" }]}>
              {netPaused ? "PAUSED" : "ONLINE"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Weekly Screen Time Telemetry */}
        <View style={styles.telemetryCard}>
          <View style={styles.telemetryHeader}>
            <Text style={styles.telemetryTitle}>Weekly Telemetry</Text>
            <TouchableOpacity onPress={() => navigate("activity")}>
              <Text style={styles.sectionLink}>View Full Log</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.barsRow}>
            {WEEKLY_TELEMETRY.map((item) => (
              <View key={item.day} style={styles.barCol}>
                <Text style={styles.barHrs}>{item.hrs}</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { height: `${item.pct}%` }]} />
                </View>
                <Text style={styles.barDay}>{item.day}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <BottomNav currentTab="dashboard" />

      {/* Maya Approval Modal */}
      <Modal visible={mayaModalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>YouTube Kids Access Request</Text>
            <Text style={styles.modalSub}>
              {maya.name} ({maya.grade}) requested +30 minutes of supervised playback.
            </Text>
            <View style={{ gap: 10, marginTop: 16 }}>
              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={() => handleMayaDecision("approved_30m", "Approved (+30m)")}
              >
                <Text style={styles.modalPrimaryText}>Approve for 30 Minutes</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSecondaryBtn}
                onPress={() => handleMayaDecision("whitelisted", "Whitelisted Today")}
              >
                <Text style={styles.modalSecondaryText}>Allow Curated Channels Today</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setMayaModalOpen(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f4f7fb",
  },
  header: {
    backgroundColor: "#0b1329",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logoBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#162447",
    alignItems: "center",
    justifyContent: "center",
  },
  brandText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800",
  },
  statusTag: {
    color: "#2dd4bf",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  notifDot: {
    position: "absolute",
    top: 8,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#2dd4bf",
  },
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#1e293b",
    borderWidth: 1.5,
    borderColor: "#2dd4bf",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  heroCard: {
    backgroundColor: "#0b1329",
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  heroPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(45,212,191,0.14)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  heroPillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#2dd4bf",
  },
  heroPillText: {
    color: "#2dd4bf",
    fontSize: 10,
    fontWeight: "800",
  },
  heroGuardian: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "600",
  },
  heroTitle: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "800",
  },
  heroSub: {
    color: "#94a3b8",
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
  heroMetricsRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 14,
    paddingVertical: 12,
    marginTop: 14,
  },
  heroMetric: {
    flex: 1,
    alignItems: "center",
  },
  heroMetricVal: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "800",
  },
  heroMetricLbl: {
    color: "#94a3b8",
    fontSize: 10,
    marginTop: 2,
  },
  heroDivider: {
    width: 1,
    height: 26,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  alertCard: {
    backgroundColor: "#fffbeb",
    borderWidth: 1,
    borderColor: "#fde68a",
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  alertHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  alertIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#fef3c7",
    alignItems: "center",
    justifyContent: "center",
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#78350f",
  },
  alertSub: {
    fontSize: 12,
    color: "#92400e",
    marginTop: 2,
  },
  alertActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  alertPrimaryBtn: {
    flex: 1,
    backgroundColor: "#0b1329",
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: "center",
  },
  alertPrimaryText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  alertSecondaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#fcd34d",
    alignItems: "center",
  },
  alertSecondaryText: {
    color: "#78350f",
    fontSize: 12,
    fontWeight: "700",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0b1329",
  },
  sectionLink: {
    fontSize: 12,
    fontWeight: "700",
    color: "#00838f",
  },
  childCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 10,
  },
  childTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  childAvatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#e0f2fe",
    alignItems: "center",
    justifyContent: "center",
  },
  childInitials: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0369a1",
  },
  childNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  childName: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0f172a",
  },
  ageTag: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  ageTagText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#475569",
  },
  childMeta: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 2,
  },
  progressMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    marginBottom: 6,
  },
  progressLeft: {
    fontSize: 11,
    fontWeight: "600",
    color: "#334155",
  },
  progressRight: {
    fontSize: 11,
    fontWeight: "700",
    color: "#00838f",
  },
  progressTrack: {
    height: 7,
    backgroundColor: "#e2e8f0",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#00838f",
    borderRadius: 4,
  },
  controlsGrid: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  controlBtn: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 4,
  },
  controlBtnActive: {
    backgroundColor: "#0b1329",
    borderColor: "#0b1329",
  },
  controlBtnDanger: {
    backgroundColor: "#ba1a1a",
    borderColor: "#ba1a1a",
  },
  controlLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0f172a",
  },
  controlLabelActive: {
    color: "#ffffff",
  },
  controlState: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748b",
  },
  telemetryCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  telemetryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  telemetryTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0b1329",
  },
  barsRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    height: 110,
  },
  barCol: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  barHrs: {
    fontSize: 9,
    fontWeight: "700",
    color: "#64748b",
  },
  barTrack: {
    width: 14,
    height: 70,
    backgroundColor: "#f1f5f9",
    borderRadius: 6,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  barFill: {
    width: "100%",
    backgroundColor: "#00838f",
    borderRadius: 6,
  },
  barDay: {
    fontSize: 10,
    fontWeight: "700",
    color: "#475569",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(11,19,41,0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0b1329",
  },
  modalSub: {
    fontSize: 13,
    color: "#475569",
    marginTop: 6,
    lineHeight: 18,
  },
  modalPrimaryBtn: {
    backgroundColor: "#0b1329",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  modalPrimaryText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  modalSecondaryBtn: {
    backgroundColor: "#e0f2fe",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  modalSecondaryText: {
    color: "#0369a1",
    fontSize: 14,
    fontWeight: "700",
  },
  modalCancelBtn: {
    paddingVertical: 10,
    alignItems: "center",
  },
  modalCancelText: {
    color: "#64748b",
    fontSize: 13,
    fontWeight: "700",
  },
});
