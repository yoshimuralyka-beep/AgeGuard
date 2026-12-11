import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { AppHeader } from '../components/AppHeader';
import { MaterialIcon } from '../components/MaterialIcon';
import { NavigationBar } from '../components/NavigationBar';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, MODAL_STYLES, SHADOWS } from '../theme';

type CriteriaModalType = 'classification' | 'age-requirement' | 'horizon-mode' | null;

export const ContentWarningScreen: React.FC = () => {
  const {
    navigate,
    guardianAccount,
    childProfiles,
    selectedChild,
    pushActivity,
    setNotificationsRead,
    showToast,
  } = useApp();
  const insets = useSafeAreaInsets();
  const [requestState, setRequestState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [activeModal, setActiveModal] = useState<CriteriaModalType>(null);

  const guardianFirst = guardianAccount.name.split(' ')[0];
  const targetChild =
    childProfiles[selectedChild] ||
    childProfiles.Leo ||
    Object.values(childProfiles)[0];

  const handleRequestApproval = () => {
    if (requestState !== 'idle') return;
    setRequestState('sending');
    setTimeout(() => {
      pushActivity({
        title: 'social-stream-app.io (Discord Invite)',
        category: 'Child Permission Request',
        childId: targetChild?.id || 'Family',
        childName: targetChild ? targetChild.name.split(' ')[0] : 'Child',
        status: 'pending',
        icon: 'public_off',
        metaRight: 'Waiting for approval',
      });
      setNotificationsRead(false);
      setRequestState('sent');
      showToast(
        `Sent a permission request to ${guardianFirst}’s Home screen`,
        'mark_email_read',
        'success'
      );
    }, 550);
  };

  const criteriaContent = {
    classification: {
      title: 'Why This Site Is Restricted',
      icon: 'groups',
      summary: 'This website or app has open public chat and videos from strangers.',
      bullets: [
        'People outside the family can send messages here',
        'Videos and posts are not checked for kids before showing up',
        'Trackers on this site collect browsing information',
      ],
      note: `${guardianFirst} can still allow this site with one tap if you trust it.`,
    },
    'age-requirement': {
      title: 'Age Guidance (16+)',
      icon: 'verified_user',
      summary: 'Intended for ages 16 and above based on app store and safety ratings.',
      bullets: [
        'Includes mature topics and open public chat rooms',
        'Meant for older teens or adults rather than younger kids',
      ],
      note: 'This profile currently blocks apps and websites meant for ages 16 and above.',
    },
    'horizon-mode': {
      title: 'Study & Evening Rules',
      icon: 'family_restroom',
      summary: `${guardianFirst} turned on quiet hours for schoolwork and bedtime.`,
      bullets: [
        'Runs on weekday afternoons and evenings (Mon–Fri, 3:30 PM – 8:30 PM)',
        'Keeps homework and school websites working',
        'Pauses entertainment and social media apps until homework is done',
      ],
      note: `${guardianFirst} can give a 30-minute break anytime from the Child Settings page.`,
    },
  };

  const modalData = activeModal ? criteriaContent[activeModal] : null;

  return (
    <View style={styles.root}>
      <AppHeader
        title="Safety Notice"
        subtitle="Blocked Content"
        backButton={{
          ariaLabel: 'Back to Activity History',
          onClick: () => navigate('activity', 'push_back'),
        }}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroWrap}>
          <View style={styles.shieldCircle}>
            <MaterialIcon name="shield" size={46} color={COLORS.error} filled />
          </View>

          <View style={styles.waitingChip}>
            <MaterialIcon name="lock" size={14} color={COLORS.lavenderDeep} />
            <Text style={styles.waitingChipText}>Waiting for Parent Approval</Text>
          </View>

          <Text style={styles.heading}>Your child cannot access this content yet</Text>
          <Text style={styles.subheading}>
            This website or app is intended for ages 16 and above, or has not been approved yet.
          </Text>
        </View>

        {/* Blocked Target Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.targetRow}>
            <View style={styles.targetIconBox}>
              <MaterialIcon name="public_off" size={25} color={COLORS.error} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={styles.targetTitleRow}>
                <Text numberOfLines={1} style={styles.targetDomain}>
                  social-stream-app.io
                </Text>
                <View style={styles.blockedPill}>
                  <MaterialIcon name="block" size={12} color={COLORS.onErrorContainer} />
                  <Text style={styles.blockedPillText}>Blocked</Text>
                </View>
              </View>
              <Text numberOfLines={1} style={styles.targetSubtitle}>
                Discord Web Invite · Open Chat &amp; Video Site
              </Text>
            </View>
          </View>

          <View style={styles.criteriaGrid}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setActiveModal('classification')}
              style={styles.criteriaTile}
            >
              <View style={styles.criteriaTop}>
                <Text style={styles.criteriaLabel}>What kind of site?</Text>
                <MaterialIcon name="info" size={15} color={COLORS.lavenderDeep} />
              </View>
              <View style={styles.criteriaValRow}>
                <MaterialIcon name="groups" size={16} color={COLORS.lavenderDeep} />
                <Text numberOfLines={1} style={styles.criteriaVal}>
                  Open Social Chat
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setActiveModal('age-requirement')}
              style={styles.criteriaTile}
            >
              <View style={styles.criteriaTop}>
                <Text style={styles.criteriaLabel}>Age guidance</Text>
                <MaterialIcon name="info" size={15} color={COLORS.lavenderDeep} />
              </View>
              <View style={styles.criteriaValRow}>
                <MaterialIcon name="verified_user" size={16} color={COLORS.lavenderDeep} />
                <Text numberOfLines={1} style={styles.criteriaVal}>
                  Ages 16 and above
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setActiveModal('horizon-mode')}
            style={styles.studyBanner}
          >
            <MaterialIcon
              name="family_restroom"
              size={19}
              color={COLORS.lavenderDeep}
            />
            <Text style={styles.studyBannerText}>
              {guardianFirst} turned on{' '}
              <Text style={styles.studyBannerBold}>Study &amp; Evening Rules</Text> during
              homework hours. Tap to learn more.
            </Text>
            <MaterialIcon name="chevron_right" size={18} color={COLORS.lavenderDeep} />
          </TouchableOpacity>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsCol}>
          <AnimatedPressable
            disabled={requestState !== 'idle'}
            onPress={handleRequestApproval}
            style={[
              styles.primaryActionBtn,
              requestState === 'sent' && styles.primaryActionSent,
            ]}
          >
            <MaterialIcon
              name={
                requestState === 'sending'
                  ? 'sync'
                  : requestState === 'sent'
                  ? 'check_circle'
                  : 'send_to_mobile'
              }
              size={19}
              color={requestState === 'sent' ? COLORS.sageDeep : COLORS.onPrimary}
            />
            <Text
              style={[
                styles.primaryActionText,
                requestState === 'sent' && { color: COLORS.sageDeep },
              ]}
            >
              {requestState === 'sending'
                ? `Sending note to ${guardianFirst}...`
                : requestState === 'sent'
                ? `Permission Request Sent to ${guardianFirst}`
                : `Ask ${guardianFirst} for Approval`}
            </Text>
          </AnimatedPressable>

          <AnimatedPressable
            onPress={() => {
              showToast('Returned safely to your Home screen', 'verified_user');
              navigate('dashboard', 'push_back');
            }}
            style={styles.secondaryActionBtn}
          >
            <MaterialIcon
              name="arrow_back"
              size={19}
              color={COLORS.onSecondaryContainer}
            />
            <Text style={styles.secondaryActionText}>Go Back to Home</Text>
          </AnimatedPressable>
        </View>

        {requestState === 'sent' && (
          <View style={styles.sentBanner}>
            <MaterialIcon
              name="mark_email_read"
              size={22}
              color={COLORS.sageDeep}
              style={{ marginTop: 2 }}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.sentTitle}>Request Sent to {guardianFirst}</Text>
              <Text style={styles.sentDesc}>
                {guardianFirst} can now review and allow or keep this site blocked from the Home
                screen.
              </Text>
            </View>
          </View>
        )}

        <View style={styles.footer}>
          <View style={styles.footerBadge}>
            <MaterialIcon name="lock" size={14} color={COLORS.onSurfaceVariant} />
            <Text style={styles.footerTitle}>AgeGuard Family Protection</Text>
          </View>
          <Text style={styles.footerSub}>
            Your child&apos;s activity stays private to parents only.
          </Text>
        </View>
      </ScrollView>

      {/* Plain-Language Criteria Modal */}
      <Modal
        visible={Boolean(modalData)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setActiveModal(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setActiveModal(null)}>
          <Pressable
            style={[
              styles.modalCard,
              { marginBottom: Math.max(insets.bottom, 16) },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            {modalData && (
              <>
                <View style={styles.modalHeader}>
                  <View style={styles.modalTitleRow}>
                    <View style={styles.modalIconCircle}>
                      <MaterialIcon
                        name={modalData.icon}
                        size={18}
                        color={COLORS.onSecondaryContainer}
                      />
                    </View>
                    <Text style={styles.modalTitle}>{modalData.title}</Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setActiveModal(null)}
                    style={styles.modalCloseBtn}
                  >
                    <MaterialIcon name="close" size={19} color={COLORS.onSurfaceVariant} />
                  </TouchableOpacity>
                </View>

                <View style={styles.modalBody}>
                  <Text style={styles.modalSummary}>{modalData.summary}</Text>
                  <View style={styles.bulletsList}>
                    {modalData.bullets.map((b) => (
                      <Text key={b} style={styles.bulletItem}>
                        • {b}
                      </Text>
                    ))}
                  </View>
                  <View style={styles.modalNoteBox}>
                    <Text style={styles.modalNoteText}>{modalData.note}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setActiveModal(null)}
                  style={styles.modalDoneBtn}
                >
                  <Text style={styles.modalDoneText}>Got It</Text>
                </TouchableOpacity>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      <NavigationBar activeTab="activity" />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 22,
    gap: 18,
  },
  heroWrap: {
    alignItems: 'center',
    textAlign: 'center',
    gap: 10,
  },
  shieldCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: COLORS.errorBg,
    borderWidth: 2,
    borderColor: COLORS.errorBorder,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  waitingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: COLORS.lavenderSoft,
    borderWidth: 1,
    borderColor: COLORS.lavenderBorder,
  },
  waitingChipText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.lavenderDeep,
  },
  heading: {
    fontFamily: FONTS.displayBold,
    fontSize: 22,
    lineHeight: 28,
    color: COLORS.onSurface,
    textAlign: 'center',
  },
  subheading: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    maxWidth: 340,
  },
  infoCard: {
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
    gap: 12,
    ...SHADOWS.sm,
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  targetIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.errorBg,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  targetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  targetDomain: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.onSurface,
    flex: 1,
  },
  blockedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.errorContainer,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
  },
  blockedPillText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    color: COLORS.onErrorContainer,
  },
  targetSubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    marginTop: 3,
  },
  criteriaGrid: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 12,
    padding: 8,
  },
  criteriaTile: {
    flex: 1,
    padding: 8,
    borderRadius: 8,
    gap: 4,
  },
  criteriaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  criteriaLabel: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    color: COLORS.onSurfaceVariant,
  },
  criteriaValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  criteriaVal: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurface,
    flex: 1,
  },
  studyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainer,
  },
  studyBannerText: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.onSurfaceVariant,
  },
  studyBannerBold: {
    fontFamily: FONTS.sansBold,
    color: COLORS.onSurface,
    textDecorationLine: 'underline',
  },
  actionsCol: {
    gap: 10,
  },
  primaryActionBtn: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    ...SHADOWS.sm,
  },
  primaryActionSent: {
    backgroundColor: COLORS.sageSoft,
    borderWidth: 1,
    borderColor: COLORS.sageBorder,
  },
  primaryActionText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.onPrimary,
  },
  secondaryActionBtn: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  secondaryActionText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.onSecondaryContainer,
  },
  sentBanner: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: COLORS.sageSoft,
    borderWidth: 1,
    borderColor: COLORS.sageBorder,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  sentTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.sageDeep,
  },
  sentDesc: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.sageDeep,
    marginTop: 2,
  },
  footer: {
    alignItems: 'center',
    gap: 3,
    paddingVertical: 10,
  },
  footerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  footerTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
  },
  footerSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    color: COLORS.outline,
  },
  modalBackdrop: {
    ...MODAL_STYLES.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.surfaceVariant,
    gap: 14,
    ...SHADOWS.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceContainer,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  modalIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 15.5,
    color: COLORS.onSurface,
    flex: 1,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    gap: 10,
  },
  modalSummary: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.onSurface,
  },
  bulletsList: {
    gap: 6,
  },
  bulletItem: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.onSurfaceVariant,
  },
  modalNoteBox: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainer,
  },
  modalNoteText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.onSurfaceVariant,
  },
  modalDoneBtn: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDoneText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.onPrimary,
  },
});
