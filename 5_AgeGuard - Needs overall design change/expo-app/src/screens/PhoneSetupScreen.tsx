import React from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ASSETS } from '../assets';
import { MaterialIcon } from '../components/MaterialIcon';
import { useApp } from '../context/AppContext';
import { COLORS, FONTS, RADII, SHADOWS, SPACING } from '../theme';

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
          <View style={styles.logoWrap}>
            <Image source={ASSETS.logo} style={styles.logo} resizeMode="cover" />
          </View>
          <Text style={styles.brandTitle}>AgeGuard</Text>
        </View>

        {/* Heading */}
        <View style={styles.headerBlock}>
          <Text style={styles.eyebrow}>DEVICE SETUP</Text>
          <Text style={styles.title}>Whose phone is this?</Text>
          <Text style={styles.subtitle}>
            Choose how this phone will be used so we can open the right setup experience.
          </Text>
        </View>

        {/* Option Cards */}
        <View style={styles.cardsStack}>
          {/* Option 1: Parent */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => selectDeviceRole('parent')}
            accessibilityRole="button"
            accessibilityLabel="Parent. I'd like to monitor from this device."
            style={[styles.optionCard, styles.parentCard]}
          >
            <View style={styles.cardTopRow}>
              <View style={[styles.iconBadge, styles.parentIconBadge]}>
                <MaterialIcon
                  name="admin_panel_settings"
                  size={28}
                  color={COLORS.primary}
                />
              </View>
              <View style={styles.cardTitleCol}>
                <Text style={styles.cardTitle}>Parent</Text>
                <Text style={styles.cardLead}>I&apos;d like to monitor from this device.</Text>
              </View>
              <View style={styles.arrowCircle}>
                <MaterialIcon name="arrow_forward" size={20} color={COLORS.primary} />
              </View>
            </View>

            <View style={styles.cardFooter}>
              <MaterialIcon name="check_circle" size={16} color={COLORS.secondaryDeep} />
              <Text style={styles.cardHelper}>
                Create a parent account, add child profiles, and manage family safety rules.
              </Text>
            </View>
          </TouchableOpacity>

          {/* Option 2: Child */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => selectDeviceRole('child')}
            accessibilityRole="button"
            accessibilityLabel="Child. I'd like to supervise this device."
            style={[styles.optionCard, styles.childCard]}
          >
            <View style={styles.cardTopRow}>
              <View style={[styles.iconBadge, styles.childIconBadge]}>
                <MaterialIcon
                  name="phonelink_lock"
                  size={28}
                  color={COLORS.secondaryDeep}
                />
              </View>
              <View style={styles.cardTitleCol}>
                <Text style={styles.cardTitle}>Child</Text>
                <Text style={styles.cardLead}>I&apos;d like to supervise this device.</Text>
              </View>
              <View style={styles.arrowCircle}>
                <MaterialIcon
                  name="arrow_forward"
                  size={20}
                  color={COLORS.secondaryDeep}
                />
              </View>
            </View>

            <View style={styles.cardFooter}>
              <MaterialIcon name="qr_code_scanner" size={16} color={COLORS.primary} />
              <Text style={styles.cardHelper}>
                Pair this phone with your parent&apos;s AgeGuard account using a pairing QR code.
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Reassurance Note */}
        <View style={styles.noteBox}>
          <MaterialIcon name="info" size={18} color={COLORS.primary} style={{ marginTop: 1 }} />
          <Text style={styles.noteText}>
            Selected the wrong option? You can always go back and switch before pairing or signing
            in. Child devices cannot access parent settings.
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
    paddingHorizontal: SPACING.xl + 2,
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
    gap: 10,
  },
  logoWrap: {
    width: 40,
    height: 40,
    borderRadius: RADII.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    ...SHADOWS.xs,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  brandTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 20,
    color: COLORS.primary,
  },
  headerBlock: {
    alignItems: 'center',
    gap: 8,
  },
  eyebrow: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    letterSpacing: 1,
    color: COLORS.secondaryDeep,
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 26,
    lineHeight: 32,
    color: COLORS.textPrimary,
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
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: SPACING.xl,
    borderWidth: 1.5,
    gap: 14,
    ...SHADOWS.sm,
  },
  parentCard: {
    borderColor: COLORS.primaryFixed,
  },
  childCard: {
    borderColor: COLORS.teal200,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: RADII.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  parentIconBadge: {
    backgroundColor: COLORS.primarySoft,
  },
  childIconBadge: {
    backgroundColor: COLORS.teal50,
  },
  cardTitleCol: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  cardTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 19,
    lineHeight: 24,
    color: COLORS.textPrimary,
  },
  cardLead: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.primary,
  },
  arrowCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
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
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADII.md,
    padding: SPACING.md + 2,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  noteText: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
});
