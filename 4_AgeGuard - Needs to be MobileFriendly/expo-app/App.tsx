import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import { ConfirmDialog } from './src/components/ConfirmDialog';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { LoadingScreen } from './src/components/LoadingScreen';
import { ToastBanner } from './src/components/ToastBanner';
import { AppProvider, useApp } from './src/context/AppContext';
import { ActivityHistoryLogScreen } from './src/screens/ActivityHistoryLogScreen';
import { ChildProfileManagementScreen } from './src/screens/ChildProfileManagementScreen';
import { ContentWarningScreen } from './src/screens/ContentWarningScreen';
import { GuardianSettingsScreen } from './src/screens/GuardianSettingsScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { ParentDashboardScreen } from './src/screens/ParentDashboardScreen';
import { ParentLoginScreen } from './src/screens/ParentLoginScreen';
import { ParentSignUpScreen } from './src/screens/ParentSignUpScreen';
import { COLORS } from './src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const ScreenRouter: React.FC = () => {
  const {
    isHydrated,
    screen,
    transitionType,
    unauthorizedPromptOpen,
    setUnauthorizedPromptOpen,
    navigate,
  } = useApp();

  const slideAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (transitionType === 'none') {
      slideAnim.setValue(0);
      opacityAnim.setValue(1);
      return;
    }
    const startOffset = transitionType === 'push' ? 28 : -28;
    slideAnim.setValue(startOffset);
    opacityAnim.setValue(0.85);
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [screen, transitionType, slideAnim, opacityAnim]);

  if (!isHydrated) {
    return <LoadingScreen message="Checking your family safety session..." />;
  }

  const renderScreen = () => {
    switch (screen) {
      case 'onboarding':
        return <OnboardingScreen />;
      case 'login':
        return <ParentLoginScreen />;
      case 'signup':
        return <ParentSignUpScreen />;
      case 'dashboard':
        return <ParentDashboardScreen />;
      case 'activity':
        return <ActivityHistoryLogScreen />;
      case 'content-warning':
        return <ContentWarningScreen />;
      case 'profiles':
        return <ChildProfileManagementScreen />;
      case 'settings':
        return <GuardianSettingsScreen />;
      default:
        return <ParentDashboardScreen />;
    }
  };

  return (
    <View style={styles.routerRoot}>
      <ToastBanner />
      <Animated.View
        style={[
          styles.screenFrame,
          {
            opacity: opacityAnim,
            transform: [{ translateX: slideAnim }],
          },
        ]}
      >
        {renderScreen()}
      </Animated.View>

      <ConfirmDialog
        isOpen={unauthorizedPromptOpen}
        title="Parent Sign-In Required"
        message="Only the parent or guardian can change this setting."
        consequenceNote="Your settings were not changed. Please sign in with your parent account or Face ID to continue."
        confirmLabel="Sign In as Parent"
        cancelLabel="Close"
        onConfirm={() => {
          setUnauthorizedPromptOpen(false);
          navigate('login', 'push');
        }}
        onCancel={() => setUnauthorizedPromptOpen(false)}
      />
    </View>
  );
};

export default function App() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return (
      <View style={styles.splashContainer}>
        <StatusBar style="light" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AppProvider>
        <ErrorBoundary>
          <ScreenRouter />
        </ErrorBoundary>
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  routerRoot: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  screenFrame: {
    flex: 1,
  },
});
