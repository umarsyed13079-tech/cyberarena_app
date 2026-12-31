import type { PostHog } from 'posthog-js';

type PostHogClient = Pick<
  PostHog,
  'capture' | 'identify' | 'reset' | 'opt_in_capturing' | 'opt_out_capturing'
>;

export const POSTHOG_OPT_OUT_KEY = 'cyberarena_analytics_opt_out_v1';
export const POSTHOG_CONSENT_KEY = 'cyberarena_analytics_consent_v1';
export type AnalyticsConsentStatus = 'granted' | 'denied' | null;
const DEFAULT_POSTHOG_HOST = 'https://us.i.posthog.com';
const MAX_QUEUED_EVENTS = 40;
const DEFAULT_DEDUP_WINDOW_MS = 2_000;
const PAGEVIEW_DEDUP_WINDOW_MS = 60_000;

export type ProductEventName =
  | 'user_signed_up'
  | 'user_logged_in'
  | 'onboarding_completed'
  | 'learning_path_opened'
  | 'room_started'
  | 'room_completed'
  | 'practice_lab_started'
  | 'practice_lab_completed'
  | 'ctf_started'
  | 'ctf_completed'
  | 'academy_opened'
  | 'appsec_lab_opened'
  | 'community_opened'
  | 'dashboard_opened';

export type SafePropertyValue = string | number | boolean;
export type SafeEventProperties = Record<string, SafePropertyValue | undefined>;

interface QueuedEvent {
  type: 'event' | 'pageview' | 'identify' | 'reset';
  name?: ProductEventName | '$pageview';
  properties?: Record<string, SafePropertyValue>;
  userId?: string;
}

const SENSITIVE_KEYS = new Set([
  'email',
  'password',
  'new_password',
  'current_password',
  'token',
  'access_token',
  'refresh_token',
  'secret',
  'api_key',
  'apikey',
  'authorization',
  'cookie',
  'ip',
  'ip_address',
  'flag',
  'answer',
  'name',
  'full_name',
  'display_name',
  'username',
  'phone',
  'recovery_code',
]);

function isPlaceholder(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    lower.includes('your_posthog') ||
    lower.includes('replace_me') ||
    lower.includes('placeholder') ||
    lower === 'phc_xxx'
  );
}

const rawKey = (import.meta.env.VITE_POSTHOG_KEY as string | undefined)?.trim() ?? '';
const rawHost =
  (import.meta.env.VITE_POSTHOG_HOST as string | undefined)?.trim() || DEFAULT_POSTHOG_HOST;

function resolveValidHost(candidate: string): string {
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:') return DEFAULT_POSTHOG_HOST;
    return parsed.origin;
  } catch {
    return DEFAULT_POSTHOG_HOST;
  }
}

function looksLikePersonalPostHogKey(value: string): boolean {
  return value.toLowerCase().startsWith('phx_');
}

export const posthogHost = resolveValidHost(rawHost);
export const isPostHogConfigured =
  rawKey.length > 8 && !isPlaceholder(rawKey) && !looksLikePersonalPostHogKey(rawKey);

if (looksLikePersonalPostHogKey(rawKey) && typeof console !== 'undefined') {
  console.warn(
    '[CyberArena] Unsafe configuration blocked: VITE_POSTHOG_KEY appears to be a personal API key (phx_*). Use your public project key (phc_*) instead.',
  );
}

let client: PostHogClient | null = null;
let initScheduled = false;
let initStarted = false;
let initFailed = false;
let identifiedUserId: string | null = null;
let lastPageviewKey = '';
let lastPageviewAt = 0;

const eventQueue: QueuedEvent[] = [];
const recentEventTimestamps = new Map<string, number>();
const oncePerSessionKeys = new Set<string>();

function getLocalStorageSafe(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function browserSignalsOptOut(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    globalPrivacyControl?: boolean;
    msDoNotTrack?: string;
  };
  if (nav.globalPrivacyControl === true) return true;
  if (navigator.doNotTrack === '1' || nav.msDoNotTrack === '1') return true;
  return false;
}

export function getAnalyticsConsent(): AnalyticsConsentStatus {
  const local = getLocalStorageSafe();
  const explicit = local?.getItem(POSTHOG_CONSENT_KEY);
  if (explicit === 'granted' || explicit === 'denied') return explicit;
  // Honor legacy opt-out key if a visitor previously disabled analytics.
  if (local?.getItem(POSTHOG_OPT_OUT_KEY) === 'true') return 'denied';
  return null;
}

