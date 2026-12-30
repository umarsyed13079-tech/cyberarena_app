import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  RotateCcw,
  Shield,
  Trash2,
  Upload,
  User,
  Wand2,
  X,
} from 'lucide-react';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';
import { ResetProgressModal } from './ResetProgressModal';
import type { AuthResult, AvatarAccent, CourseTopic, UserProfile } from '../types';
import type { UpdateProfilePayload } from '../hooks/useCyberArenaState';
import {
  AVATAR_ACCENT_STYLES,
  FOCUS_TRACK_OPTIONS,
  evaluatePasswordStrength,
  generateStrongPassword,
  getInitials,
} from '../utils/localAuth';

interface ProfileSettingsModalProps {
  open: boolean;
  user: UserProfile | null;
  isSupabaseMode?: boolean;
  progressSummaryLabel?: string;
  onClose: () => void;
  onUpdateProfile: (payload: UpdateProfilePayload) => AuthResult | Promise<AuthResult>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<AuthResult>;
  onRegenerateRecoveryCode: () => Promise<AuthResult>;
  onDeleteAccount: (password: string) => Promise<AuthResult>;
  onExportProgress?: () => { ok: boolean; message: string } | void;
  onImportProgress?: (rawText: string) => { ok: boolean; message: string };
  onResetAllProgress?: () => void;
}

const ACCENT_KEYS: AvatarAccent[] = ['cyan', 'blue', 'emerald', 'indigo', 'amber'];

