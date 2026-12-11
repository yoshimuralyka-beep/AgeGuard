import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AppHeader from "../components/AppHeader";
import BiometricUnlock from "../components/BiometricUnlock";
import BottomNav from "../components/BottomNav";
import { useApp } from "../context/AppContext";

export default function ParentLoginScreen() {
  const {
    guardianAccount,
    authenticateUser,
    resetGuardianPassword,
    navigate,
    showBanner,
  } = useApp();

  const passwordRef = useRef(null);

  const [identifier, setIdentifier] = useState(guardianAccount.email);
  const [password, setPassword] = useState(guardianAccount.password);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(guardianAccount.rememberDevice);
  const [authError, setAuthError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Face ID Scanning Modal
  const [isScanning, setIsScanning] = useState(false);

  // Forgot Password 2-Step Modal
  const [forgotOpen, setForgotOpen] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState(guardianAccount.email);
  const [recoveryStep, setRecoveryStep] = useState("request"); // "request" | "reset"
  const [recoveryCode, setRecoveryCode] = useState("482910");
  const [newPasscode, setNewPasscode] = useState("");

  const handleFaceIDAuth = () => {
    setAuthError("");
    setIsScanning(true);
  };

  const handleSignIn = () => {
    setAuthError("");
    setIsSubmitting(true);

    setTimeout(() => {
      const res = authenticateUser(identifier, password, rememberDevice);
      setIsSubmitting(false);

      if (!res.ok) {
        setAuthError(res.error || "Authentication failed.");
        return;
      }

      showBanner(`Signed in as ${guardianAccount.name}`, "success");
      navigate("dashboard");
    }, 350);
  };

  const handleForgotRequest = () => {
    if (!recoveryEmail.trim()) {
      Alert.alert("Required", "Please enter your recovery email address.");
      return;
    }
    setRecoveryStep("reset");
  };

  const handleConfirmReset = () => {
    if (newPasscode.trim().length < 6) {
      Alert.alert("Passcode Too Short", "New passcode must be at least 6 characters.");
      return;
    }
    resetGuardianPassword(newPasscode.trim());
    setPassword(newPasscode.trim());
    setForgotOpen(false);
    setRecoveryStep("request");
    setNewPasscode("");
    setAuthError("");
    showBanner("Guardian passcode updated. Sign in with your new passcode.", "success");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader
        title="Parent Portal"
        subtitle="BIOMETRIC VERIFICATION"
        onBack={() => navigate("dashboard")}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Brand Shield Hero */}
        <View style={styles.heroContainer}>
          <View style={styles.heroShieldBox}>
            <MaterialCommunityIcons name="shield-check" size={32} color="#2dd4bf" />
          </View>
          <Text style={styles.title}>Parent Portal</Text>
          <Text style={styles.subtitle}>
            Active age-verification & digital safety supervisory control
          </Text>
          <View style={styles.enclavePill}>
            <View style={styles.enclaveDot} />
            <Text style={styles.enclaveText}>HARDWARE ENCLAVE ACTIVE</Text>
          </View>
        </View>

        {/* Auth Card */}
        <View style={styles.card}>
          {authError ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color="#ba1a1a" />
              <Text style={styles.errorText}>{authError}</Text>
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Guardian Username or Email</Text>
            <View style={styles.inputRow}>
              <Ionicons name="mail-outline" size={18} color="#64748b" />
              <TextInput
                style={styles.input}
                value={identifier}
                onChangeText={(val) => {
                  setIdentifier(val);
                  if (authError) setAuthError("");
                }}
                placeholder="sarah.jenkins@example.com"
                placeholderTextColor="#94a3b8"
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Security Passcode</Text>
              <TouchableOpacity
                onPress={() => {
                  setRecoveryStep("request");
                  setRecoveryEmail(guardianAccount.email);
                  setForgotOpen(true);
                }}
              >
                <Text style={styles.forgotLink}>Forgot passcode?</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.inputRow}>
              <Ionicons name="lock-closed-outline" size={18} color="#64748b" />
              <TextInput
                ref={passwordRef}
                style={styles.input}
                value={password}
                onChangeText={(val) => {
                  setPassword(val);
                  if (authError) setAuthError("");
                }}
                placeholder="Enter passcode"
                placeholderTextColor="#94a3b8"
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color="#64748b"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Remember Device */}
          <TouchableOpacity
            style={styles.rememberRow}
            activeOpacity={0.8}
            onPress={() => setRememberDevice((prev) => !prev)}
          >
            <View style={styles.rememberLeft}>
              <View style={[styles.checkbox, rememberDevice && styles.checkboxChecked]}>
                {rememberDevice && (
                  <Ionicons name="checkmark" size={13} color="#ffffff" />
                )}
              </View>
              <Text style={styles.rememberLabel}>Remember this trusted device</Text>
            </View>
            <View style={styles.daysBadge}>
              <Text style={styles.daysText}>30 Days</Text>
            </View>
          </TouchableOpacity>

          {/* Primary Sign In Button */}
          <TouchableOpacity
            style={[styles.signInBtn, isSubmitting && styles.signInBtnDisabled]}
            activeOpacity={0.85}
            onPress={handleSignIn}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <MaterialCommunityIcons name="shield-check" size={19} color="#ffffff" />
                <Text style={styles.signInText}>Sign In Securely</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR AUTHENTICATE VIA BIOMETRICS</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Biometric Face ID Trigger */}
          <TouchableOpacity
            style={styles.biometricBtn}
            activeOpacity={0.85}
            onPress={handleFaceIDAuth}
          >
            <View style={styles.biometricIconCircle}>
              <MaterialCommunityIcons name="face-recognition" size={24} color="#00838f" />
            </View>
            <View style={styles.biometricCopy}>
              <Text style={styles.biometricTitle}>Authenticate with Face ID</Text>
              <Text style={styles.biometricSub}>Fast cryptographic hardware sign-in</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#64748b" />
          </TouchableOpacity>
        </View>

        {/* Compliance Footer */}
        <View style={styles.footer}>
          <View style={styles.footerTitleRow}>
            <Ionicons name="lock-closed" size={13} color="#00838f" />
            <Text style={styles.footerTitle}>
              Encrypted & Tamper-Protected · 256-bit AES Compliance
            </Text>
          </View>
          <Text style={styles.footerSub}>
            Protected by multi-tier cryptographic verification under Family Link & COPPA safe-harbor standards.
          </Text>
        </View>
      </ScrollView>

      {/* Face ID Biometric Unlock Overlay */}
      <BiometricUnlock
        visible={isScanning}
        onClose={() => setIsScanning(false)}
        onFallbackPasscode={() => passwordRef.current?.focus()}
      />

      {/* Forgot Password Modal */}
      <Modal visible={forgotOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {recoveryStep === "request" ? "Guardian Account Recovery" : "Set New Passcode"}
              </Text>
              <TouchableOpacity onPress={() => setForgotOpen(false)}>
                <Ionicons name="close" size={22} color="#475569" />
              </TouchableOpacity>
            </View>

            {recoveryStep === "request" ? (
              <View style={{ gap: 12 }}>
                <Text style={styles.modalSub}>
                  Enter your guardian email to receive a 6-digit enclave verification token.
                </Text>
                <View style={styles.inputRow}>
                  <Ionicons name="mail-outline" size={18} color="#64748b" />
                  <TextInput
                    style={styles.input}
                    value={recoveryEmail}
                    onChangeText={setRecoveryEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="sarah.jenkins@example.com"
                  />
                </View>
                <TouchableOpacity style={styles.signInBtn} onPress={handleForgotRequest}>
                  <Text style={styles.signInText}>Send Recovery Code</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                <Text style={styles.modalSub}>
                  Token sent to {recoveryEmail}. Enter the 6-digit code and choose a new passcode.
                </Text>
                <Text style={styles.label}>Verification Code</Text>
                <View style={styles.inputRow}>
                  <Ionicons name="key-outline" size={18} color="#64748b" />
                  <TextInput
                    style={styles.input}
                    value={recoveryCode}
                    onChangeText={setRecoveryCode}
                    keyboardType="number-pad"
                  />
                </View>
                <Text style={styles.label}>New Security Passcode (min 6 chars)</Text>
                <View style={styles.inputRow}>
                  <Ionicons name="lock-closed-outline" size={18} color="#64748b" />
                  <TextInput
                    style={styles.input}
                    value={newPasscode}
                    onChangeText={setNewPasscode}
                    placeholder="Enter new passcode"
                    secureTextEntry
                  />
                </View>
                <TouchableOpacity style={styles.signInBtn} onPress={handleConfirmReset}>
                  <Text style={styles.signInText}>Confirm Passcode Reset</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      <BottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f4f7fb",
  },
  topBar: {
    backgroundColor: "#0b1329",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  topTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
    marginHorizontal: 10,
  },
  topShield: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: "#142241",
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  avatarBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#1e293b",
    borderWidth: 1.5,
    borderColor: "#2dd4bf",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 32,
  },
  heroContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  heroShieldBox: {
    width: 62,
    height: 62,
    borderRadius: 18,
    backgroundColor: "#0b1329",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    shadowColor: "#0b1329",
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  title: {
    fontSize: 25,
    fontWeight: "800",
    color: "#0b1329",
  },
  subtitle: {
    fontSize: 13,
    color: "#475569",
    textAlign: "center",
    marginTop: 5,
    paddingHorizontal: 18,
    lineHeight: 18,
  },
  enclavePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#e0f2fe",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    marginTop: 12,
  },
  enclaveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#00838f",
  },
  enclaveText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#0369a1",
    letterSpacing: 0.6,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#0f172a",
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 12,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: "#ba1a1a",
  },
  fieldGroup: {
    marginBottom: 14,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 6,
  },
  forgotLink: {
    fontSize: 12,
    fontWeight: "700",
    color: "#00838f",
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: "#0f172a",
    fontWeight: "500",
  },
  rememberRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  rememberLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  checkbox: {
    width: 19,
    height: 19,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: "#94a3b8",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff",
  },
  checkboxChecked: {
    backgroundColor: "#0b1329",
    borderColor: "#0b1329",
  },
  rememberLabel: {
    fontSize: 13,
    color: "#334155",
    fontWeight: "600",
  },
  daysBadge: {
    backgroundColor: "#e0f2fe",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  daysText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#00838f",
  },
  signInBtn: {
    backgroundColor: "#0b1329",
    height: 48,
    borderRadius: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  signInBtnDisabled: {
    opacity: 0.7,
  },
  signInText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#e2e8f0",
  },
  dividerText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#64748b",
    letterSpacing: 0.5,
  },
  biometricBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 14,
    padding: 12,
    gap: 12,
  },
  biometricIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#ccfbf1",
    alignItems: "center",
    justifyContent: "center",
  },
  biometricCopy: {
    flex: 1,
  },
  biometricTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0f172a",
  },
  biometricSub: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 2,
  },
  footer: {
    alignItems: "center",
    marginTop: 20,
    paddingHorizontal: 10,
  },
  footerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  footerTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#334155",
  },
  footerSub: {
    fontSize: 11,
    color: "#64748b",
    textAlign: "center",
    marginTop: 4,
    lineHeight: 16,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(11,19,41,0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  scanCard: {
    width: "100%",
    maxWidth: 320,
    backgroundColor: "#ffffff",
    borderRadius: 22,
    padding: 24,
    alignItems: "center",
  },
  scanIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#ccfbf1",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 20,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0b1329",
  },
  modalSub: {
    fontSize: 13,
    color: "#475569",
    lineHeight: 18,
  },
});
