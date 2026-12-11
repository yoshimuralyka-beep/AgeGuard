import React, { useEffect, useRef } from "react";
import { StatusBar } from "expo-status-bar";
import { Animated, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppProvider, useApp } from "./src/context/AppContext";
import ParentDashboardScreen from "./src/screens/ParentDashboardScreen";
import ActivityHistoryLogScreen from "./src/screens/ActivityHistoryLogScreen";
import ContentWarningScreen from "./src/screens/ContentWarningScreen";
import ParentLoginScreen from "./src/screens/ParentLoginScreen";
import ChildProfileManagementScreen from "./src/screens/ChildProfileManagementScreen";
import GuardianSettingsScreen from "./src/screens/GuardianSettingsScreen";

function ScreenRouter() {
  const { screen, bannerMessage } = useApp();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!bannerMessage) {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }).start();
      return;
    }

    fadeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.delay(2050),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, [bannerMessage, fadeAnim]);

  const renderScreen = () => {
    switch (screen) {
      case "dashboard":
        return <ParentDashboardScreen />;
      case "activity":
        return <ActivityHistoryLogScreen />;
      case "content-warning":
        return <ContentWarningScreen />;
      case "login":
        return <ParentLoginScreen />;
      case "profiles":
        return <ChildProfileManagementScreen />;
      case "settings":
        return <GuardianSettingsScreen />;
      default:
        return <ParentDashboardScreen />;
    }
  };

  const isDanger = bannerMessage?.tone === "danger";
  const isSuccess = bannerMessage?.tone === "success";

  return (
    <View style={styles.root}>
      <StatusBar style="light" backgroundColor="#0b1329" />
      {renderScreen()}
      {bannerMessage && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.banner,
            { opacity: fadeAnim },
            isDanger
              ? { backgroundColor: "#7f1d1d", borderColor: "#f87171" }
              : isSuccess
              ? { backgroundColor: "#064e3b", borderColor: "#34d399" }
              : { backgroundColor: "#0b1329", borderColor: "rgba(255,255,255,0.16)" },
          ]}
        >
          <Ionicons
            name={
              isDanger
                ? "alert-circle"
                : isSuccess
                ? "checkmark-circle"
                : "information-circle"
            }
            size={18}
            color={isDanger ? "#fecaca" : isSuccess ? "#6ee7b7" : "#2dd4bf"}
          />
          <Text style={styles.bannerText}>{bannerMessage.text}</Text>
        </Animated.View>
      )}
    </View>
  );
}

export default function App() {
  return (
    <AppProvider>
      <ScreenRouter />
    </AppProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#0b1329",
  },
  banner: {
    position: "absolute",
    top: 56,
    left: 18,
    right: 18,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 7,
  },
  bannerText: {
    flex: 1,
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
});
