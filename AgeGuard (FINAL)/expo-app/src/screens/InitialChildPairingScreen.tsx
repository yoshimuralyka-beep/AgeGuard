import React, { useEffect, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getChildAvatarSource } from '../assets';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { AppHeader } from '../components/AppHeader';
import { DemoPairingSimulator } from '../components/DemoPairingSimulator';
import { MaterialIcon } from '../components/MaterialIcon';
import { QrCodeMatrix } from '../components/QrCodeMatrix';
import { useApp } from '../context/AppContext';
import { formatCountdownMs } from '../services/qrPairing';
import { BUTTON_STYLES, CARD_STYLES, COLORS, FONTS, RADII, SHADOWS } from '../theme';

export const InitialChildPairingScreen: React.FC = () => {
  const {
    childProfiles,
    selectedChild,
    guardianAccount,
    activePairingTokens,
    parentPairedDevices,
    generatePairingTokenForChild,
    completeDemoPairingForChild,
    unpairChildDevice,
    setInitialChildSetupPending,
    navigate,
    showToast,
  } = useApp();
  const insets = useSafeAreaInsets();

  const childList = Object.values(childProfiles);
  const child = childProfiles[selectedChild] || childList[0];

  const [hasGeneratedHere, setHasGeneratedHere] = useState(false);
  const [showRawLink, setShowRawLink] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const activeToken = child ? activePairingTokens[child.id] : undefined;
  const pairedRecord = child ? parentPairedDevices[child.id] : undefined;

  useEffect(() => {
    if (!hasGeneratedHere && !activeToken) return;
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [hasGeneratedHere, activeToken]);

  if (!child) {
    return (
      <View style={styles.root}>
        <AppHeader
          title="Connect Child's Device"
          subtitle="Step 2 of 2 · Device Pairing"
          showNotifications={false}
          showProfileButton={false}
        />
        <View style={styles.emptyCenter}>
          <View style={styles.emptyCard}>
            <MaterialIcon name="child_care" size={40} color={COLORS.softCharcoal} />
            <Text style={styles.emptyTitle}>Create a child profile first</Text>
            <Text style={styles.emptySub}>
              We need a child profile before generating a pairing QR code.
            </Text>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigate('initial-child-setup', 'push_back')}
              style={[BUTTON_STYLES.primary, { width: '100%' }]}
            >
              <Text style={styles.primaryBtnText}>Add Child Profile</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  const firstName = child.name.split(' ')[0];
  const parentFirstName = guardianAccount.name.split(' ')[0] || 'Parent';
  const showQrPanel = hasGeneratedHere && Boolean(activeToken);
  const remainingMs = activeToken ? activeToken.payload.expiresAt - nowMs : 0;
  const isExpired = !activeToken || remainingMs <= 0;

  const handleGenerateQr = () => {
    const fresh = generatePairingTokenForChild(child.id);
    if (!fresh) {
      showToast('Could not generate QR code. Please try again.', 'error', 'danger');
      return;
    }
    setNowMs(Date.now());
    setHasGeneratedHere(true);
    showToast(
      `QR code ready for ${firstName} (${fresh.payload.shortCode}).`,
      'qr_code_2',
      'success'
    );
  };

  const handleCopyShortCode = async () => {
    if (!activeToken) return;
    try {
      await Clipboard.setStringAsync(activeToken.payload.shortCode);
      showToast(`Copied code ${activeToken.payload.shortCode}.`, 'content_copy', 'success');
    } catch {
      showToast('Unable to copy automatically.', 'error', 'danger');
    }
  };

  const handleCopyLink = async () => {
    if (!activeToken) return;
    try {
      await Clipboard.setStringAsync(activeToken.qrValue);
      showToast('Pairing link copied to clipboard.', 'content_copy', 'success');
    } catch {
      showToast('Unable to copy automatically. Use the short code instead.', 'error', 'danger');
    }
  };

  const handleOpenDemo = () => {
    if (!activeToken || activeToken.payload.expiresAt <= Date.now()) {
      const fresh = generatePairingTokenForChild(child.id);
      if (!fresh) {
        showToast('Could not start demo pairing. Please try again.', 'error', 'danger');
        return;
      }
      setNowMs(Date.now());
    }
    setHasGeneratedHere(true);
    setDemoOpen(true);
  };

  const handleUnpairDemo = () => {
    unpairChildDevice(child.id);
    showToast(`Unpaired device for ${firstName}.`, 'link_off', 'default');
  };

  const handleFinishToDashboard = (skipped = false) => {
    setInitialChildSetupPending(false);
    showToast(
      skipped
        ? `You can connect ${firstName}'s device anytime from Children.`
        : `Setup complete! ${firstName}'s profile is protected on AgeGuard.`,
      skipped ? 'info' : 'verified_user',
      skipped ? 'default' : 'success'
    );
    navigate('dashboard', 'push');
  };

  return (
    <View style={styles.root}>
      <AppHeader
        title="Connect Child's Device"
        subtitle="Step 2 of 2 · Device Pairing"
        showNotifications={false}
        showProfileButton={false}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 28, 36) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Guided 2-Step Progress */}
        <View style={styles.progressWrap}>
          <View style={styles.progressLabels}>
            <View style={styles.progressDoneRow}>
              <MaterialIcon name="check_circle" size={15} color={COLORS.softCharcoal} />
              <Text style={styles.progressLabelDone}>1. Child Profile</Text>
            </View>
            <Text style={styles.progressLabelActive}>2. Connect Device</Text>
          </View>
          <View style={styles.progressTrackRow}>
            <View style={styles.progressBarDone} />
            <View style={styles.progressBarActive} />
          </View>
        </View>

        {/* Child Summary Card */}
        <View style={styles.summaryCard}>
          <Image
            source={
              child.photoUri
                ? { uri: child.photoUri }
                : getChildAvatarSource(child.avatar, child.age)
            }
            style={styles.childAvatar}
          />
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={styles.childTitleRow}>
              <Text numberOfLines={1} style={styles.childName}>
                {child.name}
              </Text>
              <View style={styles.createdBadge}>
                <MaterialIcon name="check" size={13} color={COLORS.softCharcoal} />
                <Text style={styles.createdBadgeText}>Profile Created</Text>
              </View>
            </View>
            <Text numberOfLines={1} style={styles.childSub}>
              Age {child.age} · {child.tier}
            </Text>
          </View>
        </View>

        {/* Clear Next Step Heading */}
        <View style={styles.introBlock}>
          <Text style={styles.pageTitle}>Connect {firstName}&apos;s device</Text>
          <Text style={styles.pageSubtitle}>
            Generate a private QR code linked to{' '}
            <Text style={styles.boldText}>{firstName}&apos;s profile</Text> and{' '}
            <Text style={styles.boldText}>{parentFirstName}&apos;s parent account</Text>.
          </Text>
        </View>

        {/* Main Pairing Card */}
        <View style={styles.mainCard}>
          {!showQrPanel ? (
            <>
              <View style={styles.preQrHero}>
                <View style={styles.qrIconBox}>
                  <MaterialIcon name="qr_code_2" size={42} color={COLORS.softCharcoal} />
                </View>
                <Text style={styles.preQrTitle}>
                  Ready to pair {firstName}&apos;s phone or tablet
                </Text>
                <Text style={styles.preQrSub}>
                  Scan the QR code on {firstName}&apos;s device to activate protection.
                </Text>
              </View>

              <View style={styles.stepsBox}>
                <View style={styles.stepRow}>
                  <View style={styles.stepBadge}>
                    <Text style={styles.stepBadgeText}>1</Text>
                  </View>
                  <Text style={styles.stepText}>
                    Tap <Text style={styles.boldText}>Generate QR Code</Text> to create a
                    10-minute code.
                  </Text>
                </View>
                <View style={styles.stepRow}>
                  <View style={styles.stepBadge}>
                    <Text style={styles.stepBadgeText}>2</Text>
                  </View>
                  <Text style={styles.stepText}>
                    Open AgeGuard on {firstName}&apos;s device, choose{' '}
                    <Text style={styles.boldText}>Child</Text>, and scan.
                  </Text>
                </View>
              </View>

              <View style={styles.actionsBlock}>
                <AnimatedPressable
                  onPress={handleGenerateQr}
                  style={[BUTTON_STYLES.primary, styles.generateBtn]}
                >
                  <MaterialIcon name="qr_code_2" size={21} color={COLORS.blushWhite} />
                  <Text style={styles.generateBtnText}>Generate QR Code</Text>
                </AnimatedPressable>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleOpenDemo}
                  style={styles.demoBtn}
                >
                  <View style={styles.demoBtnIcon}>
                    <MaterialIcon name="phonelink_setup" size={20} color={COLORS.softCharcoal} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.demoBtnTitle}>
                      {pairedRecord?.isDemo ? 'Run Demo Again' : 'Try Demo Pairing'}
                    </Text>
                    <Text style={styles.demoBtnSub}>
                      Simulate child scan &amp; pairing on this phone
                    </Text>
                  </View>
                  <MaterialIcon name="arrow_forward" size={18} color={COLORS.softCharcoal} />
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => handleFinishToDashboard(true)}
                  style={styles.skipBtn}
                >
                  <Text style={styles.skipBtnText}>
                    Skip Pairing for Now · Go to Dashboard
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              {/* Local Simulation Notice */}
              <View style={styles.simBanner}>
                <MaterialIcon name="science" size={16} color={COLORS.softCharcoal} />
                <Text style={styles.simBannerText}>
                  <Text style={styles.simBannerBold}>Local Simulation Mode: </Text>
                  Valid on this device using local storage. Multi-phone remote pairing requires a
                  backend service later.
                </Text>
              </View>

              {Boolean(pairedRecord) && (
                <View style={styles.pairedBanner}>
                  <View style={styles.pairedBannerTop}>
                    <View style={styles.pairedBannerTitleRow}>
                      <MaterialIcon
                        name={pairedRecord?.isDemo ? 'science' : 'check_circle'}
                        size={17}
                        color={COLORS.softCharcoal}
                      />
                      <Text style={styles.pairedBannerText}>
                        {pairedRecord?.isDemo
                          ? `Demo Paired · ${pairedRecord.deviceLabel}`
                          : `Connected (Local Simulation · ${pairedRecord?.shortCode})`}
                      </Text>
                    </View>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={handleUnpairDemo}
                      style={styles.unpairChipBtn}
                    >
                      <Text style={styles.unpairChipBtnText}>Unpair</Text>
                    </TouchableOpacity>
                  </View>
                  {pairedRecord?.isDemo && (
                    <Text style={styles.pairedBannerSub}>
                      Simulated Pairing · {pairedRecord.shortCode}
                    </Text>
                  )}
                </View>
              )}

              {/* Live QR Matrix */}
              <View style={styles.qrSection}>
                <View style={styles.qrFrame}>
                  {activeToken && <QrCodeMatrix value={activeToken.qrValue} size={200} />}
                  {isExpired && (
                    <View style={styles.expiredOverlay}>
                      <MaterialIcon name="schedule" size={28} color={COLORS.error} />
                      <Text style={styles.expiredTitle}>QR Code Expired</Text>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={handleGenerateQr}
                        style={styles.expiredRegenBtn}
                      >
                        <Text style={styles.expiredRegenText}>Generate New QR Code</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

                <View style={styles.metaRow}>
                  <View
                    style={[
                      styles.countdownPill,
                      isExpired ? styles.countdownExpired : styles.countdownActive,
                    ]}
                  >
                    <MaterialIcon
                      name="timer"
                      size={14}
                      color={isExpired ? COLORS.error : COLORS.softCharcoal}
                    />
                    <Text
                      style={[
                        styles.countdownText,
                        { color: isExpired ? COLORS.error : COLORS.softCharcoal },
                      ]}
                    >
                      {isExpired
                        ? 'Expired'
                        : `Expires in ${formatCountdownMs(remainingMs)}`}
                    </Text>
                  </View>

                  {activeToken && (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={handleCopyShortCode}
                      style={styles.shortCodePill}
                    >
                      <Text style={styles.shortCodeLabel}>Code:</Text>
                      <Text style={styles.shortCodeValue}>{activeToken.payload.shortCode}</Text>
                      <MaterialIcon name="content_copy" size={13} color={COLORS.softCharcoal} />
                    </TouchableOpacity>
                  )}
                </View>

                <Text style={styles.qrNormalHint}>
                  Your child&apos;s device normally scans this QR code to pair.
                </Text>
              </View>

              {/* Try Demo Pairing */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleOpenDemo}
                style={styles.demoBtn}
              >
                <View style={styles.demoBtnIcon}>
                  <MaterialIcon name="phonelink_setup" size={20} color={COLORS.softCharcoal} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.demoBtnTitle}>
                    {pairedRecord?.isDemo ? 'Run Demo Again' : 'Try Demo Pairing'}
                  </Text>
                  <Text style={styles.demoBtnSub}>
                    Simulate child scan &amp; verification on one phone
                  </Text>
                </View>
                <MaterialIcon name="arrow_forward" size={18} color={COLORS.softCharcoal} />
              </TouchableOpacity>

              {/* Regenerate & Copy */}
              <View style={styles.actionRow}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleGenerateQr}
                  style={styles.regenBtn}
                >
                  <MaterialIcon name="refresh" size={17} color={COLORS.softCharcoal} />
                  <Text style={styles.regenBtnText}>New QR Code</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleCopyLink}
                  style={styles.copyLinkBtn}
                >
                  <MaterialIcon name="content_copy" size={16} color={COLORS.softCharcoal} />
                  <Text style={styles.copyLinkBtnText}>Copy Link</Text>
                </TouchableOpacity>
              </View>

              {activeToken && (
                <View style={styles.rawLinkWrap}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => setShowRawLink((prev) => !prev)}
                    style={styles.rawLinkToggle}
                  >
                    <Text style={styles.rawLinkToggleText}>
                      {showRawLink
                        ? 'Hide pairing link'
                        : 'Show pairing link for single-device test'}
                    </Text>
                    <MaterialIcon
                      name={showRawLink ? 'expand_less' : 'expand_more'}
                      size={18}
                      color={COLORS.softCharcoal}
                    />
                  </TouchableOpacity>
                  {showRawLink && (
                    <Text selectable style={styles.rawLinkText}>
                      {activeToken.qrValue}
                    </Text>
                  )}
                </View>
              )}

              <View style={styles.stepsBox}>
                <Text style={styles.stepsHeading}>Scan on {firstName}&apos;s phone</Text>
                <Text style={styles.stepText}>
                  Open AgeGuard on {firstName}&apos;s phone, select{' '}
                  <Text style={styles.boldText}>Child</Text>, and scan this QR code (or paste the
                  short code to test on one phone).
                </Text>
              </View>

              <AnimatedPressable
                onPress={() => handleFinishToDashboard(false)}
                style={[BUTTON_STYLES.primary, styles.doneBtn]}
              >
                <Text style={styles.primaryBtnText}>Done · Go to Family Dashboard</Text>
                <MaterialIcon name="arrow_forward" size={20} color={COLORS.blushWhite} />
              </AnimatedPressable>
            </>
          )}
        </View>
      </ScrollView>

      <DemoPairingSimulator
        isOpen={demoOpen}
        child={child}
        activeToken={activeToken}
        onEnsureToken={() => generatePairingTokenForChild(child.id)}
        onCompleteDemoPairing={(tok) => completeDemoPairingForChild(child.id, tok)}
        onUnpairDemoDevice={handleUnpairDemo}
        onClose={() => setDemoOpen(false)}
      />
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
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    gap: 18,
  },
  emptyCenter: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyCard: {
    ...CARD_STYLES.base,
    borderRadius: RADII.xxl,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  emptyTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 19,
    color: COLORS.softCharcoal,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  progressWrap: {
    gap: 8,
  },
  progressLabels: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressDoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  progressLabelDone: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
  progressLabelActive: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.terracottaDeep,
  },
  progressTrackRow: {
    flexDirection: 'row',
    gap: 8,
  },
  progressBarDone: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.dustyRose,
  },
  progressBarActive: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.berryPrimary,
  },
  summaryCard: {
    ...CARD_STYLES.peach,
    borderRadius: RADII.xl,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  childAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.blushWhite,
    borderWidth: 2,
    borderColor: COLORS.blushWhite,
  },
  childTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  childName: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    color: COLORS.softCharcoal,
  },
  createdBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.blushWhite,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
  },
  createdBadgeText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    color: COLORS.softCharcoal,
  },
  childSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  introBlock: {
    gap: 6,
  },
  pageTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 25,
    lineHeight: 31,
    color: COLORS.softCharcoal,
  },
  pageSubtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 14.5,
    lineHeight: 21,
    color: COLORS.textSecondary,
  },
  boldText: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.softCharcoal,
  },
  mainCard: {
    ...CARD_STYLES.base,
    borderRadius: RADII.xxl,
    padding: 20,
    gap: 16,
  },
  preQrHero: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  qrIconBox: {
    width: 80,
    height: 80,
    borderRadius: 22,
    backgroundColor: COLORS.peachClay,
    borderWidth: 1.5,
    borderColor: COLORS.peachBorder,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.xs,
  },
  preQrTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    color: COLORS.softCharcoal,
    textAlign: 'center',
  },
  preQrSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  stepsBox: {
    ...CARD_STYLES.subtle,
    borderRadius: RADII.lg,
    padding: 14,
    gap: 10,
  },
  stepsHeading: {
    fontFamily: FONTS.displayBold,
    fontSize: 13.5,
    color: COLORS.softCharcoal,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.peachClay,
    borderWidth: 1,
    borderColor: COLORS.peachBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepBadgeText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    color: COLORS.softCharcoal,
  },
  stepText: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  actionsBlock: {
    gap: 10,
    paddingTop: 2,
  },
  generateBtn: {
    minHeight: 54,
  },
  generateBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15.5,
    color: COLORS.blushWhite,
  },
  doneBtn: {
    minHeight: 52,
  },
  primaryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: COLORS.blushWhite,
  },
  skipBtn: {
    minHeight: 46,
    borderRadius: RADII.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  skipBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  simBanner: {
    ...CARD_STYLES.peach,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderRadius: RADII.lg,
    padding: 12,
  },
  simBannerText: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
  },
  simBannerBold: {
    fontFamily: FONTS.sansBold,
    color: COLORS.softCharcoal,
  },
  pairedBanner: {
    ...CARD_STYLES.rose,
    borderRadius: RADII.lg,
    padding: 12,
    gap: 4,
  },
  pairedBannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pairedBannerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  pairedBannerText: {
    flex: 1,
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
  },
  pairedBannerSub: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.terracottaDeep,
  },
  unpairChipBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: COLORS.blushWhite,
    borderWidth: 1.5,
    borderColor: COLORS.errorBorder,
  },
  unpairChipBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.error,
  },
  qrNormalHint: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  demoBtn: {
    ...CARD_STYLES.peach,
    minHeight: 56,
    borderRadius: RADII.xl,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  demoBtnIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.blushWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoBtnTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 14,
    color: COLORS.softCharcoal,
  },
  demoBtnSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  qrSection: {
    alignItems: 'center',
    paddingVertical: 6,
    gap: 12,
  },
  qrFrame: {
    padding: 14,
    borderRadius: 22,
    backgroundColor: COLORS.blushWhite,
    borderWidth: 2,
    borderColor: COLORS.peachBorder,
    position: 'relative',
    ...SHADOWS.sm,
  },
  expiredOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(255, 245, 245, 0.96)',
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 8,
  },
  expiredTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 15,
    color: COLORS.error,
  },
  expiredRegenBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: COLORS.berryPrimary,
  },
  expiredRegenText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.blushWhite,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  countdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    borderWidth: 1.5,
  },
  countdownActive: {
    backgroundColor: COLORS.peachClay,
    borderColor: COLORS.peachBorder,
  },
  countdownExpired: {
    backgroundColor: COLORS.errorBg,
    borderColor: COLORS.errorBorder,
  },
  countdownText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
  },
  shortCodePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  shortCodeLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  shortCodeValue: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.softCharcoal,
    letterSpacing: 0.6,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  regenBtn: {
    flex: 1.3,
    minHeight: 48,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.peachClay,
    borderWidth: 1.5,
    borderColor: COLORS.peachBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  regenBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  copyLinkBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADII.lg,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  copyLinkBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.softCharcoal,
  },
  rawLinkWrap: {
    ...CARD_STYLES.subtle,
    borderRadius: RADII.lg,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  rawLinkToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rawLinkToggleText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.softCharcoal,
  },
  rawLinkText: {
    marginTop: 6,
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
});