export function shouldPromptForAnalyticsConsent(): boolean {
  if (typeof window === 'undefined' || !isPostHogConfigured) return false;
  if (browserSignalsOptOut()) return false;
  return getAnalyticsConsent() === null;
}

export function setAnalyticsConsent(status: 'granted' | 'denied'): void {
  const local = getLocalStorageSafe();
  try {
    local?.setItem(POSTHOG_CONSENT_KEY, status);
    local?.setItem(POSTHOG_OPT_OUT_KEY, status === 'denied' ? 'true' : 'false');
  } catch {
    // Ignore storage access errors.
  }

  if (status === 'denied') {
    eventQueue.length = 0;
    identifiedUserId = null;
    lastPageviewKey = '';
    lastPageviewAt = 0;
    oncePerSessionKeys.clear();
    recentEventTimestamps.clear();
    client?.opt_out_capturing();
    client?.reset();
    return;
  }

  if (browserSignalsOptOut()) return;
  if (client) {
    client.opt_in_capturing();
  } else if (isPostHogConfigured) {
    schedulePostHogInit();
  }
}

export function isPostHogOptedOut(): boolean {
  if (browserSignalsOptOut()) return true;
  return getAnalyticsConsent() !== 'granted';
}

export function setPostHogOptOut(optedOut: boolean): void {
  setAnalyticsConsent(optedOut ? 'denied' : 'granted');
}

export function isPostHogActive(): boolean {
  return isPostHogConfigured && !isPostHogOptedOut() && !initFailed;
}

function sanitizeProperties(raw?: SafeEventProperties): Record<string, SafePropertyValue> {
  const clean: Record<string, SafePropertyValue> = {};
  if (!raw) return clean;
  for (const [key, value] of Object.entries(raw)) {
    if (value === undefined) continue;
    const normalizedKey = key.trim().toLowerCase();
    if (!normalizedKey || SENSITIVE_KEYS.has(normalizedKey)) continue;
    if (typeof value === 'string') {
      // Never accidentally send email-like strings as properties
      if (value.includes('@') && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) continue;
      clean[key.slice(0, 48)] = value.slice(0, 120);
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      clean[key.slice(0, 48)] = value;
    } else if (typeof value === 'boolean') {
      clean[key.slice(0, 48)] = value;
    }
  }
  return clean;
}

function enqueue(item: QueuedEvent): void {
  if (eventQueue.length >= MAX_QUEUED_EVENTS) {
    eventQueue.shift();
  }
  eventQueue.push(item);
}

function flushQueue(instance: PostHogClient): void {
  while (eventQueue.length > 0) {
    const item = eventQueue.shift();
    if (!item) break;
    if (item.type === 'reset') {
      instance.reset();
    } else if (item.type === 'identify' && item.userId) {
      instance.identify(item.userId, item.properties);
    } else if (item.name) {
      instance.capture(item.name, item.properties);
    }
  }
}

async function initializePostHogNow(): Promise<void> {
  if (typeof window === 'undefined' || client || initStarted || initFailed) return;
  if (!isPostHogConfigured || isPostHogOptedOut()) return;

  initStarted = true;
  try {
    const mod = await import('posthog-js');
    const posthog = mod.default;
    // Double-check consent/opt-out after async import resolves
    if (isPostHogOptedOut()) {
      eventQueue.length = 0;
      initStarted = false;
      return;
    }
    posthog.init(rawKey, {
      api_host: posthogHost,
      person_profiles: 'identified_only',
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      disable_session_recording: true,
      disable_surveys: true,
      respect_dnt: true,
      persistence: 'localStorage+cookie',
      mask_all_text: true,
      mask_all_element_attributes: true,
      property_denylist: ['$ip'],
      loaded: (instance) => {
        client = instance;
        flushQueue(instance);
      },
    });
    // Fallback if loaded callback is synchronous or skipped
    if (!client) {
      client = posthog;
      flushQueue(posthog);
    }
  } catch {
    initFailed = true;
    eventQueue.length = 0;
  }
}

