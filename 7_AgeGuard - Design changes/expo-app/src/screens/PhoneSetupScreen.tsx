import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AgeGuardLogo } from '../components/AgeGuardLogo';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { MaterialIcon } from '../components/MaterialIcon';
import { useApp } from '../context/AppContext';
import { CARD_STYLES, COLORS, FONTS, RADII, SHADOWS, SPACING } from '../theme';

export const PhoneSetupScreen: React.FC = () => {
  const { selectDeviceRole } = useApp();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: Math.max(insets.top, 16),
          paddingBottom: Math.max(insets.bottom, 20),
        },
      ]}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Brand Row */}
        <View style={styles.brandRow}>
          <AgeGuardLogo variant="primary" layout="horizontal" size={40} />
        </View>

        {/* Heading */}
        <View style={styles.headerBlock}>
          <View style={styles.eyebrowPill}>
            <Text style={styles.eyebrow}>DEVICE SETUP</Text>
          </View>
          <Text style={styles.title}>Whose phone is this?</Text>
          <Text style={styles.subtitle}>
            Choose a role to open the right setup experience.
          </Text>
        </View>

        {/* Option Cards */}
        <View style={styles.cardsStack}>
          {/* Option 1: Parent */}
          <AnimatedPressable
            onPress={() => selectDeviceRole('parent')}
            accessibilityLabel="Parent. I'd like to monitor from this device."
            style={[styles.optionCard, styles.parentCard]}
          >
            <View style={styles.cardTopRow}>
              <View style={[styles.iconBadge, styles.parentIconBadge]}>
                <MaterialIcon
                  name="admin_panel_settings"
                  size={28}
                  color={COLORS.softCharcoal}
                />
              </View>
              <View style={styles.cardTitleCol}>
                <Text style={styles.cardTitle}>Parent</Text>
                <Text style={styles.cardLead}>I&apos;d like to monitor from this device.</Text>
              </View>
              <View style={[styles.arrowCircle, styles.parentArrow]}>
                <MaterialIcon name="arrow_forward" size={20} color={COLORS.blushWhite} />
              </View>
            </View>

            <View style={styles.cardFooter}>
              <MaterialIcon name="check_circle" size={16} color={COLORS.softCharcoal} />
              <Text style={styles.cardHelper}>
                Manage child profiles, screen time limits, and family safety rules.
              </Text>
            </View>
          </AnimatedPressable>

          {/* Option 2: Child */}
          <AnimatedPressable
            onPress={() => selectDeviceRole('child')}
            accessibilityLabel="Child. I'd like to supervise this device."
            style={[styles.optionCard, styles.childCard]}
          >
            <View style={styles.cardTopRow}>
              <View style={[styles.iconBadge, styles.childIconBadge]}>
                <MaterialIcon
                  name="phonelink_lock"
                  size={28}
                  color={COLORS.softCharcoal}
                />
              </View>
              <View style={styles.cardTitleCol}>
                <Text style={styles.cardTitle}>Child</Text>
                <Text style={styles.cardLead}>
                  I&apos;d like to supervise this device.
                </Text>
              </View>
              <View style={[styles.arrowCircle, styles.childArrow]}>
                <MaterialIcon
                  name="arrow_forward"
                  size={20}
                  color={COLORS.softCharcoal}
                />
              </View>
            </View>

            <View style={styles.cardFooter}>
              <MaterialIcon name="qr_code_scanner" size={16} color={COLORS.terracottaDeep} />
              <Text style={styles.cardHelper}>
                Pair with a parent&apos;s AgeGuard account using a QR code.
              </Text>
            </View>
          </AnimatedPressable>
        </View>

        {/* Reassurance Note */}
        <View style={styles.noteBox}>
          <MaterialIcon name="info" size={18} color={COLORS.terracottaDeep} style={{ marginTop: 1 }} />
          <Text style={styles.noteText}>
            You can switch roles anytime before signing in or pairing.
          </Text>
        </View>
      </ScrollView>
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
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.xl,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
    gap: SPACING.xxl,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBlock: {
    alignItems: 'center',
    gap: 10,
  },
  eyebrowPill: {
    backgroundColor: COLORS.peachClay,
    borderWidth: 1.5,
    borderColor: COLORS.peachBorder,
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    paddingVertical: 5,
    ...SHADOWS.xs,
  },
  eyebrow: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    letterSpacing: 1.1,
    color: COLORS.softCharcoal,
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 28,
    lineHeight: 34,
    color: COLORS.softCharcoal,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 340,
  },
  cardsStack: {
    gap: SPACING.lg,
  },
  optionCard: {
    ...CARD_STYLES.base,
    borderRadius: RADII.xxl,
    padding: SPACING.xl,
    gap: 14,
  },
  parentCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.peachBorder,
  },
  childCard: {
    backgroundColor: COLORS.peachClay,
    borderColor: COLORS.dustyRose,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconBadge: {
    width: 58,
    height: 58,
    borderRadius: RADII.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderWidth: 1.5,
  },
  parentIconBadge: {
    backgroundColor: COLORS.peachClay,
    borderColor: COLORS.peachBorder,
  },
  childIconBadge: {
    backgroundColor: COLORS.dustyRoseSoft,
    borderColor: COLORS.dustyRose,
  },
  cardTitleCol: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  cardTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 21,
    lineHeight: 26,
    color: COLORS.softCharcoal,
  },
  cardLead: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.terracottaDeep,
  },
  arrowCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    ...SHADOWS.xs,
  },
  parentArrow: {
    backgroundColor: COLORS.softCharcoal,
  },
  childArrow: {
    backgroundColor: COLORS.dustyRose,
    borderWidth: 1.5,
    borderColor: COLORS.blushWhite,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  cardHelper: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  noteBox: {
    ...CARD_STYLES.subtle,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: RADII.lg,
    padding: SPACING.md + 2,
  },
  noteText: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
});
