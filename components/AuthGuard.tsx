import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../services/gmailService';
import { GlobalAuthOnboarding } from './GlobalAuthOnboarding';
import { motion, AnimatePresence } from 'motion/react';

interface AuthGuardProps {
  isRealUserAuthenticated: boolean;
  children: React.ReactNode;
  onSuccess?: () => void;
}

/**
 * AuthGuard Reactive Section Wrapper
 * Monitors Firebase auth state reactively and wraps sensitive application sections.
 * Displays GlobalAuthOnboarding with smooth transition animations if authentication is missing or revoked.
 */
export const AuthGuard: React.FC<AuthGuardProps> = ({
  isRealUserAuthenticated,
  children,
  onSuccess,
}) => {
  const [firebaseAuthenticated, setFirebaseAuthenticated] = useState<boolean>(() => {
    return isRealUserAuthenticated || !!auth.currentUser;
  });

  // Reactive subscription to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseAuthenticated(!!user);
    });
    return () => unsubscribe();
  }, []);

  // Sync with prop state as well
  const isAuthenticated = isRealUserAuthenticated || firebaseAuthenticated;

  return (
    <AnimatePresence mode="wait">
      {isAuthenticated ? (
        <motion.div
          key="authenticated-content"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="w-full h-full"
        >
          {children}
        </motion.div>
      ) : (
        <motion.div
          key="unauthenticated-onboarding"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="w-full h-full"
        >
          <GlobalAuthOnboarding onSuccess={onSuccess} />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/**
 * Higher-Order Component (HOC): withAuthGuard
 * Reactive HOC wrapping components to enforce authenticated status.
 */
export function withAuthGuard<P extends object>(
  WrappedComponent: React.ComponentType<P>
) {
  const ComponentWithGuard: React.FC<
    P & { isRealUserAuthenticated: boolean; onAuthSuccess?: () => void }
  > = (props) => {
    const { isRealUserAuthenticated, onAuthSuccess, ...restProps } = props;

    return (
      <AuthGuard
        isRealUserAuthenticated={isRealUserAuthenticated}
        onSuccess={onAuthSuccess}
      >
        <WrappedComponent {...(restProps as P)} />
      </AuthGuard>
    );
  };

  ComponentWithGuard.displayName = `WithAuthGuard(${
    WrappedComponent.displayName || WrappedComponent.name || 'Component'
  })`;

  return ComponentWithGuard;
}

