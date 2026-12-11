import React, { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ASSETS } from '../assets';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, SHADOWS } from '../theme';
import { MaterialIcon } from './MaterialIcon';

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  backButton?: {
    ariaLabel: string;
    onClick: () => void;
  };
  rightSlot?: React.ReactNode;
  showNotifications?: boolean;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title = 'AgeGuard',
  subtitle,
  backButton,
  rightSlot,
  showNotifications = true,
}) => {
  const {
    navigate,
    guardianAccount,
    isAuthenticated,
    notificationsRead,
    setNotificationsRead,
    mayaRequestStatus,
    childProfiles,
    setSelectedChild,
    activities,
    showToast,
  } = useApp();

  const insets = useSafeAreaInsets();
  const [notifOpen, setNotifOpen] = useState(false);

  const guardianFirstName = guardianAccount.name.split(' ')[0];
  const unreadAlerts =
    !notificationsRead &&
    (mayaRequestStatus === 'pending' || activities.some((a) => a.status === 'blocked'));
  const recentBlocked = activities.find((a) => a.status === 'blocked');

  return (
    <>
      <View
        style={[
          styles.headerWrap,
          { paddingTop: insets.top },
        ]}
      >
        <View style={styles.headerBar}>
          <View style={styles.leftGroup}>
            {backButton && (
              <TouchableOpacity
                activeOpacity={0.7}
                accessibilityLabel={backButton.ariaLabel}
                onPress={backButton.onClick}
                style={styles.backBtn}
              >
                <MaterialIcon name="arrow_back" size={21} color="#ffffff" />
              </TouchableOpacity>
            )}

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => navigate('dashboard', 'none')}
              style={styles.brandBtn}
            >
              <Image source={ASSETS.logo} style={styles.logoImg} />
              <View style={styles.titleCol}>
                <Text numberOfLines={1} style={styles.titleText}>
                  {title}
                </Text>
                {Boolean(subtitle) && (
                  <Text numberOfLines={1} style={styles.subtitleText}>
                    {subtitle}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.rightGroup}>
            {rightSlot}

            {showNotifications && (
              <TouchableOpacity
                activeOpacity={0.75}
                accessibilityLabel="Notifications"
                onPress={() => setNotifOpen(true)}
                style={styles.iconBtn}
              >
                <MaterialIcon name="notifications" size={21} color="rgba(255,255,255,0.9)" />
                {unreadAlerts && <View style={styles.unreadDot} />}
              </TouchableOpacity>
            )}

            <TouchableOpacity
              activeOpacity={0.8}
              accessibilityLabel={`Parent account: ${guardianAccount.name}`}
              onPress={() => navigate('login', 'push')}
              style={styles.profileBtn}
            >
              <View style={styles.avatarWrap}>
                <Image source={ASSETS.sarahAvatar} style={styles.avatarImg} />
                <View
                  style={[
                    styles.authDot,
                    { backgroundColor: isAuthenticated ? COLORS.emerald400 : COLORS.amber400 },
                  ]}
                />
              </View>
              <Text numberOfLines={1} style={styles.profileName}>
                {guardianFirstName}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <Modal
        visible={notifOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setNotifOpen(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setNotifOpen(false)}>
          <Pressable
            style={[styles.notifCard, { marginTop: insets.top + 66 }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.notifHeader}>
              <View style={styles.notifTitleRow}>
                <MaterialIcon
                  name="notifications_active"
                  size={18}
                  color={COLORS.secondary}
                />
                <Text style={styles.notifTitle}>Parent Alerts</Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  setNotificationsRead(true);
                  setNotifOpen(false);
                  showToast('All alerts marked as read', 'done_all', 'success');
                }}
              >
                <Text style={styles.markReadText}>Mark all read</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.notifList}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  setNotifOpen(false);
                  setSelectedChild('Maya');
                  navigate('dashboard', 'none');
                }}
                style={[styles.notifItem, { backgroundColor: COLORS.surfaceContainerLow }]}
              >
                <MaterialIcon
                  name="notification_important"
                  size={18}
                  color={COLORS.error}
                  style={{ marginTop: 2 }}
                />
                <View style={styles.notifItemTextWrap}>
                  <Text style={styles.notifItemTitle}>Waiting for your approval</Text>
                  <Text numberOfLines={1} style={styles.notifItemSub}>
                    {childProfiles.Maya?.name.split(' ')[0] || 'Maya'} asked to watch &quot;Cosmic
                    Crafting&quot;
                  </Text>
                </View>
              </TouchableOpacity>

              {recentBlocked && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => {
                    setNotifOpen(false);
                    navigate('activity', 'none');
                  }}
                  style={styles.notifItem}
                >
                  <MaterialIcon
                    name="shield"
                    size={18}
                    color={COLORS.onTertiaryContainer}
                    style={{ marginTop: 2 }}
                  />
                  <View style={styles.notifItemTextWrap}>
                    <Text numberOfLines={1} style={styles.notifItemTitle}>
                      Blocked: {recentBlocked.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.notifItemSub}>
                      {recentBlocked.childName} · {recentBlocked.timestamp}
                    </Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  headerWrap: {
    backgroundColor: COLORS.headerBg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
    zIndex: 40,
    ...SHADOWS.sm,
  },
  headerBar: {
    height: 60,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -6,
  },
  brandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  logoImg: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  titleText: {
    fontFamily: FONTS.displayBold,
    fontSize: 15,
    color: '#ffffff',
    lineHeight: 19,
  },
  subtitleText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: COLORS.teal300,
    lineHeight: 13,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  unreadDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.teal400,
    borderWidth: 1.5,
    borderColor: COLORS.headerBg,
  },
  profileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingLeft: 4,
    paddingRight: 8,
    paddingVertical: 4,
    borderRadius: 20,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarImg: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  authDot: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: COLORS.headerBg,
  },
  profileName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: '#ffffff',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 25, 44, 0.35)',
    alignItems: 'flex-end',
    paddingHorizontal: 14,
  },
  notifCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
    gap: 12,
    ...SHADOWS.xl,
  },
  notifHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceContainer,
  },
  notifTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  notifTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  markReadText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.secondary,
  },
  notifList: {
    gap: 8,
  },
  notifItem: {
    padding: 10,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  notifItemTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  notifItemTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.onSurface,
  },
  notifItemSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
  },
});
