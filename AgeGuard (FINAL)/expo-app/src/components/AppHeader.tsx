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
import { COLORS, FONTS, RADII, SHADOWS } from '../theme';
import { AgeGuardLogo } from './AgeGuardLogo';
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
  showProfileButton?: boolean;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title = 'AgeGuard',
  subtitle,
  backButton,
  rightSlot,
  showNotifications = true,
  showProfileButton = true,
}) => {
  const {
    screen,
    navigate,
    guardianAccount,
    isAuthenticated,
    notificationsRead,
    readNotificationIds,
    markNotificationRead,
    markAllNotificationsRead,
    mayaRequestStatus,
    childProfiles,
    setSelectedChild,
    activities,
    showToast,
  } = useApp();

  const insets = useSafeAreaInsets();
  const [notifOpen, setNotifOpen] = useState(false);

  const guardianFirstName = guardianAccount.name.split(' ')[0];
  const hasMayaRequest = Boolean(childProfiles.Maya) && mayaRequestStatus === 'pending';
  const pendingActivities = activities.filter((a) => a.status === 'pending');
  const blockedActivities = activities.filter((a) => a.status === 'blocked').slice(0, 3);

  const notificationItems: Array<{
    id: string;
    kind: 'maya' | 'pending' | 'blocked';
    icon: string;
    title: string;
    subtitle: string;
    onPressTarget: () => void;
  }> = [];

  if (hasMayaRequest) {
    notificationItems.push({
      id: 'maya-request',
      kind: 'maya',
      icon: 'notification_important',
      title: 'Waiting for your approval',
      subtitle: `${childProfiles.Maya?.name.split(' ')[0] || 'Maya'} asked to watch "Cosmic Crafting"`,
      onPressTarget: () => {
        setSelectedChild('Maya');
        navigate('dashboard', 'none');
      },
    });
  }

  pendingActivities.slice(0, 3).forEach((item) => {
    notificationItems.push({
      id: `pending-${item.id}`,
      kind: 'pending',
      icon: 'pending_actions',
      title: `${item.childName}: ${item.title}`,
      subtitle: `Waiting for approval · ${item.timestamp}`,
      onPressTarget: () => navigate('activity', 'none'),
    });
  });

  blockedActivities.forEach((item) => {
    notificationItems.push({
      id: `blocked-${item.id}`,
      kind: 'blocked',
      icon: 'shield',
      title: `Blocked: ${item.title}`,
      subtitle: `${item.childName} · ${item.timestamp}`,
      onPressTarget: () => navigate('activity', 'none'),
    });
  });

  const unreadCount = notificationsRead
    ? 0
    : notificationItems.filter((item) => !readNotificationIds.includes(item.id)).length;
  const hasAnyAlert = notificationItems.length > 0;

  return (
    <>
      <View style={[styles.headerWrap, { paddingTop: insets.top }]}>
        <View style={styles.headerBar}>
          <View style={styles.leftGroup}>
            {backButton && (
              <TouchableOpacity
                activeOpacity={0.7}
                accessibilityLabel={backButton.ariaLabel}
                onPress={backButton.onClick}
                style={styles.iconHitTarget}
              >
                <MaterialIcon name="arrow_back" size={22} color={COLORS.softCharcoal} />
              </TouchableOpacity>
            )}

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                if (screen === 'initial-child-setup' || screen === 'initial-child-pairing') {
                  return;
                }
                navigate(isAuthenticated ? 'dashboard' : 'login', 'none');
              }}
              style={styles.brandBtn}
            >
              <AgeGuardLogo variant="icon" tone="primary" size={28} />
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

            {showNotifications && isAuthenticated && (
              <TouchableOpacity
                activeOpacity={0.7}
                accessibilityLabel={
                  unreadCount > 0
                    ? `Notifications, ${unreadCount} unread`
                    : 'Notifications'
                }
                onPress={() => setNotifOpen(true)}
                style={styles.iconHitTarget}
              >
                <MaterialIcon name="notifications" size={22} color={COLORS.softCharcoal} />
                {unreadCount === 1 && <View style={styles.unreadDot} />}
                {unreadCount > 1 && (
                  <View style={styles.unreadCountBadge}>
                    <Text style={styles.unreadCountText}>
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            )}

            {showProfileButton && isAuthenticated && (
              <TouchableOpacity
                activeOpacity={0.75}
                accessibilityLabel={`Parent account: ${guardianAccount.name}`}
                onPress={() => navigate('settings', 'none')}
                style={styles.profileBtn}
              >
                <Image
                  source={
                    guardianAccount.photoUri
                      ? { uri: guardianAccount.photoUri }
                      : ASSETS.sarahAvatar
                  }
                  style={styles.avatarImg}
                />
                <Text numberOfLines={1} style={styles.profileName}>
                  {guardianFirstName}
                </Text>
              </TouchableOpacity>
            )}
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
            style={[styles.notifCard, { marginTop: insets.top + 60 }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.notifHeader}>
              <View style={styles.notifTitleGroup}>
                <Text style={styles.notifTitle}>Parent Alerts</Text>
                {unreadCount > 0 && (
                  <View style={styles.notifUnreadPill}>
                    <Text style={styles.notifUnreadPillText}>{unreadCount} new</Text>
                  </View>
                )}
              </View>
              {unreadCount > 0 && (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => {
                    markAllNotificationsRead(notificationItems.map((n) => n.id));
                    setNotifOpen(false);
                    showToast('All alerts marked as read', 'done_all', 'success');
                  }}
                >
                  <Text style={styles.markReadText}>Mark all read</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.notifList}>
              {!hasAnyAlert ? (
                <View style={styles.emptyNotifBox}>
                  <MaterialIcon
                    name="check_circle"
                    size={22}
                    filled
                    color={COLORS.softCharcoal}
                  />
                  <Text style={styles.emptyNotifTitle}>You&apos;re all caught up</Text>
                  <Text style={styles.emptyNotifSub}>
                    No alerts or requests right now.
                  </Text>
                </View>
              ) : (
                notificationItems.map((item) => {
                  const isUnread =
                    !notificationsRead && !readNotificationIds.includes(item.id);
                  const isBlocked = item.kind === 'blocked';
                  const itemBg = isUnread
                    ? isBlocked
                      ? COLORS.errorBg
                      : COLORS.peachClay
                    : COLORS.surfaceSubtle;

                  return (
                    <TouchableOpacity
                      key={item.id}
                      activeOpacity={0.75}
                      onPress={() => {
                        markNotificationRead(item.id);
                        setNotifOpen(false);
                        item.onPressTarget();
                      }}
                      style={[
                        styles.notifItem,
                        { backgroundColor: itemBg },
                        !isUnread && styles.notifItemRead,
                      ]}
                    >
                      <MaterialIcon
                        name={item.icon}
                        size={18}
                        color={isBlocked ? COLORS.error : COLORS.softCharcoal}
                        style={{ marginTop: 2 }}
                      />
                      <View style={styles.notifItemTextWrap}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.notifItemTitle,
                            !isUnread && styles.notifItemTitleRead,
                          ]}
                        >
                          {item.title}
                        </Text>
                        <Text numberOfLines={1} style={styles.notifItemSub}>
                          {item.subtitle}
                        </Text>
                      </View>
                      {isUnread && <View style={styles.itemUnreadDot} />}
                    </TouchableOpacity>
                  );
                })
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
    backgroundColor: COLORS.blushWhite,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
    zIndex: 40,
  },
  headerBar: {
    height: 54,
    paddingHorizontal: 16,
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
  iconHitTarget: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  brandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  titleText: {
    fontFamily: FONTS.displayBold,
    fontSize: 18,
    color: COLORS.softCharcoal,
    lineHeight: 22,
  },
  subtitleText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 15,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  unreadDot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.error,
    borderWidth: 1.5,
    borderColor: COLORS.blushWhite,
  },
  unreadCountBadge: {
    position: 'absolute',
    top: 6,
    right: 5,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: COLORS.error,
    borderWidth: 1.5,
    borderColor: COLORS.blushWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadCountText: {
    fontFamily: FONTS.sansBold,
    fontSize: 9.5,
    lineHeight: 11,
    color: COLORS.blushWhite,
  },
  notifTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notifUnreadPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.errorBg,
  },
  notifUnreadPillText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    color: COLORS.error,
  },
  notifItemRead: {
    opacity: 0.78,
  },
  notifItemTitleRead: {
    fontFamily: FONTS.sansMedium,
    color: COLORS.textSecondary,
  },
  itemUnreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.error,
    marginTop: 5,
    flexShrink: 0,
  },
  profileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingLeft: 4,
    paddingRight: 10,
    paddingVertical: 4,
    minHeight: 40,
    borderRadius: 999,
    backgroundColor: COLORS.peachClay,
  },
  avatarImg: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  profileName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 74, 74, 0.28)',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
  },
  notifCard: {
    width: '100%',
    maxWidth: 344,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.hairline,
    gap: 10,
    ...SHADOWS.lg,
  },
  notifHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.hairline,
  },
  notifTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 15,
    color: COLORS.softCharcoal,
  },
  markReadText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.roseDeep,
  },
  notifList: {
    gap: 8,
  },
  emptyNotifBox: {
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 10,
    gap: 4,
  },
  emptyNotifTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.softCharcoal,
    marginTop: 4,
  },
  emptyNotifSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  notifItem: {
    padding: 12,
    borderRadius: RADII.md,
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
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  notifItemSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
