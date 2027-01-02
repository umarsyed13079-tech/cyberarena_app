import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { CourseTopic, UserProfile } from '../types';

function stripSurroundingQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

const rawUrl = stripSurroundingQuotes((import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '');
const rawPublishableKey = stripSurroundingQuotes(
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ?? '',
);

export const AUTH_PERSIST_MODE_KEY = 'cyberarena_auth_persist_mode';
export type AuthPersistMode = 'local' | 'session';

function isPlaceholderValue(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    lower.includes('your-project-ref') ||
    lower.includes('your_supabase_') ||
    lower.includes('my_supabase_') ||
    lower.includes('replace_me')
  );
}

/**
 * Guards against accidentally deploying a Supabase secret / service_role key in VITE_* vars.
 * Never logs or returns the key itself.
 */
export function looksLikeServiceRoleKey(key: string): boolean {
  const trimmed = key.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('sb_secret_')) return true;
  const parts = trimmed.split('.');
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const decoded =
      typeof atob === 'function'
        ? atob(padded)
        : Buffer.from(padded, 'base64').toString('utf8');
    const payload = JSON.parse(decoded) as { role?: unknown };
    return payload.role === 'service_role';
  } catch {
    return false;
  }
}

function isValidHttpsUrl(value: string): boolean {
  if (!value || /\s/.test(value)) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

const isUrlValid = isValidHttpsUrl(rawUrl) && !isPlaceholderValue(rawUrl);
const isKeyServiceRole = looksLikeServiceRoleKey(rawPublishableKey);
const isKeyValid =
  rawPublishableKey.length > 10 && !isPlaceholderValue(rawPublishableKey) && !isKeyServiceRole;

export const missingSupabaseEnvVars: string[] = [];
if (!rawUrl) missingSupabaseEnvVars.push('VITE_SUPABASE_URL');
if (!rawPublishableKey) missingSupabaseEnvVars.push('VITE_SUPABASE_PUBLISHABLE_KEY');

export const invalidSupabaseEnvVars: string[] = [];
if (rawUrl && !isUrlValid) invalidSupabaseEnvVars.push('VITE_SUPABASE_URL');
if (rawPublishableKey && !isKeyValid) invalidSupabaseEnvVars.push('VITE_SUPABASE_PUBLISHABLE_KEY');

const isSupabaseConfigValid = isUrlValid && isKeyValid;

function getStorageSafe(kind: AuthPersistMode): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function getAuthPersistMode(): AuthPersistMode {
  const local = getStorageSafe('local');
  try {
    const stored = local?.getItem(AUTH_PERSIST_MODE_KEY);
    return stored === 'session' ? 'session' : 'local';
  } catch {
    return 'local';
  }
}

function isSupabaseAuthKey(key: string): boolean {
  return key.startsWith('sb-') && (key.includes('-auth-token') || key.includes('-code-verifier'));
}

function clearSupabaseKeysFrom(storage: Storage | null): void {
  if (!storage) return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key && isSupabaseAuthKey(key)) keysToRemove.push(key);
    }
    for (const key of keysToRemove) {
      storage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors in restricted environments.
  }
}

/**
 * Selects whether Supabase Auth stores session tokens in localStorage (persistent)
 * or sessionStorage (cleared when the browser tab closes).
 */
export function setSupabaseAuthPersistence(remember: boolean): void {
  const nextMode: AuthPersistMode = remember ? 'local' : 'session';
  const local = getStorageSafe('local');
  const session = getStorageSafe('session');
  try {
    local?.setItem(AUTH_PERSIST_MODE_KEY, nextMode);
  } catch {
    // Ignore storage quota / privacy-mode errors.
  }
  clearSupabaseKeysFrom(nextMode === 'local' ? session : local);
}

export function clearSupabaseAuthStorage(): void {
  clearSupabaseKeysFrom(getStorageSafe('local'));
  clearSupabaseKeysFrom(getStorageSafe('session'));
}

const cyberArenaAuthStorage = {
  getItem(key: string): string | null {
    const mode = getAuthPersistMode();
    const primary = getStorageSafe(mode);
    const secondary = getStorageSafe(mode === 'local' ? 'session' : 'local');
    try {
      const primaryValue = primary?.getItem(key) ?? null;
      if (primaryValue !== null) return primaryValue;
      // PKCE code verifiers and in-flight flows may reside in the alternate storage
      return secondary?.getItem(key) ?? null;
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string): void {
    const mode = getAuthPersistMode();
    const primary = getStorageSafe(mode);
    const opposite = getStorageSafe(mode === 'local' ? 'session' : 'local');
    try {
      primary?.setItem(key, value);
      opposite?.removeItem(key);
    } catch {
      // Ignore storage quota / privacy-mode errors.
    }
  },
  removeItem(key: string): void {
    try {
      getStorageSafe('local')?.removeItem(key);
      getStorageSafe('session')?.removeItem(key);
    } catch {
      // Ignore storage access errors.
    }
  },
};

const createClientResult: { client: SupabaseClient | null; initError: string | null } = (() => {
  if (!isSupabaseConfigValid) return { client: null, initError: null };
  try {
    const client = createClient(rawUrl, rawPublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: cyberArenaAuthStorage,
      },
    });
    return { client, initError: null };
  } catch {
    return {
      client: null,
      initError:
        'Supabase could not be initialized. Verify VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY are valid values.',
    };
  }
})();

