import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, SHADOWS } from '../theme';
import { ScreenId } from '../types';
import { MaterialIcon } from './MaterialIcon';

type NavTabId = 'dashboard' | 'profiles' | 'activity' | 'settings';

interface NavigationBarProps {
  activeTab?: NavTabId;
}

const NAV_ITEMS: Array<{
  id: NavTabId;
  label: string;
  icon: string;
}> = [
  { id: 'dashboard', label: 'Home', icon: 'home' },
  { id: 'profiles', label: 'Children', icon: 'family_restroom' },
  { id: 'activity', label: 'Activity', icon: 'history' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

export const NavigationBar: React.FC<NavigationBarProps> = ({ activeTab }) => {
  const { screen, navigate, activities, mayaRequestStatus } = useApp();
  const insets = useSafeAreaInsets();

  const resolvedActive: NavTabId | null =
    activeTab ||
    (screen === 'dashboard' ||
    screen === 'profiles' ||
    screen === 'activity' ||
    screen === 'settings'
      ? screen
      : screen === 'content-warning'
      ? 'activity'
      : null);

  const pendingCount =
    activities.filter((a) => a.status === 'pending').length +
    (mayaRequestStatus === 'pending' ? 1 : 0);

  const handleSelect = (tabId: NavTabId) => {
    if (tabId === screen) return;
    navigate(tabId as ScreenId, 'none');
  };

  return (
    <View
      style={[
        styles.barWrap,
        { paddingBottom: Math.max(insets.bottom, 6) },
      ]}
    >
      <View style={styles.barInner}>
        {NAV_ITEMS.map((item) => {
          const isActive = resolvedActive === item.id;
          const showBadge = item.id === 'activity' && pendingCount > 0;

          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.75}
              onPress={() => handleSelect(item.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              style={styles.tabBtn}
            >
              <View
                style={[
                  styles.iconPill,
                  isActive ? styles.iconPillActive : undefined,
                ]}
              >
                <MaterialIcon
                  name={item.icon}
                  size={21}
                  color={isActive ? COLORS.onTertiaryContainer : COLORS.onSurfaceVariant}
                />
                {showBadge && <View style={styles.badgeDot} />}
              </View>
              <Text
                style={[
                  styles.tabLabel,
                  isActive ? styles.tabLabelActive : styles.tabLabelIdle,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  barWrap: {
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceContainer,
    paddingTop: 6,
    zIndex: 40,
    ...SHADOWS.md,
  },
  barInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  tabBtn: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconPill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconPillActive: {
    backgroundColor: COLORS.teal50,
  },
  badgeDot: {
    position: 'absolute',
    top: 2,
    right: 8,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: COLORS.error,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  tabLabel: {
    fontSize: 11,
    lineHeight: 13,
  },
  tabLabelActive: {
    fontFamily: FONTS.sansBold,
    color: COLORS.primaryContainer,
  },
  tabLabelIdle: {
    fontFamily: FONTS.sansMedium,
    color: COLORS.onSurfaceVariant,
  },
});
