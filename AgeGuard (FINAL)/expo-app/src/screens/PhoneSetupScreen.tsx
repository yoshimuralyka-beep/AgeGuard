import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AgeGuardLogo } from '../components/AgeGuardLogo';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { MaterialIcon } from '../components/MaterialIcon';
import { useApp } from '../context/AppContext';
import {
  CARD_STYLES,
  COLORS,
  FONTS,
  RADII,
  SHADOWS,
  SPACING,
  TYPOGRAPHY,
} from '../theme';

export const PhoneSetupScreen: React.FC = () => {
  const { selectDeviceRole } = useApp();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: Math.max(insets.top, SPACING.md),
          paddingBottom: Math.max(insets.bottom, SPACING.md),
        },
      ]}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandRow}>
          <AgeGuardLogo variant="primary" layout="horizontal" size={38} />
        </View>

        <View style={styles.headerBlock}>
          <View style={styles.eyebrowPill}>
            <Text style={styles.eyebrow}>DEVICE SETUP</Text>
          </View>
          <Text style={styles.title}>Whose phone is this?</Text>
          <Text style={styles.subtitle}>
            Choose a role to open the right experience for this device.
          </Text>
        </View>

        <View style={styles.cardsStack}>
          <AnimatedPressable
            onPress={() => selectDeviceRole('parent')}
            accessibilityRole="button"
            accessibilityLabel="Parent device. Manage family safety from this phone."
            style={[styles.optionCard, styles.parentCard]}
          >
            <View style={styles.cardTopRow}>
              <View style={[styles.iconBadge, styles.parentIconBadge]}>
                <MaterialIcon
                  name="admin_panel_settings"
                  size={26}
                  color={COLORS.softCharcoal}
                />
              </View>
              <View style={styles.cardTitleCol}>
                <Text style={styles.cardTitle}>Parent</Text>
                <Text style={styles.cardLead}>Manage family safety</Text>
              </View>
              <View style={[styles.arrowCircle, styles.parentArrow]}>
                <MaterialIcon name="arrow_forward" size={19} color={COLORS.blushWhite} />
              </View>
            </View>

            <View style={styles.cardFooter}>
              <MaterialIcon name="check_circle" size={16} color={COLORS.softCharcoal} />
              <Text style={styles.cardHelper}>
                Set screen-time limits, age rules, and approve requests from this phone.
              </Text>
            </View>
          </AnimatedPressable>

          <AnimatedPressable
            onPress={() => selectDeviceRole('child')}
            accessibilityRole="button"
            accessibilityLabel="Child device. Pair with a parent's AgeGuard account."
            style={[styles.optionCard, styles.childCard]}
          >
            <View style={styles.cardTopRow}>
              <View style={[styles.iconBadge, styles.childIconBadge]}>
                <MaterialIcon
                  name="phonelink_lock"
                  size={26}
                  color={COLORS.softCharcoal}
                />
              </View>
              <View style={styles.cardTitleCol}>
                <Text style={styles.cardTitle}>Child</Text>
                <Text style={styles.cardLead}>This is my child&apos;s device</Text>
              </View>
              <View style={[styles.arrowCircle, styles.childArrow]}>
                <MaterialIcon
                  name="arrow_forward"
                  size={19}
                  color={COLORS.softCharcoal}
                />
              </View>
            </View>

            <View style={styles.cardFooter}>
              <MaterialIcon name="qr_code_scanner" size={16} color={COLORS.roseDeep} />
              <Text style={styles.cardHelper}>
                Scan a parent&apos;s QR code to preview child supervision locally.
              </Text>
            </View>
          </AnimatedPressable>
        </View>

        <View style={styles.noteBox}>
          <MaterialIcon name="info" size={17} color={COLORS.roseDeep} style={{ marginTop: 1 }} />
          <Text style={styles.noteText}>
            You can switch device roles anytime before signing in or pairing.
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
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    maxWidth: 460,
    width: '100%',
    alignSelf: 'center',
    gap: SPACING.lg,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBlock: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  eyebrowPill: {
    backgroundColor: COLORS.peachClay,
    borderWidth: 1,
    borderColor: COLORS.peachBorder,
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  eyebrow: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    letterSpacing: 1.0,
    color: COLORS.softCharcoal,
  },
  title: {
    ...TYPOGRAPHY.pageTitle,
    textAlign: 'center',
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 330,
  },
  cardsStack: {
    gap: SPACING.md,
  },
  optionCard: {
    ...CARD_STYLES.base,
    borderRadius: RADII.xl,
    padding: SPACING.lg,
    gap: 14,
  },
  parentCard: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.peachBorder,
  },
  childCard: {
    ...CARD_STYLES.peach,
    borderRadius: RADII.xl,
    padding: SPACING.lg,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconBadge: {
    width: 54,
    height: 54,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderWidth: 1,
  },
  parentIconBadge: {
    backgroundColor: COLORS.peachClay,
    borderColor: COLORS.peachBorder,
  },
  childIconBadge: {
    backgroundColor: COLORS.blushWhite,
    borderColor: COLORS.dustyRose,
  },
  cardTitleCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  cardTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 20,
    lineHeight: 26,
    color: COLORS.softCharcoal,
  },
  cardLead: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    lineHeight: 19,
    color: COLORS.roseDeep,
  },
  arrowCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    ...SHADOWS.xs,
  },
  parentArrow: {
    backgroundColor: COLORS.softCharcoal,
  },
  childArrow: {
    backgroundColor: COLORS.blushWhite,
    borderWidth: 1,
    borderColor: COLORS.dustyRose,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(74, 74, 74, 0.1)',
  },
  cardHelper: {
    ...TYPOGRAPHY.secondary,
    flex: 1,
  },
  noteBox: {
    ...CARD_STYLES.subtle,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: RADII.md,
    padding: SPACING.md,
  },
  noteText: {
    ...TYPOGRAPHY.secondary,
    flex: 1,
  },
});
