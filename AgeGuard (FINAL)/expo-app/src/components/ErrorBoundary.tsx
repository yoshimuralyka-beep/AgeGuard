import React, { Component, ErrorInfo, ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BUTTON_STYLES, CARD_STYLES, COLORS, FONTS } from '../theme';
import { MaterialIcon } from './MaterialIcon';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('AgeGuard ErrorBoundary caught an error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <View style={styles.root}>
          <View style={styles.card}>
            <View style={styles.iconCircle}>
              <MaterialIcon name="error_outline" size={32} color={COLORS.terracottaDeep} />
            </View>
            <Text style={styles.title}>Something went wrong</Text>
            <Text style={styles.message}>
              AgeGuard ran into a small hiccup displaying this screen. Your family safety rules are
              still active.
            </Text>
            {Boolean(this.state.errorMessage) && (
              <Text style={styles.detail}>{this.state.errorMessage}</Text>
            )}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={this.handleReset}
              style={styles.button}
            >
              <MaterialIcon name="refresh" size={18} color={COLORS.blushWhite} />
              <Text style={styles.buttonText}>Return to Family Home</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    ...CARD_STYLES.base,
    padding: 24,
    alignItems: 'center',
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 22,
    backgroundColor: COLORS.peachClay,
    borderWidth: 1.5,
    borderColor: COLORS.peachBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 21,
    color: COLORS.softCharcoal,
    textAlign: 'center',
  },
  message: {
    fontFamily: FONTS.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 8,
  },
  detail: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.outline,
    textAlign: 'center',
    marginTop: 8,
  },
  button: {
    marginTop: 20,
    width: '100%',
    ...BUTTON_STYLES.primary,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
  },
  buttonText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: COLORS.blushWhite,
  },
});
