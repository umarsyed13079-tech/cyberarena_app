import { ArrowLeft } from 'lucide-react';
import { AuthPanel } from './AuthPanel';
import type { AuthResult } from '../types';
import type { LoginPayload, RegisterPayload } from '../hooks/useCyberArenaState';

interface LoginPageProps {
  hasGuestProgress: boolean;
  localAccountsCount: number;
  isSupabaseMode?: boolean;
  supabaseConfigError?: string | null;
  isPasswordRecovery?: boolean;
  authErrorBanner?: string | null;
  onClearAuthErrorBanner?: () => void;
  onResendConfirmation?: (email: string) => Promise<AuthResult>;
  onBackHome: () => void;
  onAuthenticated: () => void;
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

export function LoginPage({
  hasGuestProgress,
  localAccountsCount,
  isSupabaseMode = false,
  supabaseConfigError = null,
  isPasswordRecovery = false,
  authErrorBanner = null,
  onClearAuthErrorBanner,
  onResendConfirmation,
  onBackHome,
  onAuthenticated,
  onLogin,
  onRegister,
  onResetPassword,
  onRequestPasswordReset,
  onUpdateRecoveredPassword,
  onClearPasswordRecovery,
  onDemoLogin,
}: LoginPageProps) {
  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-[#111111] overflow-hidden">
      <div className="arena-grid-bg absolute inset-0 pointer-events-none" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-80 w-[40rem] rounded-full bg-[#34D399]/8 hidden"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-5xl px-5 sm:px-8 py-10 sm:py-16">
        <button
          type="button"
          onClick={onBackHome}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#A8A29E] hover:text-[#34D399] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to CyberArena</span>
        </button>

        <AuthPanel
          hasGuestProgress={hasGuestProgress}
          localAccountsCount={localAccountsCount}
          isSupabaseMode={isSupabaseMode}
          supabaseConfigError={supabaseConfigError}
          isPasswordRecovery={isPasswordRecovery}
          authErrorBanner={authErrorBanner}
          onClearAuthErrorBanner={onClearAuthErrorBanner}
          onResendConfirmation={onResendConfirmation}
          onSuccess={onAuthenticated}
          onLogin={onLogin}
          onRegister={onRegister}
          onResetPassword={onResetPassword}
          onRequestPasswordReset={onRequestPasswordReset}
          onUpdateRecoveredPassword={onUpdateRecoveredPassword}
          onClearPasswordRecovery={onClearPasswordRecovery}
          onDemoLogin={onDemoLogin}
        />
      </div>
    </div>
  );
}
