import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { CourseTopic, UserProfile } from '../types';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawPublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ?? '';

function isPlaceholderValue(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    lower.includes('your-project-ref') ||
    lower.includes('your_supabase_') ||
    lower.includes('my_supabase_') ||
    lower.includes('replace_me')
  );
}

const isUrlValid = rawUrl.startsWith('https://') && !isPlaceholderValue(rawUrl);
const isKeyValid = rawPublishableKey.length > 10 && !isPlaceholderValue(rawPublishableKey);

export const missingSupabaseEnvVars: string[] = [];
if (!rawUrl) missingSupabaseEnvVars.push('VITE_SUPABASE_URL');
if (!rawPublishableKey) missingSupabaseEnvVars.push('VITE_SUPABASE_PUBLISHABLE_KEY');

export const invalidSupabaseEnvVars: string[] = [];
if (rawUrl && !isUrlValid) invalidSupabaseEnvVars.push('VITE_SUPABASE_URL');
if (rawPublishableKey && !isKeyValid) invalidSupabaseEnvVars.push('VITE_SUPABASE_PUBLISHABLE_KEY');

export const isSupabaseConfigured = isUrlValid && isKeyValid;

export const supabaseConfigError: string | null = isSupabaseConfigured
  ? null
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

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawPublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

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
  | 'daily_challenge';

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

export function formatSupabaseAuthError(error: unknown, fallback = 'Authentication request failed.'): string {
  if (!error) return fallback;
  const rawMessage =
    typeof error === 'string'
      ? error
      : error instanceof Error
        ? error.message
        : typeof (error as { message?: unknown }).message === 'string'
          ? (error as { message: string }).message
          : fallback;

  const lower = rawMessage.toLowerCase();

  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('network')) {
    return 'Unable to reach Supabase right now. Check your internet connection and verify VITE_SUPABASE_URL.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please double-check your credentials and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address using the link sent to your inbox before signing in.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'An account with this email already exists. Try signing in or resetting your password.';
  }
  if (lower.includes('duplicate key') && lower.includes('username')) {
    return 'That username is already taken. Please choose a different username.';
  }
  if (lower.includes('password should be at least')) {
    return 'Password is too short. Use at least 8 characters with mixed case, numbers, or symbols.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many requests in a short time. Please wait a minute and try again.';
  }
  if (lower.includes('invalid api key') || lower.includes('apikey')) {
    return 'Supabase rejected the publishable key. Verify VITE_SUPABASE_PUBLISHABLE_KEY matches your project settings.';
  }
  if (lower.includes('database error saving new user')) {
    return 'Account could not initialize your profile automatically. Verify the Supabase handle_new_user() trigger migration is applied.';
  }
  return rawMessage || fallback;
}
