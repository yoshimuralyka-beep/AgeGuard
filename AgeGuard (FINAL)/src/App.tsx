import React from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { BrandSplashScreen } from './components/BrandSplashScreen';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingScreen } from './components/LoadingScreen';
import { ToastBanner } from './components/ToastBanner';
import { AppProvider, useApp } from './context/AppContext';
import { ActivityHistoryLog } from './screens/ActivityHistoryLog';
import { AddChildProfile } from './screens/AddChildProfile';
import { ChildDeviceSetupScreen } from './screens/ChildDeviceSetupScreen';
import { ChildProfileManagement } from './screens/ChildProfileManagement';
import { ContentWarningScreen } from './screens/ContentWarningScreen';
import { GuardianSettings } from './screens/GuardianSettings';
import { InitialChildPairing } from './screens/InitialChildPairing';
import { InitialChildSetup } from './screens/InitialChildSetup';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { ParentDashboard } from './screens/ParentDashboard';
import { ParentLogin } from './screens/ParentLogin';
import { ParentSignUp } from './screens/ParentSignUp';
import { PhoneSetupScreen } from './screens/PhoneSetupScreen';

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

  if (!isHydrated || startupPhase === 'loading' || startupPhase === 'splash') {
    const phaseKey =
      !isHydrated || startupPhase === 'loading' ? 'startup-loading' : 'startup-splash';
    return (
      <div
        className={`relative w-full h-dvh overflow-hidden transition-colors duration-200 ${
          phaseKey === 'startup-loading' ? 'bg-[#FFF4F8]' : 'bg-[#FFF4F8]'
        }`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={phaseKey}
            initial={{ opacity: 0.72 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="w-full h-full"
          >
            {phaseKey === 'startup-loading' ? <LoadingScreen /> : <BrandSplashScreen />}
          </motion.div>
        </AnimatePresence>
      </div>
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
        return <ParentLogin />;
      case 'signup':
        return <ParentSignUp />;
      case 'initial-child-setup':
        return <InitialChildSetup />;
      case 'initial-child-pairing':
        return <InitialChildPairing />;
      case 'dashboard':
        return <ParentDashboard />;
      case 'activity':
        return <ActivityHistoryLog />;
      case 'content-warning':
        return <ContentWarningScreen />;
      case 'profiles':
        return <ChildProfileManagement />;
      case 'add-child':
        return <AddChildProfile />;
      case 'settings':
        return <GuardianSettings />;
      default:
        return <ParentDashboard />;
    }
  };

  const getMotionProps = () => {
    if (transitionType === 'push') {
      return {
        initial: { x: '16%', opacity: 0.45 },
        animate: { x: 0, opacity: 1 },
        exit: { x: '-10%', opacity: 0 },
        transition: { duration: 0.21, ease: [0.16, 1, 0.3, 1] as const },
      };
    }
    if (transitionType === 'push_back') {
      return {
        initial: { x: '-16%', opacity: 0.45 },
        animate: { x: 0, opacity: 1 },
        exit: { x: '16%', opacity: 0 },
        transition: { duration: 0.21, ease: [0.16, 1, 0.3, 1] as const },
      };
    }
    return {
      initial: { opacity: 0.72 },
      animate: { opacity: 1 },
      exit: { opacity: 0.85 },
      transition: { duration: 0.17, ease: 'easeOut' as const },
    };
  };

  const motionProps = getMotionProps();

  return (
    <div className="relative w-full h-dvh overflow-hidden bg-background">
      <ToastBanner />
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={screen}
          initial={motionProps.initial}
          animate={motionProps.animate}
          exit={motionProps.exit}
          transition={motionProps.transition}
          className="w-full h-full overflow-hidden flex flex-col"
        >
          {renderScreen()}
        </motion.div>
      </AnimatePresence>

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
    </div>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <ErrorBoundary>
          <ScreenRouter />
        </ErrorBoundary>
      </AppProvider>
    </MotionConfig>
  );
}