export function ProfileSettingsModal({
  open,
  user,
  isSupabaseMode = false,
  progressSummaryLabel,
  onClose,
  onUpdateProfile,
  onChangePassword,
  onRegenerateRecoveryCode,
  onDeleteAccount,
  onExportProgress,
  onImportProgress,
  onResetAllProgress,
}: ProfileSettingsModalProps) {
  const [tab, setTab] = useState<'profile' | 'security' | 'data'>('profile');
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [dataStatus, setDataStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Profile fields
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('');
  const [bio, setBio] = useState('');
  const [focusTrack, setFocusTrack] = useState<CourseTopic>('networking');
  const [avatarAccent, setAvatarAccent] = useState<AvatarAccent>('cyan');
  const [profileStatus, setProfileStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Security fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [copiedGenerated, setCopiedGenerated] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [newRecoveryCode, setNewRecoveryCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    setTab('profile');
    setName(user.name);
    setUsername(user.username);
    setRole(user.role);
    setBio(user.bio);
    setFocusTrack(user.focusTrack);
    setAvatarAccent(user.avatarAccent);
    setProfileStatus(null);
    setPasswordStatus(null);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setNewRecoveryCode(null);
    setDeleteOpen(false);
    setDeletePassword('');
    setDeleteError(null);
    setResetModalOpen(false);
    setDataStatus(null);
  }, [open, user]);

  useEffect(() => {
    if (!open || !user) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !resetModalOpen) onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, user, onClose, resetModalOpen]);

  const strength = useMemo(
    () =>
      evaluatePasswordStrength(newPassword, {
        name: user?.name,
        username: user?.username,
        email: user?.email,
      }),
    [newPassword, user?.name, user?.username, user?.email],
  );
  const passwordsMatch =
    confirmPassword.length === 0 ? null : newPassword === confirmPassword;

  const handleCapsLockCheck = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    setCapsLockOn(event.getModifierState('CapsLock'));
  };

  const handleGenerateNewPassword = async () => {
    const generated = generateStrongPassword(16);
    setNewPassword(generated);
    setConfirmPassword(generated);
    setShowPasswords(true);
    setPasswordStatus(null);
    try {
      await navigator.clipboard.writeText(generated);
      setCopiedGenerated(true);
      window.setTimeout(() => setCopiedGenerated(false), 2000);
    } catch {
      setCopiedGenerated(false);
    }
  };

  if (!open || !user) return null;

  const accentStyle = AVATAR_ACCENT_STYLES[avatarAccent];

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setProfileStatus(null);
    try {
      const res = await onUpdateProfile({ name, username, role, bio, focusTrack, avatarAccent });
      if (!res.ok) {
        setProfileStatus({ type: 'error', message: res.error ?? 'Could not save changes.' });
        return;
      }
      setProfileStatus({
        type: 'success',
        message: res.message ?? 'Profile updated successfully.',
      });
    } catch {
      setProfileStatus({
        type: 'error',
        message: 'Could not save profile changes. Please try again.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSavePassword = async (event: FormEvent) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ type: 'error', message: 'New passwords do not match.' });
      return;
    }
    setBusy(true);
    setPasswordStatus(null);
    try {
      const res = await onChangePassword(currentPassword, newPassword);
      if (!res.ok) {
        setPasswordStatus({ type: 'error', message: res.error ?? 'Could not update password.' });
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordStatus({
        type: 'success',
        message:
          res.message ??
          (isSupabaseMode
            ? 'Password updated securely in Supabase Auth.'
            : 'Password updated and re-salted locally.'),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRegenerateCode = async () => {
    setBusy(true);
    setPasswordStatus(null);
    try {
      const res = await onRegenerateRecoveryCode();
      if (res.ok && res.recoveryCode) {
        setNewRecoveryCode(res.recoveryCode);
        setCopiedCode(false);
      } else {
        setPasswordStatus({ type: 'error', message: res.error ?? 'Could not regenerate code.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCode = async () => {
    if (!newRecoveryCode) return;
    try {
      await navigator.clipboard.writeText(newRecoveryCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(false);
    }
  };

  const handleDeleteSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setDeleteError(null);
    try {
      const res = await onDeleteAccount(deletePassword);
      if (!res.ok) {
        setDeleteError(res.error ?? 'Could not delete account.');
        return;
      }
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleImportFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !onImportProgress) return;

    if (file.size > 2 * 1024 * 1024) {
      setDataStatus({
        type: 'error',
        message: 'Selected file exceeds the 2 MB safety limit and was not imported.',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = onImportProgress(content);
      setDataStatus({
        type: result.ok ? 'success' : 'error',
        message: result.message,
      });
    };
    reader.onerror = () => {
      setDataStatus({
        type: 'error',
        message: 'Could not read the selected file. Please try again with a valid JSON backup.',
      });
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-settings-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl my-auto rounded-2xl border border-[#1c2e4d] bg-[#070e1b] p-6 sm:p-7 arena-panel-shadow"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl border text-base font-bold ${accentStyle.bg} ${accentStyle.border} ${accentStyle.text}`}
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {getInitials(name || user.name)}
            </div>
            <div>
              <h2
                id="profile-settings-title"
                className="text-xl font-semibold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Account Settings
              </h2>
              <p className="text-xs text-slate-400">
                @{user.username} · {user.isDemo ? 'Demo guest session' : user.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account settings"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1c2e4d] text-slate-300 hover:text-white hover:border-[#22d3ee]/50 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div role="tablist" aria-label="Settings sections" className="mt-6 grid grid-cols-3 gap-1 rounded-lg border border-[#1c2e4d] bg-[#040812] p-1">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'profile'}
            onClick={() => setTab('profile')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              tab === 'profile' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            <User className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Profile</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'security'}
            onClick={() => setTab('security')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              tab === 'security' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Security</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'data'}
            onClick={() => setTab('data')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              tab === 'data' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Database className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Data</span>
          </button>
        </div>

        {tab === 'profile' ? (
          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="settings-name" className="block text-xs font-medium text-slate-300">
                  Display name
                </label>
                <input
                  id="settings-name"
                  type="text"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setProfileStatus(null);
                  }}
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#1c2e4d] bg-[#040812] px-3.5 text-sm text-white focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-[#22d3ee]/30"
                />
              </div>
              <div>
                <label htmlFor="settings-username" className="block text-xs font-medium text-slate-300">
                  Username
                </label>
                <input
                  id="settings-username"
                  type="text"
                  value={username}
                  onChange={(event) => {
                    setUsername(event.target.value.replace(/^@+/, ''));
                    setProfileStatus(null);
                  }}
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#1c2e4d] bg-[#040812] px-3.5 text-sm text-white focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-[#22d3ee]/30"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="settings-role" className="block text-xs font-medium text-slate-300">
                  Learning role / goal
                </label>
                <input
                  id="settings-role"
                  type="text"
                  value={role}
                  onChange={(event) => {
                    setRole(event.target.value);
                    setProfileStatus(null);
                  }}
                  placeholder="SOC Analyst Trainee"
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#1c2e4d] bg-[#040812] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-[#22d3ee]/30"
                />
              </div>
              <div>
                <label htmlFor="settings-track" className="block text-xs font-medium text-slate-300">
                  Primary track
                </label>
                <select
                  id="settings-track"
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
              <label htmlFor="settings-bio" className="block text-xs font-medium text-slate-300">
                Bio (optional)
              </label>
              <textarea
                id="settings-bio"
                rows={2}
                maxLength={180}
                value={bio}
                onChange={(event) => {
                  setBio(event.target.value);
                  setProfileStatus(null);
                }}
                placeholder="Learning Linux hardening, packet analysis, and defensive scripting."
                className="mt-1.5 w-full rounded-lg border border-[#1c2e4d] bg-[#040812] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-[#22d3ee]/30"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-300 mb-2">Avatar accent</span>
              <div className="flex flex-wrap items-center gap-2.5">
                {ACCENT_KEYS.map((key) => {
                  const style = AVATAR_ACCENT_STYLES[key];
                  const active = avatarAccent === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setAvatarAccent(key)}
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? `${style.border} ${style.bg} text-white`
                          : 'border-[#1c2e4d] bg-[#040812] text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${style.ring}`} />
                      <span>{style.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {profileStatus && (
              <div
                role="status"
                className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                  profileStatus.type === 'success'
                    ? 'border-[#22d3ee]/40 bg-[#22d3ee]/10 text-cyan-100'
                    : 'border-amber-400/40 bg-amber-950/30 text-amber-100'
                }`}
              >
                {profileStatus.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22d3ee]" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
                )}
                <span>{profileStatus.message}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] w-full rounded-lg bg-[#22d3ee] px-5 text-sm font-semibold text-[#040812] hover:bg-cyan-300 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {busy ? 'Saving Profile...' : 'Save Profile Changes'}
            </button>
          </form>
        ) : tab === 'data' ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-[#1c2e4d] bg-[#040812]/70 p-4">
              <h3 className="text-sm font-semibold text-white">JSON Progress Backup</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Export or restore your local XP, lessons, labs, streaks, and CTF flags as a validated JSON file. Imports are schema-checked before updating your browser state.
              </p>
              {progressSummaryLabel && (
                <p className="mt-2.5 text-xs font-medium text-cyan-200 tabular-nums">
                  Current: {progressSummaryLabel}
                </p>
              )}
              <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const result = onExportProgress?.();
                    if (result) {
                      setDataStatus({
                        type: result.ok ? 'success' : 'error',
                        message: result.message,
                      });
                    }
                  }}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#22d3ee] px-4 text-xs sm:text-sm font-semibold text-[#040812] hover:bg-cyan-300 transition-colors cursor-pointer"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Export JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg border border-[#1c2e4d] bg-[#0d1628] px-4 text-xs sm:text-sm font-medium text-slate-100 hover:border-[#22d3ee]/60 transition-colors cursor-pointer"
                >
                  <Upload className="h-4 w-4 text-[#22d3ee]" aria-hidden="true" />
                  <span>Import JSON</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFileChange}
                  className="hidden"
                  aria-label="Import CyberArena JSON progress backup"
                />
              </div>
              {dataStatus && (
                <div
                  role={dataStatus.type === 'error' ? 'alert' : 'status'}
                  className={`mt-3 flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                    dataStatus.type === 'success'
                      ? 'border-[#22d3ee]/40 bg-[#22d3ee]/10 text-cyan-100'
                      : 'border-rose-400/50 bg-rose-950/30 text-rose-100'
                  }`}
                >
                  {dataStatus.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22d3ee]" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
                  )}
                  <span>{dataStatus.message}</span>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-rose-500/35 bg-rose-950/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-rose-200">Reset Local Progress</h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Clears your local XP, lessons, labs, streaks, daily missions, and CTF flags from this browser.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResetModalOpen(true)}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-400/45 bg-rose-500/10 px-3.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Progress</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {user.isDemo ? (
              <div className="rounded-xl border border-[#1c2e4d] bg-[#0d1628] p-4 text-xs leading-relaxed text-slate-300">
                You are currently exploring as <span className="font-semibold text-white">Demo Cadet</span> (local preview only — progress is not synced to Supabase cloud). Sign in or create a Supabase account from the Login screen to sync your progress across devices.
              </div>
            ) : (
              <>
                <form onSubmit={handleSavePassword} className="space-y-3 rounded-xl border border-[#1c2e4d] bg-[#040812]/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">Change Password</h3>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleGenerateNewPassword}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#22d3ee] hover:text-cyan-300 transition-colors cursor-pointer"
                      >
                        {copiedGenerated ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Wand2 className="h-3 w-3" />
                            <span>Generate strong</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPasswords((prev) => !prev)}
                        aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                        className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                      >
                        {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    onKeyUp={handleCapsLockCheck}
                    onKeyDown={handleCapsLockCheck}
                    placeholder="Current password"
                    className="min-h-[40px] w-full rounded-lg border border-[#1c2e4d] bg-[#080e1b] px-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-[#22d3ee]/30"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      onKeyUp={handleCapsLockCheck}
                      onKeyDown={handleCapsLockCheck}
                      placeholder="New password"
                      className="min-h-[40px] w-full rounded-lg border border-[#1c2e4d] bg-[#080e1b] px-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#22d3ee] focus:outline-none focus:ring-2 focus:ring-[#22d3ee]/30"
                    />
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      autoComplete="new-password"
                      aria-invalid={passwordsMatch === false}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="Confirm new password"
                      className={`min-h-[40px] w-full rounded-lg border bg-[#080e1b] px-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                        passwordsMatch === false
                          ? 'border-rose-400/70 focus:border-rose-400 focus:ring-rose-400/25'
                          : passwordsMatch === true
                            ? 'border-[#22d3ee]/60 focus:border-[#22d3ee] focus:ring-[#22d3ee]/30'
                            : 'border-[#1c2e4d] focus:border-[#22d3ee] focus:ring-[#22d3ee]/30'
                      }`}
                    />
                  </div>
                  {capsLockOn && (
                    <p className="flex items-center gap-1.5 text-[11px] text-amber-300">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>Caps Lock is turned on.</span>
                    </p>
                  )}
                  <PasswordStrengthMeter
                    strength={strength}
                    passwordLength={newPassword.length}
                    compact
                  />
                  {passwordsMatch === false && (
                    <p className="text-[11px] text-rose-300">New passwords do not match.</p>
                  )}
                  {passwordsMatch === true && (
                    <p className="text-[11px] text-[#22d3ee]">New passwords match.</p>
                  )}
                  <button
                    type="submit"
                    disabled={busy}
                    className="min-h-[38px] rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    Update Password
                  </button>
                </form>

                {isSupabaseMode ? (
                  <div className="rounded-xl border border-[#1c2e4d] bg-[#040812]/70 p-4">
                    <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                      <KeyRound className="h-4 w-4 text-[#22d3ee]" />
                      <span>Email Password Recovery</span>
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      This account uses Supabase Auth. If you ever forget your password, use the{' '}
                      <span className="text-slate-200 font-medium">Forgot password?</span> link on the sign-in screen to receive a verified reset link at{' '}
                      <span className="text-[#22d3ee]">{user.email}</span>.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#1c2e4d] bg-[#040812]/70 p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                          <KeyRound className="h-4 w-4 text-[#22d3ee]" />
                          <span>Recovery Code</span>
                        </h3>
                        <p className="mt-1 text-xs text-slate-400">
                          Rotating your recovery code invalidates the previous code immediately.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleRegenerateCode}
                        className="shrink-0 rounded-lg border border-[#1c2e4d] bg-[#0d1628] px-3 py-1.5 text-xs font-medium text-slate-100 hover:border-[#22d3ee]/60 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        Generate New
                      </button>
                    </div>
                    {newRecoveryCode && (
                      <div className="flex items-center justify-between gap-3 rounded-lg border border-[#22d3ee]/40 bg-[#080e1b] px-3.5 py-2.5">
                        <code
                          className="text-xs sm:text-sm font-semibold tracking-wider text-[#22d3ee]"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {newRecoveryCode}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopyCode}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-200 hover:text-[#22d3ee] cursor-pointer"
                        >
                          {copiedCode ? <Check className="h-3.5 w-3.5 text-[#22d3ee]" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {passwordStatus && (
                  <div
                    role="status"
                    className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                      passwordStatus.type === 'success'
                        ? 'border-[#22d3ee]/40 bg-[#22d3ee]/10 text-cyan-100'
                        : 'border-amber-400/40 bg-amber-950/30 text-amber-100'
                    }`}
                  >
                    {passwordStatus.type === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#22d3ee]" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
                    )}
                    <span>{passwordStatus.message}</span>
                  </div>
                )}

                <div className="rounded-xl border border-rose-500/30 bg-rose-950/15 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-rose-200">
                        {isSupabaseMode ? 'Cloud Account Deletion' : 'Delete Local Account'}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {isSupabaseMode
                          ? 'Cloud account deletion requires a server-side admin endpoint (never exposed in browser code). Sign out safely anytime.'
                          : 'Removes this profile and its saved XP/lessons from this browser.'}
                      </p>
                    </div>
                    {!isSupabaseMode && !deleteOpen && (
                      <button
                        type="button"
                        onClick={() => setDeleteOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/40 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/15 transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                  {!isSupabaseMode && deleteOpen && (
                    <form onSubmit={handleDeleteSubmit} className="mt-3 flex flex-col sm:flex-row gap-2">
                      <input
                        type="password"
                        value={deletePassword}
                        onChange={(event) => setDeletePassword(event.target.value)}
                        placeholder="Confirm password to delete"
                        className="min-h-[38px] flex-1 rounded-lg border border-rose-400/40 bg-[#080e1b] px-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-400/30"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="min-h-[38px] rounded-lg bg-rose-500 px-4 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-50 cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                    </form>
                  )}
                  {deleteError && <p className="mt-2 text-xs text-rose-300">{deleteError}</p>}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <ResetProgressModal
        open={resetModalOpen}
        title="Reset All Local Progress?"
        description={
          user.isDemo
            ? 'This will wipe your local browser XP, streaks, completed lessons, labs, daily missions, and saved CTF flags.'
            : 'This clears your local browser cache (XP, streaks, lessons, labs, and flags stored in this browser). Records already saved to your Supabase cloud account remain intact and will reload on refresh.'
        }
        statsLabel={progressSummaryLabel}
        confirmLabel="Yes, Reset Everything"
        onCancel={() => setResetModalOpen(false)}
        onConfirm={() => {
          onResetAllProgress?.();
          setResetModalOpen(false);
          setDataStatus({ type: 'success', message: 'Local progress and CTF flags have been reset.' });
        }}
      />
    </div>
  );
}
