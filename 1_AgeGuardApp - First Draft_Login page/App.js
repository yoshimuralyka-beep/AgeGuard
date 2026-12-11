import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Alert,
  Modal,
  ActivityIndicator,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as LocalAuthentication from "expo-local-authentication";

export default function App() {
  const [email, setEmail] = useState("sarah.jenkins@example.com");
  const [password, setPassword] = useState("password123");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);

  // Modal state for Face ID scanning pop-up
  const [isScanning, setIsScanning] = useState(false);

  // 1. Biometric Authentication Handler
  const handleFaceIDAuth = async () => {
    // Check if device supports biometrics
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();

    if (!hasHardware || !isEnrolled) {
      // Fallback for simulators/unsupported hardware
      simulateFaceIDScan();
      return;
    }

    setIsScanning(true);

    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Authenticate with Face ID",
        fallbackLabel: "Use Security Passcode",
        cancelLabel: "Cancel",
      });

      setIsScanning(false);

      if (result.success) {
        Alert.alert(
          "Authentication Successful",
          "Biometric verification confirmed. Welcome back, Sarah!",
          [{ text: "Continue" }],
        );
      } else {
        Alert.alert(
          "Authentication Failed",
          "Face ID was not recognized. Please try again.",
        );
      }
    } catch (error) {
      setIsScanning(false);
      Alert.alert(
        "Error",
        "An error occurred during biometric authentication.",
      );
    }
  };

  // Simulated Face ID scan for physical testing without registered Face ID
  const simulateFaceIDScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      setIsScanning(false);
      Alert.alert(
        "Authentication Successful",
        "Biometric verification confirmed (Simulated Enclave). Welcome back, Sarah!",
        [{ text: "Continue" }],
      );
    }, 2500);
  };

  // 2. Sign In Button Action
  const handleSignIn = () => {
    if (!email || !password) {
      Alert.alert(
        "Missing Fields",
        "Please fill in both email and security passcode.",
      );
      return;
    }

    Alert.alert("Signing In...", `Authenticating ${email}...`, [
      { text: "OK" },
    ]);
  };

  // 3. Forgot Passcode Link Action
  const handleForgotPasscode = () => {
    Alert.alert(
      "Passcode Reset Requested",
      `Instructions to reset your security passcode have been sent to ${email}.`,
      [{ text: "Understood" }],
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0b1329" />
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Header Bar */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.iconCircle}
            onPress={() =>
              Alert.alert("Navigation", "Returning to previous screen...")
            }
          >
            <Ionicons name="arrow-back" size={20} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Biometric Verificati...
          </Text>
          <TouchableOpacity
            style={styles.iconCircle}
            onPress={() =>
              Alert.alert("Profile", "Opening Guardian Profile details...")
            }
          >
            <Ionicons name="person" size={20} color="#ffffff" />
          </TouchableOpacity>
        </View>

        {/* Logo and Intro Section */}
        <View style={styles.heroSection}>
          <View style={styles.logoBadge}>
            <MaterialCommunityIcons
              name="shield-check"
              size={36}
              color="#2b5278"
            />
            <Text style={styles.logoText}>AgeGuard</Text>
            <Text style={styles.logoSubText}>Shield</Text>
          </View>

          <Text style={styles.mainTitle}>Parent Portal</Text>
          <Text style={styles.subTitle}>
            Active age-verification & digital safety supervisory control
          </Text>

          <View style={styles.hardwareBadge}>
            <View style={styles.dot} />
            <Text style={styles.hardwareBadgeText}>
              HARDWARE ENCLAVE ACTIVE
            </Text>
          </View>
        </View>

        {/* Login Card */}
        <View style={styles.card}>
          {/* Email Input */}
          <Text style={styles.inputLabel}>Guardian Email</Text>
          <View style={styles.inputWrapper}>
            <Ionicons
              name="mail-outline"
              size={20}
              color="#607d8b"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.textInput}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          {/* Password Input */}
          <View style={styles.labelRow}>
            <Text style={styles.inputLabel}>Security Passcode</Text>
            <TouchableOpacity onPress={handleForgotPasscode}>
              <Text style={styles.forgotLink}>Forgot passcode?</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.inputWrapper}>
            <Ionicons
              name="lock-closed-outline"
              size={20}
              color="#607d8b"
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.textInput}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Ionicons
                name={showPassword ? "eye-outline" : "eye-off-outline"}
                size={20}
                color="#607d8b"
              />
            </TouchableOpacity>
          </View>

          {/* Checkbox Options */}
          <View style={styles.checkboxRow}>
            <TouchableOpacity
              style={styles.checkboxContainer}
              onPress={() => setRememberDevice(!rememberDevice)}
            >
              <Ionicons
                name={rememberDevice ? "checkbox" : "square-outline"}
                size={22}
                color={rememberDevice ? "#0b1329" : "#90a4ae"}
              />
              <Text style={styles.checkboxText}>
                Remember this trusted device
              </Text>
            </TouchableOpacity>
            <View style={styles.daysTag}>
              <Text style={styles.daysTagText}>30 Days</Text>
            </View>
          </View>

          {/* Main Action Button */}
          <TouchableOpacity style={styles.primaryButton} onPress={handleSignIn}>
            <Ionicons
              name="shield-checkmark-outline"
              size={20}
              color="#ffffff"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.primaryButtonText}>Sign In Securely</Text>
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.dividerContainer}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>
              OR AUTHENTICATE VIA BIOMETRICS
            </Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Biometric Button */}
          <TouchableOpacity
            style={styles.biometricButton}
            onPress={handleFaceIDAuth}
          >
            <View style={styles.faceIdIconBg}>
              <MaterialCommunityIcons
                name="face-recognition"
                size={24}
                color="#00838f"
              />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.biometricTitle}>
                Authenticate with Face ID
              </Text>
              <Text style={styles.biometricSub}>
                Fast cryptographic hardware sign-in
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#90a4ae" />
          </TouchableOpacity>
        </View>

        {/* Footer Security Badges */}
        <View style={styles.footer}>
          <View style={styles.footerRow}>
            <Ionicons name="lock-closed-outline" size={14} color="#00838f" />
            <Text style={styles.footerBoldText}>
              {" "}
              Encrypted & Tamper-Protected{" "}
            </Text>
            <Text style={styles.footerDot}>•</Text>
            <Text style={styles.footerBoldText}> 256-bit AES Compliance</Text>
          </View>
          <Text style={styles.footerSubText}>
            Protected by multi-tier cryptographic verification under Family Link
            & COPPA safe-harbor standards.
          </Text>
        </View>
      </ScrollView>

      {/* --- Face ID Scanning Overlay Pop-up Modal --- */}
      <Modal transparent={true} visible={isScanning} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <MaterialCommunityIcons
              name="face-recognition"
              size={60}
              color="#00838f"
            />
            <ActivityIndicator
              size="large"
              color="#0b1329"
              style={{ marginVertical: 16 }}
            />
            <Text style={styles.modalTitle}>Verifying Biometrics...</Text>
            <Text style={styles.modalSubText}>
              Scanning Face ID through hardware enclave
            </Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0b1329",
  },
  scrollContainer: {
    paddingBottom: 24,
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
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "600",
    maxWidth: "60%",
  },
  heroSection: {
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },
  logoBadge: {
    width: 90,
    height: 90,
    borderRadius: 18,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    marginBottom: 16,
  },
  logoText: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#0b1329",
    marginTop: 2,
  },
  logoSubText: {
    fontSize: 9,
    color: "#607d8b",
  },
  mainTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#0b1329",
  },
  subTitle: {
    fontSize: 13,
    color: "#546e7a",
    textAlign: "center",
    marginTop: 6,
    paddingHorizontal: 20,
  },
  hardwareBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e0f2f1",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#26a69a",
    marginRight: 6,
  },
  hardwareBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#00695c",
  },
  card: {
    backgroundColor: "#ffffff",
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 20,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#263238",
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0f4f8",
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 16,
  },
  inputIcon: {
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: "#263238",
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  forgotLink: {
    fontSize: 12,
    color: "#1e88e5",
    fontWeight: "500",
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  checkboxContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  checkboxText: {
    fontSize: 13,
    color: "#37474f",
    marginLeft: 8,
  },
  daysTag: {
    backgroundColor: "#e1f5fe",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  daysTagText: {
    fontSize: 11,
    color: "#0288d1",
    fontWeight: "600",
  },
  primaryButton: {
    backgroundColor: "#0b1329",
    borderRadius: 10,
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#e0e0e0",
  },
  dividerText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#78909c",
    marginHorizontal: 8,
  },
  biometricButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#edf7ed",
    borderRadius: 12,
    padding: 12,
  },
  faceIdIconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#e0f2f1",
    alignItems: "center",
    justifyContent: "center",
  },
  biometricTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1b5e20",
  },
  biometricSub: {
    fontSize: 11,
    color: "#558b2f",
    marginTop: 2,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 20,
    alignItems: "center",
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  footerBoldText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#37474f",
  },
  footerDot: {
    fontSize: 11,
    color: "#90a4ae",
  },
  footerSubText: {
    fontSize: 11,
    color: "#78909c",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(11, 19, 41, 0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#ffffff",
    width: "80%",
    padding: 24,
    borderRadius: 20,
    alignItems: "center",
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#0b1329",
  },
  modalSubText: {
    fontSize: 12,
    color: "#607d8b",
    textAlign: "center",
    marginTop: 4,
  },
});
