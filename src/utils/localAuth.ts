import type { AvatarAccent, CourseTopic, LocalAccountRecord, PasswordStrength } from '../types';

export const ACCOUNTS_STORAGE_KEY = 'cyberarena_accounts_v1';
export const FAILED_ATTEMPTS_STORAGE_KEY = 'cyberarena_auth_attempts_v1';
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 30_000; // 30-second cooldown after repeated failures
export const PBKDF2_ITERATIONS = 100_000;

export const AVATAR_ACCENT_STYLES: Record<
  AvatarAccent,
  { label: string; bg: string; border: string; text: string; ring: string }
> = {
  cyan: {
    label: 'Cyan',
    bg: 'bg-cyan-500/20',
    border: 'border-cyan-400/60',
    text: 'text-cyan-200',
    ring: 'bg-cyan-400',
  },
  blue: {
    label: 'Blue',
    bg: 'bg-blue-500/20',
    border: 'border-blue-400/60',
    text: 'text-blue-200',
    ring: 'bg-blue-500',
  },
  emerald: {
    label: 'Emerald',
    bg: 'bg-emerald-500/20',
    border: 'border-emerald-400/60',
    text: 'text-emerald-200',
    ring: 'bg-emerald-400',
  },
  indigo: {
    label: 'Indigo',
    bg: 'bg-indigo-500/20',
    border: 'border-indigo-400/60',
    text: 'text-indigo-200',
    ring: 'bg-indigo-400',
  },
  amber: {
    label: 'Amber',
    bg: 'bg-amber-500/20',
    border: 'border-amber-400/60',
    text: 'text-amber-200',
    ring: 'bg-amber-400',
  },
};

export const FOCUS_TRACK_OPTIONS: Array<{ id: CourseTopic; label: string }> = [
  { id: 'networking', label: 'Networking Fundamentals' },
  { id: 'linux', label: 'Linux Fundamentals' },
  { id: 'python', label: 'Python for Cybersecurity' },
  { id: 'web-security', label: 'Web Security Fundamentals' },
];

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,24}$/;

const COMMON_WEAK_TOKENS = [
  'password',
  'passw0rd',
  '123456',
  '12345678',
  '123456789',
  'qwerty',
  'qwertyuiop',
  'letmein',
  'welcome',
  'admin',
  'administrator',
  'root',
  'toor',
  'abc123',
  'iloveyou',
  'monkey',
  'dragon',
  'cyberarena',
  'hacker',
  'security',
  'changeme',
  'default',
  'pass123',
];

const EMAIL_DOMAIN_TYPOS: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outllok.com': 'outlook.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'iclod.com': 'icloud.com',
  'protonmial.com': 'protonmail.com',
};

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase().replace(/^@+/, '');
}

