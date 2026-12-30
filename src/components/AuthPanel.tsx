import { useEffect, useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wand2,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';
import type { AuthResult, CourseTopic } from '../types';
import type { LoginPayload, RegisterPayload } from '../hooks/useCyberArenaState';
import {
  FOCUS_TRACK_OPTIONS,
  deriveDefaultUsername,
  evaluatePasswordStrength,
  generateStrongPassword,
  validateEmailField,
  validateNameField,
  validateUsernameField,
} from '../utils/localAuth';

type AuthMode = 'login' | 'signup' | 'reset' | 'recovery';

interface AuthPanelProps {
  initialMode?: 'login' | 'signup';
  hasGuestProgress: boolean;
  localAccountsCount: number;
  isSupabaseMode?: boolean;
  supabaseConfigError?: string | null;
  isPasswordRecovery?: boolean;
  authErrorBanner?: string | null;
  onClearAuthErrorBanner?: () => void;
  onResendConfirmation?: (email: string) => Promise<AuthResult>;
  showCloseButton?: boolean;
  onClose?: () => void;
  onSuccess: () => void;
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
  onRecoveryVisibilityChange?: (visible: boolean) => void;
}

export function AuthPanel({
  initialMode = 'login',
  hasGuestProgress,
  localAccountsCount: _localAccountsCount,
  isSupabaseMode = false,
  supabaseConfigError = null,
  isPasswordRecovery = false,
  authErrorBanner = null,
  onClearAuthErrorBanner,
  onResendConfirmation,
  showCloseButton = false,
  onClose,
  onSuccess,
  onLogin,
  onRegister,
  onResetPassword,
  onRequestPasswordReset,
  onUpdateRecoveredPassword,
  onClearPasswordRecovery,
  onDemoLogin,
  onRecoveryVisibilityChange,
}: AuthPanelProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [capsLockOn, setCapsLockOn] = useState(false);

  // Sign in fields
  const [identifier, setIdentifier] = useState('');
  const [identifierTouched, setIdentifierTouched] = useState(false);
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [needsEmailResend, setNeedsEmailResend] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);

  // Sign up fields
  const [fullName, setFullName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [username, setUsername] = useState('');
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [focusTrack, setFocusTrack] = useState<CourseTopic>('networking');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [copiedGenerated, setCopiedGenerated] = useState(false);
  const [importGuestProgress, setImportGuestProgress] = useState(hasGuestProgress);

  // Reset fields
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  // One-time recovery display
  const [issuedRecoveryCode, setIssuedRecoveryCode] = useState<string | null>(null);
  const [recoveryContext, setRecoveryContext] = useState<'signup' | 'reset'>('signup');
  const [copiedCode, setCopiedCode] = useState(false);
  const [acknowledgedCode, setAcknowledgedCode] = useState(false);

  useEffect(() => {
    setImportGuestProgress(hasGuestProgress);
  }, [hasGuestProgress]);

  useEffect(() => {
    onRecoveryVisibilityChange?.(mode === 'recovery');
  }, [mode, onRecoveryVisibilityChange]);

  // Automatically switch into password update mode when coming from a Supabase reset email link
  useEffect(() => {
    if (isSupabaseMode && isPasswordRecovery) {
      setMode('reset');
      setError(null);
      setNotice('Reset link verified. Choose a new strong password for your account.');
    }
  }, [isSupabaseMode, isPasswordRecovery]);

  // Real-time field validations (always cloud Supabase mode; never check localStorage accounts)
  const identifierValidation = useMemo(
    () => validateEmailField(identifier, { checkDuplicate: false }),
    [identifier],
  );
  const nameValidation = useMemo(() => validateNameField(fullName), [fullName]);
  const usernameValidation = useMemo(
    () => validateUsernameField(username, { checkAvailability: false }),
    [username],
  );
  const emailValidation = useMemo(
    () => validateEmailField(email, { checkDuplicate: false }),
    [email],
  );

  const signupStrength = useMemo(
    () =>
      evaluatePasswordStrength(signupPassword, {
        name: fullName,
        username,
        email,
      }),
    [signupPassword, fullName, username, email],
  );

  const resetStrength = useMemo(
    () =>
      evaluatePasswordStrength(newPassword, {
        username: resetIdentifier.includes('@') ? undefined : resetIdentifier,
        email: resetIdentifier.includes('@') ? resetIdentifier : undefined,
      }),
    [newPassword, resetIdentifier],
  );

  const passwordsMatch =
    confirmPassword.length === 0 ? null : signupPassword === confirmPassword;
  const loginPasswordHasEdgeSpace =
    loginPassword.length > 0 && /^\s|\s$/.test(loginPassword);

  const handleCapsLockCheck = (event: KeyboardEvent<HTMLInputElement>) => {
    setCapsLockOn(event.getModifierState('CapsLock'));
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setNotice(null);
    setCapsLockOn(false);
  };

  const handleNameChange = (value: string) => {
    setFullName(value);
    setNameTouched(true);
    if (!usernameTouched) {
      setUsername(value.trim().length >= 2 ? deriveDefaultUsername(value, email) : '');
    }
    if (error) setError(null);
  };

  const handleGeneratePassword = async (target: 'signup' | 'reset') => {
    const generated = generateStrongPassword(16);
    if (target === 'signup') {
      setSignupPassword(generated);
      setConfirmPassword(generated);
      setShowSignupPassword(true);
    } else {
      setNewPassword(generated);
      setShowNewPassword(true);
    }
    setError(null);
    try {
      await navigator.clipboard.writeText(generated);
      setCopiedGenerated(true);
      window.setTimeout(() => setCopiedGenerated(false), 2200);
    } catch {
      setCopiedGenerated(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!onResendConfirmation || resendBusy) return;
    const targetEmail = identifier.trim().toLowerCase();
    if (!targetEmail) {
      setError('Enter your email address above first so we can resend your confirmation link.');
      return;
    }
    setResendBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await onResendConfirmation(targetEmail);
      if (!result.ok) {
        setError(result.error ?? 'Could not resend confirmation email.');
        return;
      }
      setNeedsEmailResend(false);
      setNotice(
        result.message ??
          `If an unconfirmed account exists for ${targetEmail}, a fresh confirmation link has been sent.`,
      );
    } finally {
      setResendBusy(false);
    }
  };

  const handleLoginSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIdentifierTouched(true);
    if (busy) return;
    setError(null);
    setNotice(null);
    setNeedsEmailResend(false);
    onClearAuthErrorBanner?.();
    setBusy(true);

    try {
      const result = await onLogin({
        identifier,
        password: loginPassword,
        rememberMe,
      });
      if (!result.ok) {
        setError(result.error ?? 'Sign in failed.');
        if (result.requiresEmailConfirmation) {
          setNeedsEmailResend(true);
        }
        return;
      }
      setLoginPassword('');
      onSuccess();
    } finally {
      setBusy(false);
    }
  };

  const handleSignupSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setNameTouched(true);
    setUsernameTouched(true);
    setEmailTouched(true);
    if (busy) return;
    setError(null);
    setNotice(null);

    if (!nameValidation.valid) {
      setError(nameValidation.message ?? 'Please enter a valid full name.');
      return;
    }
    if (!usernameValidation.valid) {
      setError(usernameValidation.message ?? 'Please choose a valid username.');
      return;
    }
    if (!emailValidation.valid) {
      setError(emailValidation.message ?? 'Please enter a valid email address.');
      return;
    }
    if (!signupStrength.checks.length || signupStrength.score < 2) {
      setError('Strengthen your password before creating the account (see checklist below).');
      return;
    }
    if (signupPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter your confirmation password.');
      return;
    }

    setBusy(true);
    try {
      const result = await onRegister({
        name: fullName,
        username: username || deriveDefaultUsername(fullName, email),
        email,
        password: signupPassword,
        focusTrack,
        rememberMe,
        importGuestProgress,
      });
      if (!result.ok) {
        setError(result.error ?? 'Could not create account.');
        return;
      }
      setSignupPassword('');
      setConfirmPassword('');
      if (result.recoveryCode) {
        setIssuedRecoveryCode(result.recoveryCode);
        setRecoveryContext('signup');
        setCopiedCode(false);
        setAcknowledgedCode(false);
        setMode('recovery');
      } else if (result.requiresEmailConfirmation) {
        const savedEmail = email.trim().toLowerCase();
        setEmail('');
        setMode('login');
        setIdentifier(savedEmail);
        setNeedsEmailResend(true);
        setNotice(
          result.message ??
            'Account created! Check your email inbox and click the confirmation link before signing in.',
        );
      } else {
        onSuccess();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResetSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setNotice(null);

    if (isSupabaseMode && !isPasswordRecovery) {
      if (!onRequestPasswordReset) {
        setError('Password reset service is unavailable.');
        return;
      }
      setBusy(true);
      try {
        const result = await onRequestPasswordReset(resetIdentifier);
        if (!result.ok) {
          setError(result.error ?? 'Could not send reset email.');
          return;
        }
        setNotice(
          result.message ??
            'Password reset email sent. Open the link in your inbox to set a new password.',
        );
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!resetStrength.checks.length || resetStrength.score < 2) {
      setError('Choose a stronger new password (at least Fair with 8+ characters).');
      return;
    }

    if (isSupabaseMode && isPasswordRecovery) {
      if (!onUpdateRecoveredPassword) {
        setError('Password update service is unavailable.');
        return;
      }
      setBusy(true);
      try {
        const result = await onUpdateRecoveredPassword(newPassword);
        if (!result.ok) {
          setError(result.error ?? 'Could not update password.');
          return;
        }
        setNewPassword('');
        setNotice(result.message ?? 'Password updated! You are now signed in.');
        onSuccess();
      } finally {
        setBusy(false);
      }
      return;
    }

    setBusy(true);
    try {
      const result = await onResetPassword({
        identifier: resetIdentifier,
        recoveryCode: recoveryInput,
        newPassword,
      });
      if (!result.ok) {
        setError(result.error ?? 'Password reset failed.');
        return;
      }
      setRecoveryInput('');
      setNewPassword('');
      if (result.recoveryCode) {
        setIssuedRecoveryCode(result.recoveryCode);
        setRecoveryContext('reset');
        setCopiedCode(false);
        setAcknowledgedCode(false);
        setMode('recovery');
      } else {
        switchMode('login');
        setNotice('Password updated. You can sign in now.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCopyRecovery = async () => {
    if (!issuedRecoveryCode) return;
    try {
      await navigator.clipboard.writeText(issuedRecoveryCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(false);
    }
  };

  const handleRecoveryDone = () => {
    if (!acknowledgedCode) return;
    setIssuedRecoveryCode(null);
    if (recoveryContext === 'signup') {
      onSuccess();
    } else {
      setIdentifier(resetIdentifier);
      setMode('login');
      setNotice('Password reset complete. Sign in with your new password.');
    }
  };

  return (
    <div className="grid w-full grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-2xl border border-[#1c2e4d] bg-[#070e1b] arena-panel-shadow">
      {/* Left Tactical Brand & Security Panel */}
      <aside className="relative hidden lg:flex lg:col-span-5 flex-col justify-between overflow-hidden border-r border-[#1c2e4d] bg-gradient-to-br from-[#0b162c] via-[#071022] to-[#040812] p-8 xl:p-10">
        <div className="arena-grid-bg absolute inset-0 pointer-events-none" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -top-24 -left-16 h-64 w-64 rounded-full bg-[#22d3ee]/12 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -right-12 h-64 w-64 rounded-full bg-blue-600/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-7 w-7" />
            <span
              className="text-lg font-semibold tracking-tight text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              CyberArena
            </span>
          </div>

          <p className="mt-8 text-xs font-medium tracking-wider uppercase text-[#22d3ee]">
            Learn. Practice. Defend.
          </p>
          <h2
            className="mt-3 text-2xl xl:text-3xl font-bold tracking-tight text-white leading-snug"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Your cloud training profile, synced everywhere.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Sign in with Supabase Auth to keep your XP, streaks, completed lessons, labs, and CTF flags saved across sessions and devices.
          </p>

          <ul className="mt-8 space-y-4">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#1c2e4d] bg-[#0d1a30] text-[#22d3ee]">
                <Lock className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-white">Supabase Auth &amp; Row Level Security</p>
                <p className="text-xs leading-relaxed text-slate-400">
                  Sessions persist securely with automatic token refresh and strict per-user RLS policies.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#1c2e4d] bg-[#0d1a30] text-[#22d3ee]">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-white">Live password strength checks</p>
                <p className="text-xs leading-relaxed text-slate-400">
                  Entropy scoring catches common words, keyboard runs, and personal-info reuse before you submit.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#1c2e4d] bg-[#0d1a30] text-[#22d3ee]">
                <KeyRound className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-white">Email-based password reset</p>
                <p className="text-xs leading-relaxed text-slate-400">
                  Reset forgotten passwords safely anytime using a verified email link.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#1c2e4d] bg-[#0d1a30] text-[#22d3ee]">
                <UserCheck className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-white">Isolated learner progress</p>
                <p className="text-xs leading-relaxed text-slate-400">
                  Each registered profile keeps its own completed lessons, labs, rooms, CTFs, and daily challenges.
                </p>
              </div>
            </li>
          </ul>
        </div>

        <div className="relative mt-10 rounded-xl border border-[#1c2e4d] bg-[#040812]/80 px-4 py-3 text-xs text-slate-300 tabular-nums">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Auth backend</span>
            <span
              className={isSupabaseMode ? 'text-[#22d3ee]' : 'text-amber-300'}
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {isSupabaseMode ? 'Supabase Auth' : 'Not configured'}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span className="text-slate-400">Progress storage</span>
            <span className="font-medium text-white">
              {isSupabaseMode ? 'Cloud PostgreSQL' : 'Demo preview only'}
            </span>
          </div>
        </div>
      </aside>

      {/* Right Interactive Auth Form */}
      <div className="lg:col-span-7 p-6 sm:p-8 xl:p-10">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 lg:hidden">
            <BrandMark className="h-6 w-6" />
            <span
              className="text-base font-semibold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              CyberArena
            </span>
          </div>
          <div className="hidden lg:flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 text-[#22d3ee]" />
            <span>
              {mode === 'login'
                ? 'Supabase cloud sign-in'
                : mode === 'signup'
                  ? 'New learner onboarding'
                  : mode === 'reset'
                    ? isPasswordRecovery
                      ? 'Set new password'
                      : 'Account recovery'
                    : 'Supabase Auth'}
            </span>
          </div>
          {showCloseButton && onClose && mode !== 'recovery' && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close login modal"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1c2e4d] text-slate-300 hover:text-white hover:border-[#22d3ee]/50 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Recovery Code One-Time View */}
        {mode === 'recovery' && issuedRecoveryCode ? (
          <div className="mt-6">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#22d3ee]/40 bg-[#22d3ee]/10 text-[#22d3ee]">
              <KeyRound className="h-5 w-5" />
            </div>
            <h1
              className="mt-4 text-2xl font-semibold tracking-tight text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {recoveryContext === 'signup'
                ? 'Account created — save your recovery code'
                : 'Password updated — new recovery code'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Store this one-time code somewhere safe. It is hashed locally and will not be shown again. You will need it if you ever forget your password.
            </p>

            <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-[#22d3ee]/40 bg-[#040812] px-4 py-4">
              <code
                className="text-base sm:text-lg font-semibold tracking-widest text-[#22d3ee] select-all"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {issuedRecoveryCode}
              </code>
              <button
                type="button"
                onClick={handleCopyRecovery}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#1c2e4d] bg-[#0d1628] px-3.5 text-xs font-medium text-slate-100 hover:border-[#22d3ee]/60 transition-colors shrink-0 cursor-pointer"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#22d3ee]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <label className="mt-5 flex items-start gap-2.5 text-xs leading-relaxed text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={acknowledgedCode}
                onChange={(event) => setAcknowledgedCode(event.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#1c2e4d] bg-[#040812] accent-[#22d3ee]"
              />
              <span>I have copied or written down my recovery code for future password resets.</span>
            </label>

            <button
              type="button"
              disabled={!acknowledgedCode}
              onClick={handleRecoveryDone}
              className="mt-6 min-h-[46px] w-full rounded-lg bg-[#22d3ee] px-5 text-sm font-semibold text-[#040812] hover:bg-cyan-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {recoveryContext === 'signup' ? 'Continue to CyberArena' : 'Return to Sign In'}
            </button>
          </div>
        ) : (
          <>
            <h1
              className="mt-5 text-2xl sm:text-3xl font-bold tracking-tight text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {mode === 'login'
                ? 'Welcome back'
                : mode === 'signup'
                  ? 'Create your profile'
                  : isPasswordRecovery
                    ? 'Choose a new password'
                    : 'Reset your password'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              {mode === 'login'
                ? 'Sign in with your email and password to sync your CyberArena progress.'
                : mode === 'signup'
                  ? 'Create a cloud CyberArena account synced with Supabase Auth.'
                  : isPasswordRecovery
                    ? 'Enter a new strong password for your CyberArena account.'
                    : 'Enter your account email and we will send you a password reset link.'}
            </p>

            {/* Mode Tabs */}
            {mode !== 'reset' && (
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="mt-6 grid grid-cols-2 gap-1 rounded-lg border border-[#1c2e4d] bg-[#040812] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
                  className={`rounded-md py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => switchMode('signup')}
                  className={`rounded-md py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            {!isSupabaseMode && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-400/45 bg-amber-950/30 px-3.5 py-3 text-xs leading-relaxed text-amber-100"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <div>
                  <p className="font-semibold text-amber-200">
                    Supabase cloud auth is not configured
                  </p>
                  <p className="mt-0.5 text-amber-100/90">
                    {supabaseConfigError ??
                      'Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to enable cloud sign-in, signup, and progress sync.'}
                  </p>
                  <p className="mt-1 text-amber-200/80">
                    Local-only password accounts are disabled so credentials are never confused with cloud auth. Use{' '}
                    <span className="font-semibold">Demo Cadet</span> below for local preview only.
                  </p>
                </div>
              </div>
            )}

            {authErrorBanner && (
              <div
                role="alert"
                className="mt-5 flex items-start justify-between gap-2.5 rounded-lg border border-rose-400/45 bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-100"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                  <span>{authErrorBanner}</span>
                </div>
                {onClearAuthErrorBanner && (
                  <button
                    type="button"
                    onClick={onClearAuthErrorBanner}
                    aria-label="Dismiss message"
                    className="shrink-0 text-rose-200/70 hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            {notice && (
              <div
                role="status"
                className="mt-5 flex flex-col gap-2 rounded-lg border border-[#22d3ee]/40 bg-[#22d3ee]/10 px-3.5 py-2.5 text-xs text-cyan-100"
              >
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22d3ee]" />
                  <span>{notice}</span>
                </div>
                {mode === 'login' && needsEmailResend && onResendConfirmation && (
                  <button
                    type="button"
                    disabled={resendBusy}
                    onClick={handleResendConfirmation}
                    className="self-start text-[11px] font-medium text-[#22d3ee] underline decoration-[#22d3ee]/50 hover:text-cyan-200 disabled:opacity-50 cursor-pointer"
                  >
                    {resendBusy ? 'Sending confirmation link...' : 'Resend confirmation email'}
                  </button>
                )}
              </div>
            )}

            {/* Sign In Form */}
            {mode === 'login' && (
              <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="auth-identifier" className="block text-xs font-medium text-slate-300">
                    Email address
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="auth-identifier"
                      type={isSupabaseMode ? 'email' : 'text'}
                      autoComplete={isSupabaseMode ? 'email' : 'username'}
                      aria-invalid={identifierTouched && identifier.length > 0 && !identifierValidation.valid}
                      aria-describedby="auth-identifier-feedback"
                      value={identifier}
                      onChange={(event) => {
                        setIdentifier(event.target.value);
                        if (error) setError(null);
                      }}
                      onBlur={() => setIdentifierTouched(true)}
                      placeholder={isSupabaseMode ? 'alex@example.com' : 'alex@example.com or @alex'}
                      className={`min-h-[44px] w-full rounded-lg border bg-[#040812] pl-3.5 pr-9 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                        identifier.length > 0 && !identifierValidation.valid
                          ? 'border-amber-400/60 focus:border-amber-400 focus:ring-amber-400/25'
                          : identifier.length > 0 && identifierValidation.valid
                            ? 'border-[#22d3ee]/50 focus:border-[#22d3ee] focus:ring-[#22d3ee]/30'
                            : 'border-[#1c2e4d] focus:border-[#22d3ee] focus:ring-[#22d3ee]/30'
                      }`}
                    />
                    {identifier.length > 0 && (
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                        {identifierValidation.valid ? (
                          <CheckCircle2 className="h-4 w-4 text-[#22d3ee]" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-amber-300" />
                        )}
                      </span>
                    )}
                  </div>
                  {identifierValidation.message && identifier.length > 0 && (
                    <p
                      id="auth-identifier-feedback"
                      className={`mt-1 text-[11px] ${
                        identifierValidation.valid ? 'text-cyan-200/80' : 'text-amber-300'
                      }`}
                    >
                      {identifierValidation.message}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setResetIdentifier(identifier);
                        switchMode('reset');
                      }}
                      className="text-xs font-medium text-[#22d3ee] hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="auth-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      aria-describedby="auth-login-security-hints"
                      value={loginPassword}
                      onChange={(event) => {
                        setLoginPassword(event.target.value);
                        if (error) setError(null);
                      }}
                      onKeyUp={handleCapsLockCheck}
                      onKeyDown={handleCapsLockCheck}
                      placeholder="Enter your password"
                      className="min-h-[44px] w-full rounded-lg border border-[#1c2e4d] bg-[#040812] pl-3.5 pr-11 text-sm text-white placeholder:text-slate-500 focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-[#22d3ee]/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((prev) => !prev)}
                      aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  {/* Live login security cues */}
                  <div id="auth-login-security-hints" className="mt-2 space-y-1.5" aria-live="polite">
                    {capsLockOn && (
                      <p className="flex items-center gap-1.5 text-[11px] text-amber-300">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>Caps Lock is turned on — passwords are case-sensitive.</span>
                      </p>
                    )}
                    {loginPasswordHasEdgeSpace && (
                      <p className="flex items-center gap-1.5 text-[11px] text-amber-300">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>Leading or trailing space detected in password input.</span>
                      </p>
                    )}
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#1c2e4d] bg-[#040812] accent-[#22d3ee]"
                  />
                  <span>
                    Keep me signed in on this browser
                    <span className="block text-[11px] text-slate-500">
                      Uncheck on shared devices to end the session when this tab closes.
                    </span>
                  </span>
                </label>

                {error && (
                  <div
                    role="alert"
                    className="flex flex-col gap-2 rounded-lg border border-amber-400/40 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-100"
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                      <span>{error}</span>
                    </div>
                    {needsEmailResend && onResendConfirmation && (
                      <button
                        type="button"
                        disabled={resendBusy}
                        onClick={handleResendConfirmation}
                        className="self-start text-[11px] font-medium text-[#22d3ee] underline decoration-[#22d3ee]/50 hover:text-cyan-200 disabled:opacity-50 cursor-pointer"
                      >
                        {resendBusy ? 'Sending confirmation link...' : 'Resend confirmation email'}
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy || !isSupabaseMode}
                  className="min-h-[46px] w-full rounded-lg bg-[#22d3ee] px-5 text-sm font-semibold text-[#040812] hover:bg-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer tabular-nums"
                >
                  {!isSupabaseMode
                    ? 'Cloud Sign In Unavailable (Missing Env Vars)'
                    : busy
                      ? 'Verifying...'
                      : 'Sign In'}
                </button>

                <div className="relative py-1">
                  <div className="absolute inset-0 flex items-center" aria-hidden="true">
                    <div className="w-full border-t border-[#1c2e4d]" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-[#070e1b] px-3 text-slate-500">or preview locally</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onDemoLogin();
                    onSuccess();
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#1c2e4d] bg-[#0d1628] px-4 text-sm font-medium text-slate-100 hover:border-[#22d3ee]/55 hover:text-white transition-colors cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-[#22d3ee]" />
                  <span>Continue as Demo Cadet (Local Preview Only)</span>
                </button>
              </form>
            )}

            {/* Sign Up Form */}
            {mode === 'signup' && (
              <form onSubmit={handleSignupSubmit} className="mt-5 space-y-3.5" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="signup-name" className="block text-xs font-medium text-slate-300">
                      Full name
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="signup-name"
                        type="text"
                        autoComplete="name"
                        aria-invalid={nameTouched && !nameValidation.valid}
                        value={fullName}
                        onChange={(event) => handleNameChange(event.target.value)}
                        onBlur={() => setNameTouched(true)}
                        placeholder="Alex Rivera"
                        className={`min-h-[42px] w-full rounded-lg border bg-[#040812] pl-3.5 pr-9 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                          nameTouched && !nameValidation.valid
                            ? 'border-amber-400/60 focus:border-amber-400 focus:ring-amber-400/25'
                            : nameTouched && nameValidation.valid
                              ? 'border-[#22d3ee]/50 focus:border-[#22d3ee] focus:ring-[#22d3ee]/30'
                              : 'border-[#1c2e4d] focus:border-[#22d3ee] focus:ring-[#22d3ee]/30'
                        }`}
                      />
                      {nameTouched && (
                        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2">
                          {nameValidation.valid ? (
                            <CheckCircle2 className="h-4 w-4 text-[#22d3ee]" />
                          ) : (
                            <AlertCircle className="h-4 w-4 text-amber-300" />
                          )}
                        </span>
                      )}
                    </div>
                    {nameTouched && nameValidation.message && (
                      <p className="mt-1 text-[11px] text-amber-300">{nameValidation.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="signup-username" className="block text-xs font-medium text-slate-300">
                      Username
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="signup-username"
                        type="text"
                        autoComplete="username"
                        aria-invalid={usernameTouched && !usernameValidation.valid}
                        value={username}
                        onChange={(event) => {
                          setUsernameTouched(true);
                          setUsername(event.target.value.replace(/^@+/, ''));
                          if (error) setError(null);
                        }}
                        onBlur={() => setUsernameTouched(true)}
                        placeholder="alex_cyber"
                        className={`min-h-[42px] w-full rounded-lg border bg-[#040812] pl-3.5 pr-9 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                          username.length > 0 && !usernameValidation.valid
                            ? 'border-amber-400/60 focus:border-amber-400 focus:ring-amber-400/25'
                            : username.length > 0 && usernameValidation.valid
                              ? 'border-[#22d3ee]/50 focus:border-[#22d3ee] focus:ring-[#22d3ee]/30'
                              : 'border-[#1c2e4d] focus:border-[#22d3ee] focus:ring-[#22d3ee]/30'
                        }`}
                      />
                      {username.length > 0 && (
                        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2">
                          {usernameValidation.valid ? (
                            <CheckCircle2 className="h-4 w-4 text-[#22d3ee]" />
                          ) : (
                            <AlertCircle className="h-4 w-4 text-amber-300" />
                          )}
                        </span>
                      )}
                    </div>
                    {(usernameTouched || username.length > 0) && usernameValidation.message && (
                      <p
                        className={`mt-1 text-[11px] ${
                          usernameValidation.valid ? 'text-[#22d3ee]' : 'text-amber-300'
                        }`}
                      >
                        {usernameValidation.valid
                          ? 'Username format looks good (availability checked on submit).'
                          : usernameValidation.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="signup-email" className="block text-xs font-medium text-slate-300">
                      Email address
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="signup-email"
                        type="email"
                        autoComplete="email"
                        aria-invalid={emailTouched && !emailValidation.valid}
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                          if (error) setError(null);
                        }}
                        onBlur={() => setEmailTouched(true)}
                        placeholder="alex@example.com"
                        className={`min-h-[42px] w-full rounded-lg border bg-[#040812] pl-3.5 pr-9 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                          emailTouched && !emailValidation.valid
                            ? 'border-amber-400/60 focus:border-amber-400 focus:ring-amber-400/25'
                            : email.length > 0 && emailValidation.valid && !emailValidation.suggestionValue
                              ? 'border-[#22d3ee]/50 focus:border-[#22d3ee] focus:ring-[#22d3ee]/30'
                              : 'border-[#1c2e4d] focus:border-[#22d3ee] focus:ring-[#22d3ee]/30'
                        }`}
                      />
                      {email.length > 0 && (emailTouched || emailValidation.valid) && (
                        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2">
                          {emailValidation.valid && !emailValidation.suggestionValue ? (
                            <CheckCircle2 className="h-4 w-4 text-[#22d3ee]" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 text-amber-300" />
                          )}
                        </span>
                      )}
                    </div>
                    {emailTouched && emailValidation.message && (
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px]">
                        {emailValidation.suggestionValue ? (
                          <button
                            type="button"
                            onClick={() => setEmail(emailValidation.suggestionValue!)}
                            className="text-amber-300 underline decoration-amber-400/50 hover:text-amber-200 cursor-pointer"
                          >
                            {emailValidation.message}
                          </button>
                        ) : (
                          <span className="text-amber-300">
                            {emailValidation.message}
                            {emailValidation.message.includes('already exists') && (
                              <>
                                {' '}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIdentifier(email);
                                    switchMode('login');
                                  }}
                                  className="text-[#22d3ee] underline hover:text-cyan-300 cursor-pointer"
                                >
                                  Sign in instead
                                </button>
                              </>
                            )}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label htmlFor="signup-track" className="block text-xs font-medium text-slate-300">
                      Starting track
                    </label>
                    <select
                      id="signup-track"
                      value={focusTrack}
                      onChange={(event) => setFocusTrack(event.target.value as CourseTopic)}
                      className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#1c2e4d] bg-[#040812] px-3 text-sm text-white focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-[#22d3ee]/30"
                    >
                      {FOCUS_TRACK_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id} className="bg-[#080e1b]">
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="signup-password" className="block text-xs font-medium text-slate-300">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => handleGeneratePassword('signup')}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#22d3ee] hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      {copiedGenerated ? (
                        <>
                          <Check className="h-3 w-3" />
                          <span>Generated & copied</span>
                        </>
                      ) : (
                        <>
                          <Wand2 className="h-3 w-3" />
                          <span>Generate strong</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="signup-password"
                      type={showSignupPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={signupPassword}
                      onChange={(event) => {
                        setSignupPassword(event.target.value);
                        if (error) setError(null);
                      }}
                      onKeyUp={handleCapsLockCheck}
                      onKeyDown={handleCapsLockCheck}
                      placeholder="Create a strong password"
                      className="min-h-[42px] w-full rounded-lg border border-[#1c2e4d] bg-[#040812] pl-3.5 pr-11 text-sm text-white placeholder:text-slate-500 focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-[#22d3ee]/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupPassword((prev) => !prev)}
                      aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {showSignupPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {capsLockOn && (
                    <p className="mt-1 flex items-center gap-1.5 text-[11px] text-amber-300">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>Caps Lock is turned on.</span>
                    </p>
                  )}

                  <PasswordStrengthMeter
                    strength={signupStrength}
                    passwordLength={signupPassword.length}
                  />
                </div>

                <div>
                  <label htmlFor="signup-confirm" className="block text-xs font-medium text-slate-300">
                    Confirm password
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="signup-confirm"
                      type={showSignupPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      aria-invalid={passwordsMatch === false}
                      value={confirmPassword}
                      onChange={(event) => {
                        setConfirmPassword(event.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Repeat password"
                      className={`min-h-[42px] w-full rounded-lg border bg-[#040812] pl-3.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                        passwordsMatch === false
                          ? 'border-rose-400/70 focus:border-rose-400 focus:ring-rose-400/25'
                          : passwordsMatch === true
                            ? 'border-[#22d3ee]/60 focus:border-[#22d3ee] focus:ring-[#22d3ee]/30'
                            : 'border-[#1c2e4d] focus:border-[#22d3ee] focus:ring-[#22d3ee]/30'
                      }`}
                    />
                    {passwordsMatch !== null && (
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                        {passwordsMatch ? (
                          <CheckCircle2 className="h-4 w-4 text-[#22d3ee]" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-rose-400" />
                        )}
                      </span>
                    )}
                  </div>
                  {passwordsMatch === true && (
                    <p className="mt-1 text-[11px] text-[#22d3ee]">Passwords match.</p>
                  )}
                  {passwordsMatch === false && (
                    <p className="mt-1 text-[11px] text-rose-300">Passwords do not match yet.</p>
                  )}
                </div>

                <div className="space-y-2 pt-0.5">
                  {hasGuestProgress && (
                    <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={importGuestProgress}
                        onChange={(event) => setImportGuestProgress(event.target.checked)}
                        className="h-4 w-4 rounded border-[#1c2e4d] bg-[#040812] accent-[#22d3ee]"
                      />
                      <span>Import my existing guest progress & XP into this account</span>
                    </label>
                  )}
                  <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(event) => setRememberMe(event.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-[#1c2e4d] bg-[#040812] accent-[#22d3ee]"
                    />
                    <span>
                      Keep me signed in on this browser
                      <span className="block text-[11px] text-slate-500">
                        Uncheck on shared devices to end the session when this tab closes.
                      </span>
                    </span>
                  </label>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-100"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy || !isSupabaseMode}
                  className="min-h-[46px] w-full rounded-lg bg-[#22d3ee] px-5 text-sm font-semibold text-[#040812] hover:bg-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {!isSupabaseMode
                    ? 'Cloud Registration Unavailable (Missing Env Vars)'
                    : busy
                      ? 'Creating account...'
                      : 'Create Account'}
                </button>
              </form>
            )}

            {/* Reset Password Form */}
            {mode === 'reset' && (
              <form onSubmit={handleResetSubmit} className="mt-6 space-y-4" noValidate>
                {!isPasswordRecovery && (
                  <div>
                    <label htmlFor="reset-identifier" className="block text-xs font-medium text-slate-300">
                      Email address
                    </label>
                    <input
                      id="reset-identifier"
                      type="email"
                      autoComplete="email"
                      value={resetIdentifier}
                      onChange={(event) => {
                        setResetIdentifier(event.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="alex@example.com"
                      className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#1c2e4d] bg-[#040812] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-[#22d3ee]/30"
                    />
                  </div>
                )}

                {(!isSupabaseMode || isPasswordRecovery) && (
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="reset-new-password" className="block text-xs font-medium text-slate-300">
                        New password
                      </label>
                      <button
                        type="button"
                        onClick={() => handleGeneratePassword('reset')}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#22d3ee] hover:text-cyan-300 transition-colors cursor-pointer"
                      >
                        {copiedGenerated ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>Generated & copied</span>
                          </>
                        ) : (
                          <>
                            <Wand2 className="h-3 w-3" />
                            <span>Generate strong</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="relative mt-1.5">
                      <input
                        id="reset-new-password"
                        type={showNewPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(event) => {
                          setNewPassword(event.target.value);
                          if (error) setError(null);
                        }}
                        onKeyUp={handleCapsLockCheck}
                        onKeyDown={handleCapsLockCheck}
                        placeholder="Choose a new strong password"
                        className="min-h-[44px] w-full rounded-lg border border-[#1c2e4d] bg-[#040812] pl-3.5 pr-11 text-sm text-white placeholder:text-slate-500 focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-[#22d3ee]/30"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:text-white transition-colors cursor-pointer"
                      >
                        {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {capsLockOn && (
                      <p className="mt-1 flex items-center gap-1.5 text-[11px] text-amber-300">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>Caps Lock is turned on.</span>
                      </p>
                    )}

                    <PasswordStrengthMeter
                      strength={resetStrength}
                      passwordLength={newPassword.length}
                    />
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-100"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy || !isSupabaseMode}
                  className="min-h-[46px] w-full rounded-lg bg-[#22d3ee] px-5 text-sm font-semibold text-[#040812] hover:bg-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {!isSupabaseMode
                    ? 'Password Reset Unavailable (Missing Env Vars)'
                    : !isPasswordRecovery
                      ? busy
                        ? 'Sending reset link...'
                        : 'Send Password Reset Email'
                      : busy
                        ? 'Updating password...'
                        : 'Update Password'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isPasswordRecovery) onClearPasswordRecovery?.();
                    switchMode('login');
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Sign In</span>
                </button>
              </form>
            )}

            <p className="mt-5 text-center text-[11px] leading-relaxed text-slate-500">
              {isSupabaseMode
                ? 'Authenticated via Supabase Auth. Your progress is synced to your cloud profile with Row Level Security.'
                : 'Cloud authentication requires VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. Demo Cadet is strictly a local browser preview.'}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
