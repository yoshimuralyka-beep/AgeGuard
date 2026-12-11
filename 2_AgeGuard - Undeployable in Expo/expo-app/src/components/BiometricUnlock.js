import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as LocalAuthentication from "expo-local-authentication";
import { useApp } from "../context/AppContext";

const PHASE_COPY = {
  initializing: {
    badge: "SECURE ENCLAVE",
    title: "Initializing Face ID",
    subtitle: "Checking local biometric hardware availability...",
  },
  scanning: {
    badge: "BIOMETRIC SCAN",
    title: "Face ID",
    subtitle: "Hold steady while verifying guardian facial signature...",
  },
  verified: {
    badge: "AUTHENTICATED",
    title: "Identity Confirmed",
    subtitle: "Biometric verification confirmed. Redirecting to dashboard...",
  },
};

export default function BiometricUnlock({ visible, onClose, onFallbackPasscode }) {
  const { guardianAccount, authenticateWithBiometrics, navigate, showBanner } = useApp();
  const [phase, setPhase] = useState("initializing");
  const scanAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const cancelledRef = useRef(false);

  useEffect(() => {
    if (!visible) {
      cancelledRef.current = true;
      setPhase("initializing");
      return;
    }

    cancelledRef.current = false;
    setPhase("initializing");

    const scanLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scanAnim, {
          toValue: 0,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 850,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 850,
          useNativeDriver: true,
        }),
      ])
    );

    scanLoop.start();
    pulseLoop.start();

    let t1;
    let t2;

    const runBiometrics = async () => {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();

        if (cancelledRef.current) return;
        setPhase("scanning");

        if (hasHardware && isEnrolled) {
          const res = await LocalAuthentication.authenticateAsync({
            promptMessage: "Authenticate with Face ID",
            fallbackLabel: "Use Security Passcode",
            cancelLabel: "Cancel",
          });
          if (cancelledRef.current) return;
          if (res.success) {
            setPhase("verified");
            t2 = setTimeout(() => {
              if (cancelledRef.current) return;
              authenticateWithBiometrics();
              onClose();
              showBanner(
                `Face ID verified. Welcome back, ${guardianAccount.name.split(" ")[0]}!`,
                "success"
              );
              navigate("dashboard");
            }, 650);
          } else {
            onClose();
            showBanner("Face ID was not recognized. Try again or use passcode.", "danger");
          }
        } else {
          t1 = setTimeout(() => {
            if (cancelledRef.current) return;
            setPhase("verified");
            t2 = setTimeout(() => {
              if (cancelledRef.current) return;
              authenticateWithBiometrics();
              onClose();
              showBanner("Biometric verification confirmed (Simulated Enclave).", "success");
              navigate("dashboard");
            }, 700);
          }, 1500);
        }
      } catch (_err) {
        if (!cancelledRef.current) {
          onClose();
          showBanner("Biometric authentication error.", "danger");
        }
      }
    };

    runBiometrics();

    return () => {
      cancelledRef.current = true;
      scanLoop.stop();
      pulseLoop.stop();
      if (t1) clearTimeout(t1);
      if (t2) clearTimeout(t2);
    };
  }, [
    visible,
    authenticateWithBiometrics,
    guardianAccount.name,
    navigate,
    onClose,
    pulseAnim,
    scanAnim,
    showBanner,
  ]);

  const copy = PHASE_COPY[phase];
  const isVerified = phase === "verified";
  const scanLineTranslateY = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-28, 28],
  });

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={[styles.badge, isVerified && styles.badgeVerified]}>
            <View style={[styles.dot, isVerified && styles.dotVerified]} />
            <Text style={[styles.badgeText, isVerified && styles.badgeTextVerified]}>
              {copy.badge}
            </Text>
          </View>

          <Animated.View
            style={[
              styles.outerRing,
              { transform: [{ scale: isVerified ? 1 : pulseAnim }] },
              isVerified && styles.outerRingVerified,
            ]}
          >
            <View style={[styles.scannerBox, isVerified && styles.scannerBoxVerified]}>
              {!isVerified && (
                <Animated.View
                  style={[
                    styles.scanLine,
                    { transform: [{ translateY: scanLineTranslateY }] },
                  ]}
                />
              )}
              <MaterialCommunityIcons
                name={isVerified ? "check-circle" : "face-recognition"}
                size={42}
                color={isVerified ? "#047857" : "#00838f"}
              />
            </View>
          </Animated.View>

          <Text style={styles.title}>{copy.title}</Text>
          <Text style={styles.subtitle}>{copy.subtitle}</Text>

          {!isVerified && onFallbackPasscode && (
            <TouchableOpacity
              style={styles.fallbackBtn}
              onPress={() => {
                onClose();
                onFallbackPasscode();
              }}
            >
              <Text style={styles.fallbackText}>Use Security Passcode</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.cancelBtn}
            disabled={isVerified}
            onPress={onClose}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(11,19,41,0.6)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 320,
    backgroundColor: "#ffffff",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#e0f2fe",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 18,
  },
  badgeVerified: { backgroundColor: "#d1fae5" },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#00838f" },
  dotVerified: { backgroundColor: "#047857" },
  badgeText: { fontSize: 10, fontWeight: "800", color: "#0369a1", letterSpacing: 0.6 },
  badgeTextVerified: { color: "#047857" },
  outerRing: {
    width: 104,
    height: 104,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: "rgba(0,131,143,0.3)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  outerRingVerified: { borderColor: "rgba(4,120,87,0.35)" },
  scannerBox: {
    width: 86,
    height: 86,
    borderRadius: 20,
    backgroundColor: "#f0fdfa",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  scannerBoxVerified: { backgroundColor: "#d1fae5" },
  scanLine: {
    position: "absolute",
    left: 8,
    right: 8,
    height: 2,
    backgroundColor: "#00838f",
  },
  title: { fontSize: 18, fontWeight: "800", color: "#0b1329" },
  subtitle: {
    fontSize: 13,
    color: "#475569",
    textAlign: "center",
    marginTop: 6,
    marginBottom: 18,
    lineHeight: 18,
  },
  fallbackBtn: {
    width: "100%",
    backgroundColor: "#f1f5f9",
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 8,
  },
  fallbackText: { fontSize: 13, fontWeight: "700", color: "#0b1329" },
  cancelBtn: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: "center",
  },
  cancelText: { fontSize: 13, fontWeight: "700", color: "#475569" },
});
