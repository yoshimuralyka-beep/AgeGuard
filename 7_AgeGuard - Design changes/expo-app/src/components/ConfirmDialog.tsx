import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS, SHADOWS } from '../theme';
import { MaterialIcon } from './MaterialIcon';

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  consequenceNote?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  irreversibleWarning?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  consequenceNote,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  irreversibleWarning,
  onConfirm,
  onCancel,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable
          style={[
            styles.card,
            { marginBottom: Math.max(insets.bottom, 16) },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.headerRow}>
            <View
              style={[
                styles.iconWrap,
                destructive ? styles.iconWrapDanger : styles.iconWrapSafe,
              ]}
            >
              <MaterialIcon
                name={destructive ? 'warning' : 'help'}
                size={24}
                filled
                color={destructive ? COLORS.errorDeep : COLORS.primary}
              />
            </View>
            <View style={styles.headerTextWrap}>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.message}>{message}</Text>
            </View>
          </View>

          {Boolean(consequenceNote) && (
            <View style={styles.consequenceBox}>
              <Text style={styles.consequenceText}>{consequenceNote}</Text>
            </View>
          )}

          {Boolean(irreversibleWarning) && (
            <View style={styles.irreversibleBox}>
              <MaterialIcon
                name="error_outline"
                size={18}
                color={COLORS.errorDeep}
                style={{ marginTop: 1 }}
              />
              <Text style={styles.irreversibleText}>{irreversibleWarning}</Text>
            </View>
          )}

          <View style={styles.actionsRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onCancel}
              style={styles.cancelBtn}
            >
              <Text style={styles.cancelBtnText}>{cancelLabel}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onConfirm}
              style={[
                styles.confirmBtn,
                destructive ? styles.confirmBtnDanger : styles.confirmBtnPrimary,
              ]}
            >
              <Text style={styles.confirmBtnText}>{confirmLabel}</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(74, 74, 74, 0.42)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.blushWhite,
    borderRadius: 24,
    padding: 20,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 3,
    borderTopColor: '#FFFFFF',
    borderLeftColor: '#FFFFFF',
    borderRightColor: '#EED3CE',
    borderBottomColor: '#E2B4BD',
    gap: 16,
    ...SHADOWS.xl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  iconWrapDanger: {
    backgroundColor: COLORS.errorBg,
  },
  iconWrapSafe: {
    backgroundColor: COLORS.peachClay,
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 19,
    lineHeight: 24,
    color: COLORS.softCharcoal,
  },
  message: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    lineHeight: 19,
    color: COLORS.textSecondary,
    marginTop: 5,
  },
  consequenceBox: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  consequenceText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.softCharcoal,
  },
  irreversibleBox: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1.5,
    borderColor: COLORS.dustyRose,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  irreversibleText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    lineHeight: 19,
    color: '#66333D',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 4,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: COLORS.peachClay,
    borderTopWidth: 1.5,
    borderBottomWidth: 2,
    borderTopColor: '#FFF8F7',
    borderBottomColor: '#DFAFA9',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  cancelBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.softCharcoal,
  },
  confirmBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    borderTopWidth: 1.5,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  confirmBtnPrimary: {
    backgroundColor: COLORS.softCharcoal,
    borderTopColor: '#666666',
    borderBottomColor: '#2E2E2E',
  },
  confirmBtnDanger: {
    backgroundColor: COLORS.error,
    borderTopColor: '#9B5866',
    borderBottomColor: '#5B2B35',
  },
  confirmBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.blushWhite,
  },
});
