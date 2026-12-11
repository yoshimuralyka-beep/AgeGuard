import React, { useMemo, useState } from "react";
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

const MANUAL_EVENTS = [
  {
    title: "Wikipedia Science Portal",
    category: "Education & STEM",
    childId: "Leo",
    status: "allowed",
    icon: "book-outline",
    badgeText: "Verified Safe",
    metaRight: "Session: 12m",
  },
  {
    title: "Discord Web Invite",
    category: "Social Media (13+)",
    childId: "Leo",
    status: "blocked",
    icon: "chatbubbles-outline",
    alertTitle: "Triggered Age-Gate Filter",
    alertDescription:
      "Child device set to strict Under-13 privacy policy. Domain access revoked automatically.",
    actionType: "rule",
  },
  {
    title: "Khan Academy Kids Math",
    category: "Education & STEM",
    childId: "Maya",
    status: "allowed",
    icon: "school-outline",
    badgeText: "Age Certified (Under 8)",
    metaRight: "Curriculum Active",
  },
];

export default function ActivityHistoryLogScreen() {
  const {
    navigate,
    activities,
    liveStreamActive,
    setLiveStreamActive,
    pushActivity,
    resolvePlaylistActivity,
    childProfiles,
    showBanner,
  } = useApp();

  const [childFilter, setChildFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [diagOpen, setDiagOpen] = useState(false);
  const [manualIdx, setManualIdx] = useState(0);

  const filtered = useMemo(() => {
    return activities.filter((item) => {
      if (childFilter !== "all" && item.childId !== childFilter) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      return true;
    });
  }, [activities, childFilter, statusFilter]);

  const blockedCount = activities.filter((a) => a.status === "blocked").length;
  const allowedCount = activities.filter((a) => a.status === "allowed").length;
  const pendingCount = activities.filter((a) => a.status === "pending").length;

  const handlePushLiveEvent = () => {
    const template = MANUAL_EVENTS[manualIdx % MANUAL_EVENTS.length];
    setManualIdx((i) => i + 1);
    const childName = childProfiles[template.childId].name.split(" ")[0];
    pushActivity({ ...template, childName });
    showBanner(`Live event received: ${template.title}`);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          <View style={styles.logoBox}>
            <MaterialCommunityIcons name="shield-check" size={18} color="#2dd4bf" />
          </View>
          <View>
            <Text style={styles.topTitle}>Activity Log</Text>
            <Text style={styles.topSub}>
              {liveStreamActive ? "LIVE STREAMING TELEMETRY" : "STREAM PAUSED"}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={[
            styles.livePill,
            !liveStreamActive && { backgroundColor: "rgba(255,255,255,0.12)" },
          ]}
          onPress={() => {
            const next = !liveStreamActive;
            setLiveStreamActive(next);
            showBanner(next ? "Real-time stream resumed" : "Real-time stream paused");
          }}
        >
          <View
            style={[
              styles.liveDot,
              !liveStreamActive && { backgroundColor: "#94a3b8" },
            ]}
          />
          <Text style={styles.liveText}>{liveStreamActive ? "LIVE" : "PAUSED"}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Summary KPI Strip */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <Text style={[styles.kpiNum, { color: "#ba1a1a" }]}>{blockedCount}</Text>
            <Text style={styles.kpiLbl}>Blocked</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={[styles.kpiNum, { color: "#00838f" }]}>{allowedCount}</Text>
            <Text style={styles.kpiLbl}>Allowed</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={[styles.kpiNum, { color: "#b45309" }]}>{pendingCount}</Text>
            <Text style={styles.kpiLbl}>Pending</Text>
          </View>
        </View>

        {/* Push Live Event Action */}
        <TouchableOpacity style={styles.pushBtn} onPress={handlePushLiveEvent}>
          <Ionicons name="radio-outline" size={17} color="#ffffff" />
          <Text style={styles.pushBtnText}>Simulate Live Activity Push</Text>
        </TouchableOpacity>

        {/* Child Filter Pills */}
        <View style={styles.filterRow}>
          {[
            { id: "all", label: `All (${activities.length})` },
            { id: "Leo", label: childProfiles.Leo.name.split(" ")[0] },
            { id: "Maya", label: childProfiles.Maya.name.split(" ")[0] },
          ].map((f) => (
            <TouchableOpacity
              key={f.id}
              style={[styles.filterChip, childFilter === f.id && styles.filterChipActive]}
              onPress={() => setChildFilter(f.id)}
            >
              <Text
                style={[
                  styles.filterText,
                  childFilter === f.id && styles.filterTextActive,
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Status Filter Pills */}
        <View style={styles.filterRow}>
          {["all", "blocked", "allowed", "pending"].map((st) => (
            <TouchableOpacity
              key={st}
              style={[
                styles.statusChip,
                statusFilter === st && styles.statusChipActive,
              ]}
              onPress={() => setStatusFilter(st)}
            >
              <Text
                style={[
                  styles.statusChipText,
                  statusFilter === st && { color: "#ffffff" },
                ]}
              >
                {st.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Activity Feed Items */}
        {filtered.map((item) => {
          const isBlocked = item.status === "blocked";
          const isPending = item.status === "pending";
          return (
            <View key={item.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View
                  style={[
                    styles.iconWrap,
                    isBlocked
                      ? { backgroundColor: "#fee2e2" }
                      : isPending
                      ? { backgroundColor: "#fef3c7" }
                      : { backgroundColor: "#ccfbf1" },
                  ]}
                >
                  <Ionicons
                    name={item.icon || "shield-outline"}
                    size={19}
                    color={
                      isBlocked ? "#ba1a1a" : isPending ? "#b45309" : "#0f766e"
                    }
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.titleRow}>
                    <Text style={styles.itemTitle}>{item.title}</Text>
                    {item.isLiveNew && (
                      <View style={styles.newBadge}>
                        <Text style={styles.newBadgeText}>LIVE</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.itemSub}>
                    {item.category} · {item.childName}
                  </Text>
                </View>
                <Text style={styles.timeText}>{item.timestamp}</Text>
              </View>

              {item.alertTitle && (
                <View style={styles.alertBox}>
                  <Text style={styles.alertBoxTitle}>{item.alertTitle}</Text>
                  <Text style={styles.alertBoxDesc}>{item.alertDescription}</Text>
                </View>
              )}

              {item.status === "pending" && item.actionType === "pending-playlist" ? (
                <View style={styles.pendingActions}>
                  <TouchableOpacity
                    style={styles.allowBtn}
                    onPress={() => {
                      resolvePlaylistActivity("allowed");
                      showBanner("Playlist approved for Maya", "success");
                    }}
                  >
                    <Text style={styles.allowBtnText}>Review & Allow</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.declineBtn}
                    onPress={() => {
                      resolvePlaylistActivity("blocked");
                      showBanner("Playlist request declined", "danger");
                    }}
                  >
                    <Text style={styles.declineBtnText}>Decline</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.cardFooter}>
                  <View
                    style={[
                      styles.badgePill,
                      isBlocked
                        ? { backgroundColor: "#fee2e2" }
                        : { backgroundColor: "#d1fae5" },
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        isBlocked ? { color: "#ba1a1a" } : { color: "#047857" },
                      ]}
                    >
                      {item.badgeText || (isBlocked ? "ACCESS BLOCKED" : "Verified Safe")}
                    </Text>
                  </View>

                  {item.actionType === "rule" ? (
                    <TouchableOpacity onPress={() => navigate("content-warning")}>
                      <Text style={styles.actionLink}>View Rule →</Text>
                    </TouchableOpacity>
                  ) : item.actionType === "diagnostics" ? (
                    <TouchableOpacity onPress={() => setDiagOpen(true)}>
                      <Text style={styles.actionLink}>Diagnostics →</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.metaRight}>{item.metaRight || "Synced"}</Text>
                  )}
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>

      <BottomNav currentTab="activity" />

      {/* Diagnostics Modal */}
      <Modal visible={diagOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Tamper Lock Diagnostics</Text>
            <Text style={styles.modalSub}>
              Hardware attestation verified sideload prevention on Leo's Galaxy Tab S9. Zero unauthorized root permissions detected.
            </Text>
            <TouchableOpacity
              style={styles.modalBtn}
              onPress={() => setDiagOpen(false)}
            >
              <Text style={styles.modalBtnText}>Close</Text>
            </TouchableOpacity>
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
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  topLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  logoBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#162447",
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: { color: "#ffffff", fontSize: 16, fontWeight: "800" },
  topSub: { color: "#94a3b8", fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },
  livePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(45,212,191,0.16)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#2dd4bf" },
  liveText: { color: "#ffffff", fontSize: 11, fontWeight: "800" },
  scrollContent: { padding: 16, paddingBottom: 24 },
  kpiRow: { flexDirection: "row", gap: 10, marginBottom: 12 },
  kpiCard: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  kpiNum: { fontSize: 18, fontWeight: "800" },
  kpiLbl: { fontSize: 11, fontWeight: "600", color: "#64748b", marginTop: 2 },
  pushBtn: {
    backgroundColor: "#00838f",
    borderRadius: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginBottom: 12,
  },
  pushBtnText: { color: "#ffffff", fontSize: 13, fontWeight: "700" },
  filterRow: { flexDirection: "row", gap: 8, marginBottom: 10 },
  filterChip: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  filterChipActive: { backgroundColor: "#0b1329", borderColor: "#0b1329" },
  filterText: { fontSize: 12, fontWeight: "700", color: "#475569" },
  filterTextActive: { color: "#ffffff" },
  statusChip: {
    flex: 1,
    backgroundColor: "#e2e8f0",
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: "center",
  },
  statusChipActive: { backgroundColor: "#0b1329" },
  statusChipText: { fontSize: 10, fontWeight: "800", color: "#334155" },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 10,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  itemTitle: { fontSize: 14, fontWeight: "800", color: "#0f172a" },
  newBadge: {
    backgroundColor: "#ccfbf1",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 5,
  },
  newBadgeText: { fontSize: 9, fontWeight: "800", color: "#0f766e" },
  itemSub: { fontSize: 12, color: "#64748b", marginTop: 2 },
  timeText: { fontSize: 11, fontWeight: "700", color: "#64748b" },
  alertBox: {
    backgroundColor: "#fef2f2",
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },
  alertBoxTitle: { fontSize: 12, fontWeight: "800", color: "#ba1a1a" },
  alertBoxDesc: { fontSize: 11, color: "#7f1d1d", marginTop: 2, lineHeight: 16 },
  pendingActions: { flexDirection: "row", gap: 8, marginTop: 12 },
  allowBtn: {
    flex: 1,
    backgroundColor: "#0b1329",
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: "center",
  },
  allowBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "700" },
  declineBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
  },
  declineBtnText: { color: "#334155", fontSize: 12, fontWeight: "700" },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  badgePill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: "800" },
  actionLink: { fontSize: 12, fontWeight: "800", color: "#00838f" },
  metaRight: { fontSize: 11, fontWeight: "600", color: "#64748b" },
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
  modalTitle: { fontSize: 17, fontWeight: "800", color: "#0b1329" },
  modalSub: { fontSize: 13, color: "#475569", marginTop: 8, lineHeight: 19 },
  modalBtn: {
    backgroundColor: "#0b1329",
    paddingVertical: 11,
    borderRadius: 11,
    alignItems: "center",
    marginTop: 16,
  },
  modalBtnText: { color: "#ffffff", fontSize: 13, fontWeight: "700" },
});
