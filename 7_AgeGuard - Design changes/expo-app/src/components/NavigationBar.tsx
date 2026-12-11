import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, ICON_TONES, SHADOWS } from '../theme';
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
  const { screen, navigate, activities, mayaRequestStatus, childProfiles } = useApp();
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
    (Boolean(childProfiles.Maya) && mayaRequestStatus === 'pending' ? 1 : 0);

  const handleSelect = (tabId: NavTabId) => {
    if (tabId === screen) return;
    navigate(tabId as ScreenId, 'none');
  };

  return (
    <View
      style={[
        styles.barWrap,
        { paddingBottom: Math.max(insets.bottom, 8) },
      ]}
    >
      <View style={styles.barInner}>
        {NAV_ITEMS.map((item) => {
          const isActive = resolvedActive === item.id;
          const showBadge = item.id === 'activity' && pendingCount > 0;

          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.78}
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
                  filled={isActive}
                  color={isActive ? ICON_TONES.navSelected.icon : ICON_TONES.navIdle.icon}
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
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 2,
    borderTopColor: '#FFFFFF',
    paddingTop: 8,
    zIndex: 40,
    ...SHADOWS.md,
  },
  barInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 12,
  },
  tabBtn: {
    flex: 1,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  iconPill: {
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconPillActive: {
    backgroundColor: COLORS.dustyRose,
    borderTopWidth: 1,
    borderBottomWidth: 2,
    borderTopColor: '#F7E2E6',
    borderBottomColor: '#C28F99',
    ...SHADOWS.xs,
  },
  badgeDot: {
    position: 'absolute',
    top: 3,
    right: 9,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: COLORS.terracottaDeep,
    borderWidth: 1.5,
    borderColor: COLORS.blushWhite,
  },
  tabLabel: {
    fontSize: 12,
    lineHeight: 15,
  },
  tabLabelActive: {
    fontFamily: FONTS.sansBold,
    color: COLORS.softCharcoal,
  },
  tabLabelIdle: {
    fontFamily: FONTS.sansMedium,
    color: ICON_TONES.navIdle.text,
  },
});
