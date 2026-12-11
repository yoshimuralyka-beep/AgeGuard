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
import AppHeader from "../components/AppHeader";
import BottomNav from "../components/BottomNav";
import { useApp } from "../context/AppContext";

export default function ContentWarningScreen() {
  const { navigate, guardianAccount, pushActivity, showBanner } = useApp();
  const [infoModal, setInfoModal] = useState(null);
  const [requestSent, setRequestSent] = useState(false);

  const guardianFirst = guardianAccount.name.split(" ")[0];

  const handleRequestApproval = () => {
    setRequestSent(true);
    pushActivity({
      title: "Approval Request: social-stream-app.io",
      category: "Content Gate Override",
      childId: "Leo",
      childName: "Leo",
      status: "pending",
      icon: "shield-outline",
      actionType: "rule",
    });
    showBanner(`Approval notification sent to ${guardianFirst}`, "success");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="Content Guard"
        subtitle="FILTER INTERCEPTION"
        onBack={() => navigate("activity")}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Shield Hero */}
        <View style={styles.heroWrap}>
          <View style={styles.shieldCircle}>
            <MaterialCommunityIcons name="shield-check" size={38} color="#00838f" />
            <View style={styles.shieldDot} />
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>ACTIVE GUARD FILTER</Text>
          </View>
          <Text style={styles.title}>This content requires parental approval</Text>
          <Text style={styles.subtitle}>
            The website or app you are opening is rated for ages 16+ or not yet classified under your Teen Guard profile.
          </Text>
        </View>

        {/* Blocked Domain Details Card */}
        <View style={styles.card}>
          <View style={styles.domainRow}>
            <View style={styles.domainIcon}>
              <Ionicons name="ban-outline" size={22} color="#ba1a1a" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.domainTitle}>social-stream-app.io</Text>
              <Text style={styles.domainSub}>External Media Streaming Provider</Text>
            </View>
            <View style={styles.restrictedBadge}>
              <Text style={styles.restrictedText}>RESTRICTED</Text>
            </View>
          </View>

          <View style={styles.metaGrid}>
            <TouchableOpacity
              style={styles.metaBox}
              onPress={() =>
                setInfoModal({
                  title: "Content Classification",
                  body: "Identified as unmoderated live social streaming with open chat rooms and user-generated media.",
                })
              }
            >
              <Text style={styles.metaLbl}>CLASSIFICATION</Text>
              <Text style={styles.metaVal}>Social / Unmoderated</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.metaBox}
              onPress={() =>
                setInfoModal({
                  title: "Age Requirement Policy",
                  body: "Leo's Teen Guard (12–14 yrs) baseline blocks unverified 16+ domains automatically at DNS level.",
                })
              }
            >
              <Text style={styles.metaLbl}>AGE REQUIREMENT</Text>
              <Text style={styles.metaVal}>Rated 16+ Only</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.horizonRow}
            onPress={() =>
              setInfoModal({
                title: "Safe Horizon Mode",
                body: `${guardianFirst} enabled Safe Horizon Mode for school and evening study hours (15:00 – 20:00).`,
              })
            }
          >
            <Ionicons name="time-outline" size={18} color="#00838f" />
            <Text style={styles.horizonText}>
              {guardianFirst} configured Safe Horizon Mode for study hours.
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#64748b" />
          </TouchableOpacity>
        </View>

        {/* Primary CTA Buttons */}
        <TouchableOpacity
          style={[styles.primaryBtn, requestSent && { backgroundColor: "#00838f" }]}
          onPress={handleRequestApproval}
          disabled={requestSent}
        >
          <Ionicons name="paper-plane-outline" size={18} color="#ffffff" />
          <Text style={styles.primaryBtnText}>
            {requestSent
              ? `Approval Sent to ${guardianFirst}`
              : `Request Approval from ${guardianFirst}`}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => navigate("dashboard")}
        >
          <Ionicons name="arrow-back" size={18} color="#0b1329" />
          <Text style={styles.secondaryBtnText}>Go Back to Safety</Text>
        </TouchableOpacity>

        <Text style={styles.footerText}>
          AgeGuard Active Verification Engine · Zero PII Shared · Encrypted Local Vault
        </Text>
      </ScrollView>

      <Modal visible={Boolean(infoModal)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{infoModal?.title}</Text>
            <Text style={styles.modalSub}>{infoModal?.body}</Text>
            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setInfoModal(null)}
            >
              <Text style={styles.modalCloseText}>Got it</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <BottomNav currentTab="activity" />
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
  scrollContent: { padding: 18, paddingBottom: 32 },
  heroWrap: { alignItems: "center", marginBottom: 18 },
  shieldCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 12,
  },
  shieldDot: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#00838f",
  },
  pill: {
    backgroundColor: "#dbeafe",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginBottom: 10,
  },
  pillText: { fontSize: 10, fontWeight: "800", color: "#1d4ed8", letterSpacing: 0.5 },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: "#0b1329",
    textAlign: "center",
    lineHeight: 28,
  },
  subtitle: {
    fontSize: 13,
    color: "#475569",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 19,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 16,
  },
  domainRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  domainIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#fee2e2",
    alignItems: "center",
    justifyContent: "center",
  },
  domainTitle: { fontSize: 15, fontWeight: "800", color: "#0f172a" },
  domainSub: { fontSize: 11, color: "#64748b", marginTop: 2 },
  restrictedBadge: {
    backgroundColor: "#fee2e2",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  restrictedText: { fontSize: 10, fontWeight: "800", color: "#ba1a1a" },
  metaGrid: { flexDirection: "row", gap: 10, marginTop: 14 },
  metaBox: {
    flex: 1,
    backgroundColor: "#f8fafc",
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  metaLbl: { fontSize: 9, fontWeight: "800", color: "#64748b" },
  metaVal: { fontSize: 12, fontWeight: "700", color: "#0f172a", marginTop: 3 },
  horizonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
    padding: 11,
    marginTop: 12,
  },
  horizonText: { flex: 1, fontSize: 12, color: "#334155", fontWeight: "600" },
  primaryBtn: {
    backgroundColor: "#0b1329",
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 10,
  },
  primaryBtnText: { color: "#ffffff", fontSize: 14, fontWeight: "800" },
  secondaryBtn: {
    backgroundColor: "#e2e8f0",
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  secondaryBtnText: { color: "#0b1329", fontSize: 14, fontWeight: "800" },
  footerText: {
    fontSize: 11,
    color: "#64748b",
    textAlign: "center",
    marginTop: 18,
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
  modalTitle: { fontSize: 17, fontWeight: "800", color: "#0b1329" },
  modalSub: { fontSize: 13, color: "#475569", marginTop: 8, lineHeight: 19 },
  modalCloseBtn: {
    backgroundColor: "#0b1329",
    paddingVertical: 11,
    borderRadius: 11,
    alignItems: "center",
    marginTop: 16,
  },
  modalCloseText: { color: "#ffffff", fontSize: 13, fontWeight: "700" },
});
