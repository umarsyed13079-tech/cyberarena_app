import { useEffect, useState } from 'react';
import { AuthPanel } from './AuthPanel';
import type { AuthResult } from '../types';
import type { LoginPayload, RegisterPayload } from '../hooks/useCyberArenaState';

interface LoginModalProps {
  open: boolean;
  initialMode?: 'login' | 'signup';
  hasGuestProgress: boolean;
  localAccountsCount: number;
  isSupabaseMode?: boolean;
  supabaseConfigError?: string | null;
  isPasswordRecovery?: boolean;
  authErrorBanner?: string | null;
  onClearAuthErrorBanner?: () => void;
  onResendConfirmation?: (email: string) => Promise<AuthResult>;
  onClose: () => void;
  onLogin: (payload: LoginPayload) => Promise<AuthResult>;
  onRegister: (payload: RegisterPayload) => Promise<AuthResult>;
  onResetPassword: (payload: {
    identifier: string;
    recoveryCode: string;
    newPassword: string;
  }) => Promise<AuthResult>;
  onRequestPasswordReset?: (email: string) => Promise<AuthResult>;
  onUpdateRecoveredPassword?: (newPassword: string) => Promise<AuthResult>;
  onClearPasswordRecovery?: () => void;
  onDemoLogin: () => void;
}

export function LoginModal({
  open,
  initialMode = 'login',
  hasGuestProgress,
  localAccountsCount,
  isSupabaseMode = false,
  supabaseConfigError = null,
  isPasswordRecovery = false,
  authErrorBanner = null,
  onClearAuthErrorBanner,
  onResendConfirmation,
  onClose,
  onLogin,
  onRegister,
  onResetPassword,
  onRequestPasswordReset,
  onUpdateRecoveredPassword,
  onClearPasswordRecovery,
  onDemoLogin,
}: LoginModalProps) {
  const [showingRecovery, setShowingRecovery] = useState(false);

  useEffect(() => {
    if (!open) {
      setShowingRecovery(false);
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !showingRecovery) onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose, showingRecovery]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="CyberArena authentication"
      onClick={() => {
        if (!showingRecovery) onClose();
      }}
    >
      <div
        className="w-full max-w-4xl my-auto"
        onClick={(event) => event.stopPropagation()}
      >
        <AuthPanel
          initialMode={initialMode}
          hasGuestProgress={hasGuestProgress}
          localAccountsCount={localAccountsCount}
          isSupabaseMode={isSupabaseMode}
          supabaseConfigError={supabaseConfigError}
          isPasswordRecovery={isPasswordRecovery}
          authErrorBanner={authErrorBanner}
          onClearAuthErrorBanner={onClearAuthErrorBanner}
          onResendConfirmation={onResendConfirmation}
          showCloseButton
          onClose={onClose}
          onSuccess={onClose}
          onLogin={onLogin}
          onRegister={onRegister}
          onResetPassword={onResetPassword}
          onRequestPasswordReset={onRequestPasswordReset}
          onUpdateRecoveredPassword={onUpdateRecoveredPassword}
          onClearPasswordRecovery={onClearPasswordRecovery}
          onDemoLogin={onDemoLogin}
          onRecoveryVisibilityChange={setShowingRecovery}
        />
      </div>
    </div>
  );
}