export function deriveDefaultUsername(name: string, email: string): string {
  const base = (name.trim() || email.split('@')[0] || 'learner')
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 18);
  return base.length >= 3 ? base : `cadet${Math.floor(100 + Math.random() * 899)}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatRecoveryCodeInput(value: string): string {
  const clean = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 14);
  if (clean.length <= 2) return clean;
  const prefix = clean.startsWith('CA') ? clean.slice(0, 2) : clean.slice(0, 2);
  const rest = clean.slice(2);
  const groups = rest.match(/.{1,4}/g) ?? [];
  return [prefix, ...groups].join('-');
}

export interface FieldValidation {
  valid: boolean;
  message: string | null;
  suggestionValue?: string;
}

export function validateNameField(name: string): FieldValidation {
  const trimmed = name.trim();
  if (!trimmed) {
    return { valid: false, message: 'Enter your full name.' };
  }
  if (trimmed.length < 2) {
    return { valid: false, message: 'Name must be at least 2 characters.' };
  }
  if (trimmed.length > 64) {
    return { valid: false, message: 'Name must be 64 characters or fewer.' };
  }
  return { valid: true, message: null };
}

export function validateUsernameField(
  rawUsername: string,
  options?: { checkAvailability?: boolean; excludeUserId?: string },
): FieldValidation {
  const cleaned = normalizeUsername(rawUsername);
  if (!cleaned) {
    return { valid: false, message: 'Choose a username handle.' };
  }
  if (cleaned.length < 3) {
    return { valid: false, message: 'At least 3 characters required.' };
  }
  if (cleaned.length > 24) {
    return { valid: false, message: 'Maximum 24 characters allowed.' };
  }
  if (!USERNAME_PATTERN.test(cleaned)) {
    return { valid: false, message: 'Use only letters, numbers, dots, underscores, or hyphens.' };
  }
  if (/^[._-]|[._-]$/.test(cleaned)) {
    return { valid: false, message: 'Cannot start or end with a dot, underscore, or hyphen.' };
  }
  if (options?.checkAvailability) {
    const accounts = readStoredAccounts();
    const taken = accounts.some(
      (acc) => acc.username === cleaned && acc.id !== options.excludeUserId,
    );
    if (taken) {
      return { valid: false, message: 'Already taken on this browser.' };
    }
  }
  return { valid: true, message: 'Available' };
}

export function validateEmailField(
  rawEmail: string,
  options?: { checkDuplicate?: boolean },
): FieldValidation {
  const trimmed = normalizeEmail(rawEmail);
  if (!trimmed) {
    return { valid: false, message: 'Enter your email address.' };
  }
  if (/\s/.test(rawEmail.trim())) {
    return { valid: false, message: 'Email addresses cannot contain spaces.' };
  }
  if (!trimmed.includes('@')) {
    return { valid: false, message: 'Include an "@" symbol (e.g. name@domain.com).' };
  }
  const [localPart, domainPart] = trimmed.split('@');
  if (!localPart) {
    return { valid: false, message: 'Add your username before the "@".' };
  }
  if (!domainPart || !domainPart.includes('.')) {
    return { valid: false, message: 'Include a valid domain (e.g. gmail.com).' };
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return { valid: false, message: 'Please enter a valid email address.' };
  }

  const typoFix = EMAIL_DOMAIN_TYPOS[domainPart];
  if (typoFix) {
    return {
      valid: true,
      message: `Did you mean ${localPart}@${typoFix}?`,
      suggestionValue: `${localPart}@${typoFix}`,
    };
  }

  if (options?.checkDuplicate) {
    const exists = readStoredAccounts().some((acc) => acc.email === trimmed);
    if (exists) {
      return {
        valid: false,
        message: 'An account with this email already exists locally.',
      };
    }
  }

  return { valid: true, message: null };
}

export function validateIdentifierField(rawIdentifier: string): {
  valid: boolean;
  kind: 'empty' | 'email' | 'username' | 'invalid';
  message: string | null;
} {
  const trimmed = rawIdentifier.trim();
  if (!trimmed) return { valid: false, kind: 'empty', message: null };
  if (trimmed.includes('@') && !trimmed.startsWith('@')) {
    const emailCheck = validateEmailField(trimmed);
    return {
      valid: emailCheck.valid,
      kind: emailCheck.valid ? 'email' : 'invalid',
      message: emailCheck.valid ? 'Email format recognized' : emailCheck.message,
    };
  }
  const handle = normalizeUsername(trimmed);
  if (USERNAME_PATTERN.test(handle)) {
    return { valid: true, kind: 'username', message: `Username handle @${handle}` };
  }
  return {
    valid: false,
    kind: 'invalid',
    message: 'Enter a valid email or username (3–24 chars).',
  };
}

function hasSequentialRun(value: string): boolean {
  const lower = value.toLowerCase();
  const sequences = ['abcdefghijklmnopqrstuvwxyz', '0123456789', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  for (let i = 0; i <= lower.length - 4; i++) {
    const chunk = lower.slice(i, i + 4);
    const reversed = chunk.split('').reverse().join('');
    if (sequences.some((seq) => seq.includes(chunk) || seq.includes(reversed))) {
      return true;
    }
  }
  return false;
}

function formatCrackTime(entropyBits: number): string {
  if (entropyBits <= 0) return '—';
  // Conservative offline estimate assuming 10^9 guesses/sec against weak storage;
  // PBKDF2-100k dramatically slows real attacks even further.
  const effectiveEntropy = Math.max(0, entropyBits - 1);
  const seconds = Math.pow(2, effectiveEntropy) / 1e7;

  if (seconds < 1) return 'Instant';
  if (seconds < 60) return `${Math.round(seconds)} sec`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} min`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 2_592_000) return `${Math.round(seconds / 86400)} days`;
  if (seconds < 31_536_000) return `${Math.round(seconds / 2_592_000)} months`;
  const years = seconds / 31_536_000;
  if (years < 1000) return `${Math.round(years)} years`;
  if (years < 1_000_000) return `${Math.round(years / 1000)}k+ years`;
  return 'Centuries+';
}

export interface PasswordContext {
  name?: string;
  username?: string;
  email?: string;
}

