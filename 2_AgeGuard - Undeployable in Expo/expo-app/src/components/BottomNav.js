import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../context/AppContext";

const TABS = [
  { id: "dashboard", label: "Home", icon: "home-outline", activeIcon: "home" },
  { id: "profiles", label: "Children", icon: "people-outline", activeIcon: "people" },
  { id: "activity", label: "Activity", icon: "time-outline", activeIcon: "time" },
  { id: "settings", label: "Settings", icon: "settings-outline", activeIcon: "settings" },
];

export default function BottomNav({ currentTab }) {
  const { navigate, activities, mayaRequestStatus } = useApp();
  const pendingCount =
    activities.filter((a) => a.status === "pending").length +
    (mayaRequestStatus === "pending" ? 1 : 0);

  return (
    <View style={styles.wrapper}>
      <View style={styles.container}>
        {TABS.map((tab) => {
          const isActive = currentTab === tab.id;
          const showBadge = tab.id === "activity" && pendingCount > 0;
          return (
            <TouchableOpacity
              key={tab.id}
              style={styles.tab}
              activeOpacity={0.75}
              onPress={() => navigate(tab.id)}
            >
              <View style={[styles.pill, isActive && styles.pillActive]}>
                <Ionicons
                  name={isActive ? tab.activeIcon : tab.icon}
                  size={20}
                  color={isActive ? "#0f766e" : "#64748b"}
                />
                {showBadge && <View style={styles.badgeDot} />}
              </View>
              <Text style={[styles.label, isActive && styles.labelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    alignItems: "center",
  },
  container: {
    width: "100%",
    maxWidth: 720,
    flexDirection: "row",
    paddingTop: 6,
    paddingBottom: 12,
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  pillActive: {
    backgroundColor: "#f0fdfa",
  },
  badgeDot: {
    position: "absolute",
    top: 3,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#ba1a1a",
  },
  label: {
    fontSize: 10,
    fontWeight: "600",
    color: "#64748b",
  },
  labelActive: {
    color: "#0b1329",
    fontWeight: "800",
  },
});
