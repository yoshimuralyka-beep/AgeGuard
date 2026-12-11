import React, { useState } from "react";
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

export default function GuardianSettingsScreen() {
  const { guardianAccount, updateGuardianProfile, signOut, showBanner } = useApp();

  const [biometricLaunch, setBiometricLaunch] = useState(true);
  const [rootOfTrust, setRootOfTrust] = useState(true);
  const [realtimeAlerts, setRealtimeAlerts] = useState(true);
  const [dailyDigest, setDailyDigest] = useState(true);
  const [smsFallback, setSmsFallback] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [draftName, setDraftName] = useState(guardianAccount.name);
  const [draftEmail, setDraftEmail] = useState(guardianAccount.email);

  const [pinOpen, setPinOpen] = useState(false);
  const [newPin, setNewPin] = useState("");

  const [wipeOpen, setWipeOpen] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          <View style={styles.logoBox}>
            <MaterialCommunityIcons name="shield-check" size={18} color="#2dd4bf" />
          </View>
          <View>
            <Text style={styles.topTitle}>Guardian Settings</Text>
            <Text style={styles.topSub}>ENCLAVE & TELEMETRY POLICY</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.lockBtn} onPress={signOut}>
          <Ionicons name="lock-closed-outline" size={15} color="#ffffff" />
          <Text style={styles.lockBtnText}>Lock</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Guardian Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {guardianAccount.name
                .split(" ")
                .map((s) => s[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.guardianName}>{guardianAccount.name}</Text>
            <Text style={styles.guardianEmail}>{guardianAccount.email}</Text>
            <Text style={styles.guardianRole}>Primary Family Administrator</Text>
          </View>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => {
              setDraftName(guardianAccount.name);
              setDraftEmail(guardianAccount.email);
              setEditOpen(true);
            }}
          >
            <Text style={styles.editBtnText}>Edit</Text>
          </TouchableOpacity>
        </View>

        {/* Security & Cryptography */}
        <Text style={styles.sectionTitle}>Security & Hardware Trust</Text>
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.rowTitle}>Biometric Launch Gate</Text>
              <Text style={styles.rowSub}>Require Face ID / Touch ID on portal entry</Text>
            </View>
            <Switch
              value={biometricLaunch}
              onValueChange={(v) => {
                setBiometricLaunch(v);
                showBanner(`Biometric gate ${v ? "enabled" : "disabled"}`);
              }}
              trackColor={{ false: "#cbd5e1", true: "#0b1329" }}
              thumbColor="#ffffff"
            />
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.rowTitle}>Hardware Root of Trust</Text>
              <Text style={styles.rowSub}>Verify device tamper certificates automatically</Text>
            </View>
            <Switch
              value={rootOfTrust}
              onValueChange={(v) => {
                setRootOfTrust(v);
                showBanner(`Root attestation ${v ? "active" : "paused"}`);
              }}
              trackColor={{ false: "#cbd5e1", true: "#0b1329" }}
              thumbColor="#ffffff"
            />
          </View>

          <TouchableOpacity style={styles.pinRow} onPress={() => setPinOpen(true)}>
            <View>
              <Text style={styles.rowTitle}>Guardian Recovery PIN</Text>
              <Text style={styles.rowSub}>Update local fallback security PIN</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#64748b" />
          </TouchableOpacity>
        </View>

        {/* Notifications */}
        <Text style={styles.sectionTitle}>Alerts & Compliance Reports</Text>
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.rowTitle}>Real-Time Interception Alerts</Text>
              <Text style={styles.rowSub}>Instant push when age gates block domains</Text>
            </View>
            <Switch
              value={realtimeAlerts}
              onValueChange={setRealtimeAlerts}
              trackColor={{ false: "#cbd5e1", true: "#0b1329" }}
              thumbColor="#ffffff"
            />
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.rowTitle}>Daily Telemetry Digest</Text>
              <Text style={styles.rowSub}>Summary emailed every evening at 20:30</Text>
            </View>
            <Switch
              value={dailyDigest}
              onValueChange={setDailyDigest}
              trackColor={{ false: "#cbd5e1", true: "#0b1329" }}
              thumbColor="#ffffff"
            />
          </View>

          <View style={[styles.switchRow, { borderBottomWidth: 0 }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.rowTitle}>SMS Tamper Fallback</Text>
              <Text style={styles.rowSub}>Send SMS if child device goes offline</Text>
            </View>
            <Switch
              value={smsFallback}
              onValueChange={setSmsFallback}
              trackColor={{ false: "#cbd5e1", true: "#0b1329" }}
              thumbColor="#ffffff"
            />
          </View>
        </View>

        {/* Emergency Controls */}
        <TouchableOpacity
          style={styles.wipeBtn}
          onPress={() => setWipeOpen(true)}
        >
          <Ionicons name="warning-outline" size={18} color="#ba1a1a" />
          <Text style={styles.wipeText}>Reset Local Vault & Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>

      <BottomNav currentTab="settings" />

      {/* Edit Guardian Modal */}
      <Modal visible={editOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Guardian Profile</Text>
            <Text style={styles.modalLabel}>Full Name</Text>
            <TextInput
              style={styles.modalInput}
              value={draftName}
              onChangeText={setDraftName}
            />
            <Text style={styles.modalLabel}>Guardian Email</Text>
            <TextInput
              style={styles.modalInput}
              value={draftEmail}
              onChangeText={setDraftEmail}
              autoCapitalize="none"
            />
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setEditOpen(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={() => {
                  updateGuardianProfile({
                    name: draftName.trim() || guardianAccount.name,
                    email: draftEmail.trim() || guardianAccount.email,
                  });
                  setEditOpen(false);
                  showBanner("Guardian profile updated", "success");
                }}
              >
                <Text style={styles.modalSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Update PIN Modal */}
      <Modal visible={pinOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Update Recovery PIN</Text>
            <TextInput
              style={[styles.modalInput, { marginTop: 12 }]}
              value={newPin}
              onChangeText={setNewPin}
              placeholder="Enter 6-digit PIN"
              keyboardType="number-pad"
              secureTextEntry
            />
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setPinOpen(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={() => {
                  setPinOpen(false);
                  setNewPin("");
                  showBanner("Recovery PIN encrypted & saved", "success");
                }}
              >
                <Text style={styles.modalSaveText}>Update PIN</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Emergency Wipe Modal */}
      <Modal visible={wipeOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Sign Out & Lock Vault?</Text>
            <Text style={styles.rowSub}>
              Requires Guardian credentials or Face ID to re-enter supervisory portal.
            </Text>
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setWipeOpen(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { backgroundColor: "#ba1a1a" }]}
                onPress={() => {
                  setWipeOpen(false);
                  signOut();
                }}
              >
                <Text style={styles.modalSaveText}>Lock & Sign Out</Text>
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
  lockBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.12)",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  lockBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "700" },
  scrollContent: { padding: 16, paddingBottom: 28 },
  profileCard: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 18,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#0b1329",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#2dd4bf", fontSize: 16, fontWeight: "800" },
  guardianName: { fontSize: 15, fontWeight: "800", color: "#0f172a" },
  guardianEmail: { fontSize: 12, color: "#475569", marginTop: 1 },
  guardianRole: { fontSize: 11, color: "#00838f", fontWeight: "700", marginTop: 2 },
  editBtn: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
  },
  editBtnText: { fontSize: 12, fontWeight: "700", color: "#0b1329" },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#475569",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 18,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  pinRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 13,
  },
  rowTitle: { fontSize: 14, fontWeight: "700", color: "#0f172a" },
  rowSub: { fontSize: 12, color: "#64748b", marginTop: 2 },
  wipeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 14,
    paddingVertical: 13,
  },
  wipeText: { fontSize: 13, fontWeight: "800", color: "#ba1a1a" },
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
  modalLabel: { fontSize: 12, fontWeight: "700", color: "#334155", marginTop: 12, marginBottom: 4 },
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
  modalBtnRow: { flexDirection: "row", gap: 10, marginTop: 16 },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: "#f1f5f9",
    paddingVertical: 11,
    borderRadius: 11,
    alignItems: "center",
  },
  modalCancelText: { color: "#475569", fontSize: 13, fontWeight: "700" },
  modalSaveBtn: {
    flex: 1,
    backgroundColor: "#0b1329",
    paddingVertical: 11,
    borderRadius: 11,
    alignItems: "center",
  },
  modalSaveText: { color: "#ffffff", fontSize: 13, fontWeight: "700" },
});
