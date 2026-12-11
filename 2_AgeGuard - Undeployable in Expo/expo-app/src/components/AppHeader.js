import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useApp } from "../context/AppContext";

export default function AppHeader({
  title = "AgeGuard",
  subtitle = "FAMILY SHIELD",
  onBack,
  rightAction,
}) {
  const { navigate, guardianAccount, isAuthenticated } = useApp();

  const initials = guardianAccount.name
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <View style={styles.header}>
      <View style={styles.left}>
        {onBack && (
          <TouchableOpacity style={styles.iconBtn} onPress={onBack}>
            <Ionicons name="arrow-back" size={20} color="#ffffff" />
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.brandRow}
          activeOpacity={0.8}
          onPress={() => navigate("dashboard")}
        >
          <View style={styles.logoBox}>
            <MaterialCommunityIcons name="shield-check" size={18} color="#2dd4bf" />
          </View>
          <View>
            <Text style={styles.brandText} numberOfLines={1}>
              {title}
            </Text>
            <Text style={styles.statusTag} numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.right}>
        {rightAction}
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
          <Text style={styles.avatarText}>{initials || "SJ"}</Text>
          <View
            style={[
              styles.authDot,
              { backgroundColor: isAuthenticated ? "#34d399" : "#fbbf24" },
            ]}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: "#0b1329",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.08)",
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    flexShrink: 1,
  },
  logoBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#162447",
    alignItems: "center",
    justifyContent: "center",
  },
  brandText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "800",
  },
  statusTag: {
    color: "#2dd4bf",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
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
    borderColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800",
  },
  authDot: {
    position: "absolute",
    bottom: -1,
    right: -1,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: "#0b1329",
  },
});