/**
 * Defers PostHog SDK download and initialization until browser idle time
 * so it never blocks initial render, LCP, or early interactions.
 */
export function schedulePostHogInit(): void {
  if (
    typeof window === 'undefined' ||
    initScheduled ||
    initStarted ||
    client ||
    !isPostHogActive()
  ) {
    return;
  }

  initScheduled = true;
  const start = () => {
    initScheduled = false;
    void initializePostHogNow();
  };

  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number;
  };
  if (typeof w.requestIdleCallback === 'function') {
    w.requestIdleCallback(start, { timeout: 2500 });
  } else {
    window.setTimeout(start, 1200);
  }
}

/**
 * Captures a single privacy-safe product analytics event with duplicate prevention.
 */
export function captureProductEvent(
  eventName: ProductEventName,
  properties?: SafeEventProperties,
  options?: {
    /** Deduplicates matching keys inside a rolling window (ms). */
    dedupKey?: string;
    dedupWindowMs?: number;
    /** Ensures this event key fires at most once per browser session. */
    oncePerSessionKey?: string;
  },
): void {
  if (typeof window === 'undefined' || !isPostHogActive()) return;

  if (options?.oncePerSessionKey) {
    const sk = `${eventName}:${options.oncePerSessionKey}`;
    if (oncePerSessionKeys.has(sk)) return;
    oncePerSessionKeys.add(sk);
  }

  const safeProps = sanitizeProperties({
    event_category: properties?.event_category ?? 'product',
    ...properties,
  });

  const now = Date.now();
  const dedupKey = options?.dedupKey ?? `${eventName}:${JSON.stringify(safeProps)}`;
  const windowMs = options?.dedupWindowMs ?? DEFAULT_DEDUP_WINDOW_MS;
  const prevAt = recentEventTimestamps.get(dedupKey) ?? 0;
  if (now - prevAt < windowMs) return;
  recentEventTimestamps.set(dedupKey, now);

  if (client) {
    client.capture(eventName, safeProps);
  } else {
    enqueue({ type: 'event', name: eventName, properties: safeProps });
    schedulePostHogInit();
  }
}

/**
 * Captures a deduplicated SPA `$pageview` event (60s per path).
 */
export function capturePostHogPageView(
  path: string,
  properties?: SafeEventProperties,
): void {
  if (typeof window === 'undefined' || !isPostHogActive()) return;

  const cleanPath = path.split('?')[0]?.split('#')[0]?.trim().replace(/\/+$/, '') || '/';
  const now = Date.now();
  if (lastPageviewKey === cleanPath && now - lastPageviewAt < PAGEVIEW_DEDUP_WINDOW_MS) return;
  lastPageviewKey = cleanPath;
  lastPageviewAt = now;

  const safeProps = sanitizeProperties({
    $current_url: `${window.location.origin}${cleanPath}`,
    path: cleanPath,
    event_category: 'navigation',
    ...properties,
  });

  if (client) {
    client.capture('$pageview', safeProps);
  } else {
    enqueue({ type: 'pageview', name: '$pageview', properties: safeProps });
    schedulePostHogInit();
  }
}

/**
 * Associates subsequent product events with an opaque user ID only (never email, name, or username).
 */
export function identifyPostHogUser(
  userId: string,
  traits?: { focusTrack?: string; isReturning?: boolean },
): void {
  if (typeof window === 'undefined' || !isPostHogActive()) return;
  const safeId = userId.trim();
  if (!safeId || safeId.includes('@') || identifiedUserId === safeId) return;
  identifiedUserId = safeId;

  const safeTraits = sanitizeProperties({
    focus_track: traits?.focusTrack,
    is_returning: traits?.isReturning,
  });

  if (client) {
    client.identify(safeId, safeTraits);
  } else {
    enqueue({ type: 'identify', userId: safeId, properties: safeTraits });
    schedulePostHogInit();
  }
}

/**
 * Clears PostHog identity and session-scoped dedup markers on sign-out.
 */
export function resetPostHogUser(): void {
  identifiedUserId = null;
  lastPageviewKey = '';
  lastPageviewAt = 0;
  oncePerSessionKeys.clear();
  recentEventTimestamps.clear();

  if (client) {
    client.reset();
  } else if (isPostHogActive()) {
    enqueue({ type: 'reset' });
  }
}