export function evaluatePasswordStrength(
  password: string,
  context?: PasswordContext,
): PasswordStrength {
  const lower = password.toLowerCase();

  const checks = {
    length: password.length >= 8,
    longLength: password.length >= 12,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
    noCommonPattern: true,
    noPersonalInfo: true,
  };

  const warnings: string[] = [];

  if (password.length > 0) {
    const matchedCommon = COMMON_WEAK_TOKENS.some((token) => lower.includes(token));
    const hasRepeat = /(.)\1{3,}/.test(password);
    const hasSequence = hasSequentialRun(password);

    if (matchedCommon || hasRepeat || hasSequence) {
      checks.noCommonPattern = false;
      if (matchedCommon) warnings.push('Avoid common words or leaked password patterns.');
      if (hasRepeat) warnings.push('Avoid 4+ repeated characters in a row.');
      if (hasSequence) warnings.push('Avoid keyboard or sequential runs like "1234" or "abcd".');
    }

    const personalTokens: string[] = [];
    if (context?.username) {
      const u = normalizeUsername(context.username);
      if (u.length >= 3) personalTokens.push(u);
    }
    if (context?.email) {
      const local = normalizeEmail(context.email).split('@')[0];
      if (local && local.length >= 3) personalTokens.push(local);
    }
    if (context?.name) {
      for (const part of context.name.trim().toLowerCase().split(/\s+/)) {
        if (part.length >= 3) personalTokens.push(part);
      }
    }

    if (personalTokens.some((tok) => lower.includes(tok))) {
      checks.noPersonalInfo = false;
      warnings.push('Do not include your name, username, or email inside your password.');
    }

    if (/^\s|\s$/.test(password)) {
      warnings.push('Leading or trailing spaces are easy to miss when signing in.');
    }
  }

  // Estimate character pool entropy
  let poolSize = 0;
  if (checks.lowercase) poolSize += 26;
  if (checks.uppercase) poolSize += 26;
  if (checks.number) poolSize += 10;
  if (checks.symbol) poolSize += 32;

  let entropyBits =
    password.length > 0 && poolSize > 0 ? Math.round(password.length * Math.log2(poolSize)) : 0;

  if (!checks.noCommonPattern) entropyBits = Math.max(8, Math.round(entropyBits * 0.55));
  if (!checks.noPersonalInfo) entropyBits = Math.max(8, Math.round(entropyBits * 0.65));

  // Score calculation (0..4)
  let score = 0;
  if (password.length > 0) {
    if (checks.length) score += 1;
    if (checks.uppercase && checks.lowercase) score += 1;
    if (checks.number) score += 1;
    if (checks.symbol) score += 1;
    if (checks.longLength && entropyBits >= 64 && checks.noCommonPattern && checks.noPersonalInfo) {
      score = 4;
    } else if (score === 4 && (!checks.noCommonPattern || !checks.noPersonalInfo || !checks.longLength)) {
      score = 3;
    }
    if (!checks.noCommonPattern && score > 2) score = 2;
    if (!checks.length && score > 1) score = 1;
    if (password.length < 6) score = 0;
  }

  const labels: Record<number, PasswordStrength['label']> = {
    0: 'Very Weak',
    1: 'Weak',
    2: 'Fair',
    3: 'Strong',
    4: 'Very Strong',
  };

  const percent =
    password.length === 0 ? 0 : Math.min(100, Math.round(Math.max(10, (entropyBits / 80) * 100)));

  let suggestion = 'Use 12+ characters combining upper, lower, numbers, and symbols.';
  if (password.length === 0) {
    suggestion = 'Start typing or generate a random 16-character password.';
  } else if (!checks.noPersonalInfo) {
    suggestion = 'Remove personal details like your name or email prefix.';
  } else if (!checks.noCommonPattern) {
    suggestion = 'Replace predictable words or sequences with random characters.';
  } else if (!checks.length) {
    suggestion = `Add at least ${8 - password.length} more character${8 - password.length === 1 ? '' : 's'}.`;
  } else if (!checks.uppercase || !checks.lowercase) {
    suggestion = 'Mix uppercase and lowercase letters to expand keyspace.';
  } else if (!checks.number) {
    suggestion = 'Add a digit (0–9) to strengthen resistance.';
  } else if (!checks.symbol) {
    suggestion = 'Add a symbol (!@#$%^&*) for extra entropy.';
  } else if (!checks.longLength) {
    suggestion = `Add ${12 - password.length} more character${12 - password.length === 1 ? '' : 's'} to reach Very Strong.`;
  } else {
    suggestion = 'Excellent entropy. Store it in a password manager.';
  }

  return {
    score,
    percent,
    label: labels[score],
    entropyBits,
    crackTimeLabel: formatCrackTime(entropyBits),
    checks,
    warnings,
    suggestion,
  };
}

