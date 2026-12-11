import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingScreen } from './components/LoadingScreen';
import { ToastBanner } from './components/ToastBanner';
import { AppProvider, useApp } from './context/AppContext';
import { ActivityHistoryLog } from './screens/ActivityHistoryLog';
import { ChildProfileManagement } from './screens/ChildProfileManagement';
import { ContentWarningScreen } from './screens/ContentWarningScreen';
import { GuardianSettings } from './screens/GuardianSettings';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { ParentDashboard } from './screens/ParentDashboard';
import { ParentLogin } from './screens/ParentLogin';
import { ParentSignUp } from './screens/ParentSignUp';

const ScreenRouter: React.FC = () => {
  const {
    isHydrated,
    screen,
    transitionType,
    unauthorizedPromptOpen,
    setUnauthorizedPromptOpen,
    navigate,
  } = useApp();

  if (!isHydrated) {
    return <LoadingScreen message="Checking your family safety session..." />;
  }

  const renderScreen = () => {
    switch (screen) {
      case 'onboarding':
        return <OnboardingScreen />;
      case 'login':
        return <ParentLogin />;
      case 'signup':
        return <ParentSignUp />;
      case 'dashboard':
        return <ParentDashboard />;
      case 'activity':
        return <ActivityHistoryLog />;
      case 'content-warning':
        return <ContentWarningScreen />;
      case 'profiles':
        return <ChildProfileManagement />;
      case 'settings':
        return <GuardianSettings />;
      default:
        return <ParentDashboard />;
    }
  };

  const getMotionProps = () => {
    if (transitionType === 'push') {
      return {
        initial: { x: '18%', opacity: 0.4 },
        animate: { x: 0, opacity: 1 },
        exit: { x: '-12%', opacity: 0 },
        transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const },
      };
    }
    if (transitionType === 'push_back') {
      return {
        initial: { x: '-18%', opacity: 0.4 },
        animate: { x: 0, opacity: 1 },
        exit: { x: '18%', opacity: 0 },
        transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const },
      };
    }
    return {
      initial: { opacity: 1 },
      animate: { opacity: 1 },
      exit: { opacity: 1 },
      transition: { duration: 0 },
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
    <AppProvider>
      <ErrorBoundary>
        <ScreenRouter />
      </ErrorBoundary>
    </AppProvider>
  );
}