export const supabase: SupabaseClient | null = createClientResult.client;
export const isSupabaseConfigured = isSupabaseConfigValid && supabase !== null;

export const supabaseConfigError: string | null = isSupabaseConfigured
  ? null
  : createClientResult.initError
    ? createClientResult.initError
    : isKeyServiceRole
      ? 'Unsafe configuration blocked: VITE_SUPABASE_PUBLISHABLE_KEY appears to be a secret/service_role key. Replace it with your public anon/publishable key immediately.'
      : missingSupabaseEnvVars.length > 0 && invalidSupabaseEnvVars.length > 0
        ? `Supabase is not configured. Missing: ${missingSupabaseEnvVars.join(', ')}. Invalid or placeholder value: ${invalidSupabaseEnvVars.join(', ')}.`
        : missingSupabaseEnvVars.length > 0
          ? `Supabase is not configured. Missing required environment variable${missingSupabaseEnvVars.length > 1 ? 's' : ''}: ${missingSupabaseEnvVars.join(', ')}.`
          : `Supabase configuration is invalid or still uses placeholder values for: ${invalidSupabaseEnvVars.join(', ')}.`;

if (!isSupabaseConfigured && typeof console !== 'undefined') {
  console.warn(
    `[CyberArena] ${supabaseConfigError} Cloud authentication and cloud progress sync are disabled until both public variables are configured. Demo Cadet remains available as a local preview only.`,
  );
}

/**
 * Inspects URL query/hash for Supabase Auth callback errors (e.g., expired reset or confirmation links).
 * Returns a safe, user-friendly message without exposing raw tokens or internal parameters.
 */
export function parseAuthCallbackErrorFromLocation(
  search: string,
  hash: string,
): { hasError: boolean; message: string | null } {
  const hashClean = hash.startsWith('#') ? hash.slice(1) : hash;
  // Ignore SPA hash routes like #/courses
  const hashParams =
    hashClean.startsWith('/') || !hashClean.includes('=')
      ? new URLSearchParams()
      : new URLSearchParams(hashClean);
  const searchParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);

  const errorCode =
    hashParams.get('error_code') || searchParams.get('error_code') || '';
  const errorType = hashParams.get('error') || searchParams.get('error') || '';
  const errorDescription =
    hashParams.get('error_description') || searchParams.get('error_description') || '';

  if (!errorCode && !errorType && !errorDescription) {
    return { hasError: false, message: null };
  }

  const combined = `${errorCode} ${errorType} ${errorDescription}`.toLowerCase();
  if (combined.includes('otp_expired') || combined.includes('expired')) {
    return {
      hasError: true,
      message:
        'That verification or password reset link has expired. Please request a new link below.',
    };
  }
  if (combined.includes('access_denied') || combined.includes('invalid')) {
    return {
      hasError: true,
      message:
        'That authentication link is invalid or has already been used. Please sign in or request a new link.',
    };
  }
  return {
    hasError: true,
    message:
      'Could not complete sign-in from that link. Please try signing in again or request a fresh email link.',
  };
}

export interface SupabaseProfileRow {
  id: string;
  username: string;
  display_name: string;
  role: string;
  focus_track: string;
  referral_code: string | null;
  referred_by: string | null;
  total_xp: number;
  streak_days: number;
  created_at: string;
}

export type SupabaseProgressItemType =
  | 'lesson'
  | 'course_lab'
  | 'room'
  | 'academy_lab'
  | 'ctf'
  | 'daily_challenge'
  | 'terminal_mission'
  | 'appsec_challenge';

export interface SupabaseProgressRow {
  id?: string;
  user_id: string;
  item_type: SupabaseProgressItemType;
  item_id: string;
  xp_awarded: number;
  completed_at: string;
}

const VALID_TOPICS: CourseTopic[] = ['networking', 'linux', 'python', 'web-security'];

export function normalizeFocusTrack(value: string | null | undefined): CourseTopic {
  if (value && VALID_TOPICS.includes(value as CourseTopic)) {
    return value as CourseTopic;
  }
  return 'networking';
}

