import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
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
import { BrandSplashScreen } from './src/components/BrandSplashScreen';
import { ConfirmDialog } from './src/components/ConfirmDialog';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { LoadingScreen } from './src/components/LoadingScreen';
import { ToastBanner } from './src/components/ToastBanner';
import { AppProvider, useApp } from './src/context/AppContext';
import { ActivityHistoryLogScreen } from './src/screens/ActivityHistoryLogScreen';
import { AddChildProfileScreen } from './src/screens/AddChildProfileScreen';
import { ChildDeviceSetupScreen } from './src/screens/ChildDeviceSetupScreen';
import { ChildProfileManagementScreen } from './src/screens/ChildProfileManagementScreen';
import { ContentWarningScreen } from './src/screens/ContentWarningScreen';
import { GuardianSettingsScreen } from './src/screens/GuardianSettingsScreen';
import { InitialChildPairingScreen } from './src/screens/InitialChildPairingScreen';
import { InitialChildSetupScreen } from './src/screens/InitialChildSetupScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { ParentDashboardScreen } from './src/screens/ParentDashboardScreen';
import { ParentLoginScreen } from './src/screens/ParentLoginScreen';
import { ParentSignUpScreen } from './src/screens/ParentSignUpScreen';
import { PhoneSetupScreen } from './src/screens/PhoneSetupScreen';
import { COLORS } from './src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const ScreenRouter: React.FC = () => {
  const {
    isHydrated,
    startupPhase,
    screen,
    transitionType,
    unauthorizedPromptOpen,
    setUnauthorizedPromptOpen,
    navigate,
  } = useApp();

  const [reduceMotion, setReduceMotion] = useState(false);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(enabled);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        if (active) setReduceMotion(enabled);
      }
    );
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      slideAnim.setValue(0);
      opacityAnim.setValue(1);
      return;
    }
    if (transitionType === 'none') {
      slideAnim.setValue(0);
      opacityAnim.setValue(0.76);
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 170,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      return;
    }
    const startOffset = transitionType === 'push' ? 22 : -22;
    slideAnim.setValue(startOffset);
    opacityAnim.setValue(0.84);
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 185,
        useNativeDriver: true,
      }),
    ]).start();
  }, [screen, startupPhase, isHydrated, transitionType, reduceMotion, slideAnim, opacityAnim]);

  if (!isHydrated || startupPhase === 'loading') {
    return (
      <Animated.View style={[styles.screenFrame, styles.loadingBg, { opacity: opacityAnim }]}>
        <StatusBar style="dark" />
        <LoadingScreen />
      </Animated.View>
    );
  }

  if (startupPhase === 'splash') {
    return (
      <Animated.View style={[styles.screenFrame, styles.splashContainer, { opacity: opacityAnim }]}>
        <StatusBar style="light" />
        <BrandSplashScreen />
      </Animated.View>
    );
  }

  const renderScreen = () => {
    switch (screen) {
      case 'phone-setup':
        return <PhoneSetupScreen />;
      case 'child-setup':
        return <ChildDeviceSetupScreen />;
      case 'onboarding':
        return <OnboardingScreen />;
      case 'login':
        return <ParentLoginScreen />;
      case 'signup':
        return <ParentSignUpScreen />;
      case 'initial-child-setup':
        return <InitialChildSetupScreen />;
      case 'initial-child-pairing':
        return <InitialChildPairingScreen />;
      case 'dashboard':
        return <ParentDashboardScreen />;
      case 'activity':
        return <ActivityHistoryLogScreen />;
      case 'content-warning':
        return <ContentWarningScreen />;
      case 'profiles':
        return <ChildProfileManagementScreen />;
      case 'add-child':
        return <AddChildProfileScreen />;
      case 'settings':
        return <GuardianSettingsScreen />;
      default:
        return <ParentDashboardScreen />;
    }
  };

  const hasDarkHeader = screen !== 'phone-setup' && screen !== 'onboarding';

  return (
    <View style={styles.routerRoot}>
      <StatusBar style={hasDarkHeader ? 'light' : 'dark'} />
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
  loadingBg: {
    backgroundColor: COLORS.background,
  },
  routerRoot: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  screenFrame: {
    flex: 1,
  },
});