export function generateStrongPassword(length = 16): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*-_=+?';
  const all = upper + lower + digits + symbols;

  const pick = (charset: string) => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return charset[arr[0] % charset.length];
  };

  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < length) {
    chars.push(pick(all));
  }

  // Fisher-Yates shuffle with CSPRNG
  for (let i = chars.length - 1; i > 0; i--) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    const j = arr[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.length % 2 === 0 ? hex : '';
  const result = new Uint8Array(clean.length / 2);
  for (let i = 0; i < result.length; i++) {
    result[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return result;
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function generateSaltHex(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

export function generateAccountId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return `acct_${bytesToHex(bytes)}`;
}

export function generateRecoveryCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]);
  return `CA-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`;
}

export async function deriveSecretHash(secret: string, saltHex: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Secure Web Crypto API is unavailable in this browser context.');
  }
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  );
  const saltBytes = hexToBytes(saltHex);
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return bytesToHex(new Uint8Array(derivedBits));
}

export async function verifySecretHash(
  secret: string,
  saltHex: string,
  expectedHashHex: string,
): Promise<boolean> {
  const computed = await deriveSecretHash(secret, saltHex);
  return constantTimeEqualHex(computed, expectedHashHex);
}

export function readStoredAccounts(): LocalAccountRecord[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocalAccountRecord =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.username === 'string' &&
        typeof item.email === 'string' &&
        typeof item.passwordSalt === 'string' &&
        typeof item.passwordHash === 'string' &&
        typeof item.recoverySalt === 'string' &&
        typeof item.recoveryHash === 'string',
    );
  } catch {
    return [];
  }
}

export function writeStoredAccounts(accounts: LocalAccountRecord[]): void {
  try {
    window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors in restricted browser environments.
  }
}

interface FailedAttemptState {
  count: number;
  lockedUntil: number | null;
}

function readAttemptMap(): Record<string, FailedAttemptState> {
  try {
    const raw = window.localStorage.getItem(FAILED_ATTEMPTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, FailedAttemptState>) : {};
  } catch {
    return {};
  }
}

function writeAttemptMap(map: Record<string, FailedAttemptState>): void {
  try {
    window.localStorage.setItem(FAILED_ATTEMPTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors.
  }
}

export function getFailedAttemptCount(identifier: string): number {
  const key = identifier.trim().toLowerCase().replace(/^@+/, '');
  if (!key) return 0;
  const entry = readAttemptMap()[key];
  if (!entry) return 0;
  if (entry.lockedUntil && entry.lockedUntil <= Date.now()) return 0;
  return entry.count;
}

export function getLockoutRemainingSeconds(identifier: string): number {
  const key = identifier.trim().toLowerCase().replace(/^@+/, '');
  if (!key) return 0;
  const entry = readAttemptMap()[key];
  if (!entry?.lockedUntil) return 0;
  const remainingMs = entry.lockedUntil - Date.now();
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
}

export function recordFailedAttempt(identifier: string): {
  attemptsLeft: number;
  lockedSeconds: number;
} {
  const key = identifier.trim().toLowerCase().replace(/^@+/, '');
  const map = readAttemptMap();
  const prev = map[key] ?? { count: 0, lockedUntil: null };
  const expired = prev.lockedUntil !== null && prev.lockedUntil <= Date.now();
  const count = expired ? 1 : prev.count + 1;

  if (count >= MAX_FAILED_ATTEMPTS) {
    map[key] = {
      count,
      lockedUntil: Date.now() + LOCKOUT_DURATION_MS,
    };
    writeAttemptMap(map);
    return {
      attemptsLeft: 0,
      lockedSeconds: Math.ceil(LOCKOUT_DURATION_MS / 1000),
    };
  }

  map[key] = { count, lockedUntil: null };
  writeAttemptMap(map);
  return {
    attemptsLeft: Math.max(0, MAX_FAILED_ATTEMPTS - count),
    lockedSeconds: 0,
  };
}

export function clearFailedAttempts(identifier: string): void {
  const key = identifier.trim().toLowerCase().replace(/^@+/, '');
  const map = readAttemptMap();
  if (key in map) {
    delete map[key];
    writeAttemptMap(map);
  }
}
