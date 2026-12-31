import type { RoomPathId } from '../data/roomsData';

export type ExperienceLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface OnboardingSelection {
  level: ExperienceLevel;
  interest: RoomPathId;
  interests?: RoomPathId[];
  completedAt: string;
}

export const WELCOME_SEEN_KEY = 'cyberarena_welcome_seen_v1';
export const ONBOARDING_PREFS_KEY = 'cyberarena_onboarding_v1';

export function saveOnboardingSelection(selection: OnboardingSelection): void {
  try {
    window.localStorage.setItem(WELCOME_SEEN_KEY, 'true');
    window.localStorage.setItem(ONBOARDING_PREFS_KEY, JSON.stringify(selection));
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}

export function markWelcomeSeen(): void {
  try {
    window.localStorage.setItem(WELCOME_SEEN_KEY, 'true');
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}

export function hasSeenWelcome(): boolean {
  try {
    return window.localStorage.getItem(WELCOME_SEEN_KEY) === 'true';
  } catch {
    return false;
  }
}