export function mapProfileRowToUser(
  row: SupabaseProfileRow,
  email: string,
  metaFallback?: { bio?: string; avatarAccent?: UserProfile['avatarAccent'] },
): UserProfile {
  const displayName = row.display_name?.trim() || row.username || email.split('@')[0] || 'Learner';
  return {
    id: row.id,
    name: displayName,
    username: row.username || 'learner',
    email,
    role: row.role === 'learner' ? 'Cybersecurity Learner' : row.role || 'Cybersecurity Learner',
    bio: metaFallback?.bio ?? '',
    focusTrack: normalizeFocusTrack(row.focus_track),
    avatarAccent: metaFallback?.avatarAccent ?? 'cyan',
    joinedAt: row.created_at || new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    isDemo: false,
    referralCode: row.referral_code ?? undefined,
    totalXp: typeof row.total_xp === 'number' ? row.total_xp : 0,
    streakDays: typeof row.streak_days === 'number' ? row.streak_days : 0,
  };
}

export function formatSupabaseAuthError(
  error: unknown,
  fallback = 'Authentication request failed. Please try again.',
): string {
  if (!error) return fallback;
  const code =
    typeof error === 'object' && error !== null && typeof (error as { code?: unknown }).code === 'string'
      ? (error as { code: string }).code.toLowerCase()
      : '';
  const rawMessage =
    typeof error === 'string'
      ? error
      : error instanceof Error
        ? error.message
        : typeof (error as { message?: unknown }).message === 'string'
          ? (error as { message: string }).message
          : fallback;

  const lower = `${code} ${rawMessage}`.toLowerCase();

  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('network')) {
    return 'Unable to reach Supabase right now. Check your internet connection and verify VITE_SUPABASE_URL.';
  }
  if (lower.includes('invalid login credentials') || lower.includes('invalid_credentials')) {
    return 'Incorrect email or password. Please double-check your credentials and try again.';
  }
  if (lower.includes('email not confirmed') || lower.includes('email_not_confirmed')) {
    return 'Please confirm your email address using the link sent to your inbox before signing in.';
  }
  if (
    lower.includes('user already registered') ||
    lower.includes('already been registered') ||
    lower.includes('user_already_exists')
  ) {
    return 'An account with this email already exists. Try signing in or resetting your password.';
  }
  if (
    (lower.includes('duplicate key') || lower.includes('unique constraint') || code === '23505') &&
    lower.includes('username')
  ) {
    return 'That username is already taken. Please choose a different username.';
  }
  if (code === '23505' || lower.includes('duplicate key') || lower.includes('unique constraint')) {
    return 'That value is already in use. Please choose a different one and try again.';
  }
  if (lower.includes('same_password') || lower.includes('should be different from the old password')) {
    return 'Your new password must be different from your current password.';
  }
  if (
    lower.includes('password should be at least') ||
    lower.includes('weak_password') ||
    lower.includes('password is known to be weak')
  ) {
    return 'Choose a stronger password (at least 8 characters with mixed case, numbers, or symbols). Avoid commonly leaked passwords.';
  }
  if (
    lower.includes('otp_expired') ||
    lower.includes('token has expired') ||
    lower.includes('email link is invalid')
  ) {
    return 'That link or verification code has expired or is invalid. Please request a new email link.';
  }
  if (
    lower.includes('jwt expired') ||
    lower.includes('refresh_token_not_found') ||
    lower.includes('invalid refresh token') ||
    lower.includes('session_not_found') ||
    lower.includes('session from session_id claim')
  ) {
    return 'Your session has expired. Please sign in again to continue.';
  }
  if (
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('over_email_send_rate_limit') ||
    lower.includes('over_request_rate_limit')
  ) {
    return 'Too many requests in a short time. Please wait a minute before trying again.';
  }
  if (lower.includes('user_banned') || lower.includes('user is banned')) {
    return 'This account is currently suspended. Contact CyberArena support if you believe this is an error.';
  }
  if (lower.includes('signup_disabled') || lower.includes('signups not allowed')) {
    return 'New account registrations are temporarily paused. Please try again later.';
  }
  if (lower.includes('invalid api key') || lower.includes('apikey')) {
    return 'Supabase rejected the publishable key. Verify VITE_SUPABASE_PUBLISHABLE_KEY matches your project settings.';
  }
  if (lower.includes('database error saving new user')) {
    return 'Account could not initialize your profile automatically. Verify the Supabase handle_new_user() trigger migration is applied.';
  }
  if (code === '42501' || lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'You do not have permission to perform that action.';
  }
  // Avoid leaking internal PostgreSQL/GoTrue stack or schema details to end users
  if (
    lower.includes('postgres') ||
    lower.includes('relation "') ||
    lower.includes('column "') ||
    lower.includes('syntax error') ||
    lower.includes('pgrst')
  ) {
    return fallback;
  }
  return rawMessage || fallback;
}
