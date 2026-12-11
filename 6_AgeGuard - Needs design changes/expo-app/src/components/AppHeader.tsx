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
  const hasMayaRequest = Boolean(childProfiles.Maya) && mayaRequestStatus === 'pending';
  const recentBlocked = activities.find((a) => a.status === 'blocked');
  const firstPendingActivity = activities.find((a) => a.status === 'pending');
  const pendingActivitiesCount = activities.filter((a) => a.status === 'pending').length;
  const hasAnyAlert = hasMayaRequest || Boolean(recentBlocked) || pendingActivitiesCount > 0;
  const unreadAlerts = !notificationsRead && hasAnyAlert;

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
                style={styles.backBtn}
              >
                <MaterialIcon name="arrow_back" size={21} color="#F8F5F0" />
              </TouchableOpacity>
            )}

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                if (screen === 'initial-child-setup' || screen === 'initial-child-pairing') {
                  return;
                }
                navigate(isAuthenticated ? 'dashboard' : 'login', 'none');
              }}
              style={styles.brandBtn}
            >
              <View style={styles.logoBadge}>
                <AgeGuardLogo variant="icon" tone="light" size={24} />
              </View>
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
                activeOpacity={0.75}
                accessibilityLabel="Notifications"
                onPress={() => setNotifOpen(true)}
                style={styles.iconBtn}
              >
                <MaterialIcon name="notifications" size={21} color="rgba(248,245,240,0.92)" />
                {unreadAlerts && <View style={styles.unreadDot} />}
              </TouchableOpacity>
            )}

            {showProfileButton && isAuthenticated && (
              <TouchableOpacity
                activeOpacity={0.8}
                accessibilityLabel={`Parent account: ${guardianAccount.name}`}
                onPress={() => navigate('settings', 'none')}
                style={styles.profileBtn}
              >
                <View style={styles.avatarWrap}>
                  <Image source={ASSETS.sarahAvatar} style={styles.avatarImg} />
                  <View
                    style={[
                      styles.authDot,
                      {
                        backgroundColor: isAuthenticated
                          ? COLORS.sage
                          : COLORS.terracotta,
                      },
                    ]}
                  />
                </View>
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
            style={[styles.notifCard, { marginTop: insets.top + 66 }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.notifHeader}>
              <View style={styles.notifTitleRow}>
                <MaterialIcon
                  name="notifications_active"
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={styles.notifTitle}>Parent Alerts</Text>
              </View>
              {hasAnyAlert && (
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
              )}
            </View>

            <View style={styles.notifList}>
              {!hasAnyAlert ? (
                <View style={styles.emptyNotifBox}>
                  <MaterialIcon
                    name="check_circle"
                    size={22}
                    filled
                    color={COLORS.sageDeep}
                  />
                  <Text style={styles.emptyNotifTitle}>You&apos;re all caught up</Text>
                  <Text style={styles.emptyNotifSub}>
                    No new permission requests or blocked alerts right now.
                  </Text>
                </View>
              ) : (
                <>
                  {hasMayaRequest && (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        setNotifOpen(false);
                        setSelectedChild('Maya');
                        navigate('dashboard', 'none');
                      }}
                      style={[styles.notifItem, { backgroundColor: COLORS.terracottaSoft }]}
                    >
                      <MaterialIcon
                        name="notification_important"
                        size={18}
                        color={COLORS.terracottaDeep}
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
                  )}

                  {firstPendingActivity && (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        setNotifOpen(false);
                        navigate('activity', 'none');
                      }}
                      style={[styles.notifItem, { backgroundColor: COLORS.lavenderSoft }]}
                    >
                      <MaterialIcon
                        name="pending_actions"
                        size={18}
                        color={COLORS.lavenderDeep}
                        style={{ marginTop: 2 }}
                      />
                      <View style={styles.notifItemTextWrap}>
                        <Text numberOfLines={1} style={styles.notifItemTitle}>
                          {firstPendingActivity.childName}: {firstPendingActivity.title}
                        </Text>
                        <Text numberOfLines={1} style={styles.notifItemSub}>
                          {pendingActivitiesCount}{' '}
                          {pendingActivitiesCount === 1
                            ? 'activity request waiting'
                            : 'activity requests waiting'}{' '}
                          · Tap to review
                        </Text>
                      </View>
                    </TouchableOpacity>
                  )}

                  {recentBlocked && (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        setNotifOpen(false);
                        navigate('activity', 'none');
                      }}
                      style={[styles.notifItem, { backgroundColor: COLORS.errorBg }]}
                    >
                      <MaterialIcon
                        name="shield"
                        size={18}
                        color={COLORS.errorDeep}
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
                </>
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
    backgroundColor: COLORS.primary,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.12)',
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
  logoBadge: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#2C2038',
    borderWidth: 1,
    borderColor: 'rgba(184, 166, 217, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  titleText: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    color: COLORS.onPrimary,
    lineHeight: 20,
  },
  subtitleText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: COLORS.secondary,
    lineHeight: 14,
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
    backgroundColor: COLORS.terracotta,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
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
    borderColor: 'rgba(255,255,255,0.32)',
  },
  authDot: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  profileName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.onPrimary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(56, 42, 69, 0.36)',
    alignItems: 'flex-end',
    paddingHorizontal: 14,
  },
  notifCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
    ...SHADOWS.xl,
  },
  notifHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  notifTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  notifTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
  markReadText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.primary,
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
    fontSize: 13.5,
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  emptyNotifSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  notifItem: {
    padding: 11,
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
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  notifItemSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
