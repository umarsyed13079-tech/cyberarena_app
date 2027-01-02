import type { PostHog } from 'posthog-js';

type PostHogClient = Pick<
  PostHog,
  'capture' | 'identify' | 'reset' | 'opt_in_capturing' | 'opt_out_capturing' | 'has_opted_out_capturing'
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
  sendInstantly?: boolean;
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

const rawKey = stripSurroundingQuotes((import.meta.env.VITE_POSTHOG_KEY as string | undefined) ?? '');
const rawHost =
  stripSurroundingQuotes((import.meta.env.VITE_POSTHOG_HOST as string | undefined) ?? '') ||
  DEFAULT_POSTHOG_HOST;

function resolveValidHost(candidate: string): string {
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:') return DEFAULT_POSTHOG_HOST;
    if (parsed.origin === 'https://us.posthog.com' || parsed.origin === 'https://app.posthog.com') {
      return 'https://us.i.posthog.com';
    }
    if (parsed.origin === 'https://eu.posthog.com') {
      return 'https://eu.i.posthog.com';
    }
    return parsed.origin;
  } catch {
    return DEFAULT_POSTHOG_HOST;
  }
}

function resolveUiHost(apiOrigin: string): string | undefined {
  if (apiOrigin === 'https://us.i.posthog.com') return 'https://us.posthog.com';
  if (apiOrigin === 'https://eu.i.posthog.com') return 'https://eu.posthog.com';
  return undefined;
}

function looksLikePersonalPostHogKey(value: string): boolean {
  return value.toLowerCase().startsWith('phx_');
}

export const posthogHost = resolveValidHost(rawHost);
export const isPostHogConfigured =
  rawKey.length > 8 && !isPlaceholder(rawKey) && !looksLikePersonalPostHogKey(rawKey);

if (typeof console !== 'undefined') {
  if (looksLikePersonalPostHogKey(rawKey)) {
    console.warn(
      '[CyberArena] Unsafe configuration blocked: VITE_POSTHOG_KEY appears to be a personal API key (phx_*). Use your public project key (phc_*) instead.',
    );
  } else if (rawKey.length > 0 && !isPlaceholder(rawKey) && !rawKey.startsWith('phc_')) {
    console.warn(
      '[CyberArena] PostHog configuration notice: VITE_POSTHOG_KEY does not start with "phc_". Verify you copied the Project API Key (not an ID or personal key).',
    );
  }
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

export function setAnalyticsConsent(
  status: 'granted' | 'denied',
  options?: { immediate?: boolean },
): void {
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
    // Always reset() BEFORE opt_out_capturing() because reset() clears stored consent state.
    client?.reset();
    client?.opt_out_capturing();
    return;
  }

  if (browserSignalsOptOut()) return;
  if (client) {
    client.opt_in_capturing({ captureEventName: false });
  } else if (isPostHogConfigured) {
    if (options?.immediate) {
      void initializePostHogNow();
    } else {
      schedulePostHogInit();
    }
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
  if (!isPostHogActive()) {
    eventQueue.length = 0;
    return;
  }
  if (instance.has_opted_out_capturing()) {
    instance.opt_in_capturing({ captureEventName: false });
  }
  while (eventQueue.length > 0) {
    const item = eventQueue.shift();
    if (!item) break;
    if (item.type === 'reset') {
      instance.reset();
      if (isPostHogActive() && instance.has_opted_out_capturing()) {
        instance.opt_in_capturing({ captureEventName: false });
      }
    } else if (item.type === 'identify' && item.userId) {
      instance.identify(item.userId, item.properties);
    } else if (item.name) {
      instance.capture(
        item.name,
        item.properties,
        item.sendInstantly ? { send_instantly: true } : undefined,
      );
    }
  }
}

async function initializePostHogNow(): Promise<void> {
  if (typeof window === 'undefined' || client || initStarted || initFailed) return;
  if (!isPostHogConfigured || isPostHogOptedOut()) return;

  initStarted = true;
  try {
    const mod = await import('posthog-js');
    const posthog = mod.default ?? mod.posthog;
    if (!posthog || typeof posthog.init !== 'function') {
      throw new Error('PostHog SDK default export did not expose init().');
    }
    // Double-check consent/opt-out after async import resolves
    if (isPostHogOptedOut()) {
      eventQueue.length = 0;
      initStarted = false;
      return;
    }
    const finalize = (instance: PostHogClient) => {
      if (isPostHogOptedOut()) {
        eventQueue.length = 0;
        instance.reset();
        instance.opt_out_capturing();
        client = instance;
        return;
      }
      // Sync PostHog's internal consent flag with explicit CyberArena opt-in
      // so a prior Decline or legacy opt-out key never silently drops events.
      if (instance.has_opted_out_capturing()) {
        instance.opt_in_capturing({ captureEventName: false });
      }
      client = instance;
      flushQueue(instance);
    };
    const uiHost = resolveUiHost(posthogHost);
    posthog.init(rawKey, {
      api_host: posthogHost,
      ...(uiHost ? { ui_host: uiHost } : {}),
      person_profiles: 'identified_only',
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_external_dependency_loading: true,
      respect_dnt: true,
      persistence: 'localStorage+cookie',
      mask_all_text: true,
      mask_all_element_attributes: true,
      property_denylist: ['$ip'],
      request_queue_config: { flush_interval_ms: 1000 },
      loaded: finalize,
    });
    // Fallback if loaded callback is synchronous or skipped
    if (!client) {
      finalize(posthog);
    }
  } catch (err) {
    initFailed = true;
    eventQueue.length = 0;
    if (typeof console !== 'undefined') {
      console.warn(
        '[CyberArena] PostHog failed to initialize:',
        err instanceof Error ? err.message : 'Unknown error',
      );
    }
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
    if (client.has_opted_out_capturing()) {
      client.opt_in_capturing({ captureEventName: false });
    }
    client.capture('$pageview', safeProps, { send_instantly: true });
  } else {
    enqueue({ type: 'pageview', name: '$pageview', properties: safeProps, sendInstantly: true });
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
