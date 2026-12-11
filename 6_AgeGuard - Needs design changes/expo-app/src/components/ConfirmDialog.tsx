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
    backgroundColor: 'rgba(56, 42, 69, 0.56)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
    gap: 14,
    ...SHADOWS.xl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconWrapDanger: {
    backgroundColor: COLORS.errorBg,
  },
  iconWrapSafe: {
    backgroundColor: COLORS.primarySoft,
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    lineHeight: 22,
    color: COLORS.onSurface,
  },
  message: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.onSurfaceVariant,
    marginTop: 5,
  },
  consequenceBox: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.surfaceContainer,
  },
  consequenceText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.onSurface,
  },
  irreversibleBox: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  irreversibleText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    lineHeight: 18,
    color: '#5D1D1A',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 4,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  cancelBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.onSurface,
  },
  confirmBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  confirmBtnPrimary: {
    backgroundColor: COLORS.primary,
  },
  confirmBtnDanger: {
    backgroundColor: COLORS.error,
  },
  confirmBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: '#F8F5F0',
  },
});
