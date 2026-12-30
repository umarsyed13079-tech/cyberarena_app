export interface EscapedCharDetail {
  char: string;
  label: string;
  entity: string;
  count: number;
  why: string;
}

export interface XssPatternFinding {
  id: string;
  label: string;
  match: string;
  severity: 'high' | 'medium';
  explanation: string;
}

export interface XssPreset {
  id: string;
  label: string;
  payload: string;
  context: string;
}

export const XSS_PRESETS: XssPreset[] = [
  {
    id: 'script-tag',
    label: '<script> alert',
    payload: '<script>alert(1)</script>',
    context: 'Classic reflected XSS trying to inject an executable script tag.',
  },
  {
    id: 'img-onerror',
    label: '<img onerror>',
    payload: '<img src=x onerror=alert(1)>',
    context: 'Event-handler XSS that triggers JavaScript when an image fails to load.',
  },
  {
    id: 'js-href',
    label: 'javascript: link',
    payload: `<a href="javascript:alert('xss')">Click here</a>`,
    context: 'URI-scheme injection that executes code when a user clicks a link.',
  },
  {
    id: 'attr-breakout',
    label: 'Attribute breakout',
    payload: `" onmouseover="alert(1)" data-x="`,
    context: 'Closes an HTML attribute quote early to inject a new event handler.',
  },
  {
    id: 'svg-onload',
    label: '<svg onload>',
    payload: '<svg/onload=alert(document.domain)>',
    context: 'Uses a slash separator and SVG onload handler to bypass naive space filters.',
  },
];

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
  '/': '&#x2F;',
};

const ESCAPE_RULES: Array<{ char: string; label: string; entity: string; why: string }> = [
  {
    char: '&',
    label: 'Ampersand',
    entity: '&amp;',
    why: 'Prevents attacker input from starting fake HTML entities (for example &lt; or &#60;) or breaking existing encoded sequences. Always escape & first.',
  },
  {
    char: '<',
    label: 'Less-than',
    entity: '&lt;',
    why: 'Stops the browser HTML parser from opening new elements such as <script>, <img>, or <svg>.',
  },
  {
    char: '>',
    label: 'Greater-than',
    entity: '&gt;',
    why: 'Prevents closing an existing tag prematurely or completing an injected HTML element.',
  },
  {
    char: '"',
    label: 'Double quote',
    entity: '&quot;',
    why: 'Keeps text trapped inside double-quoted HTML attributes like value="..." or title="..." so attackers cannot add event handlers.',
  },
  {
    char: "'",
    label: 'Single quote',
    entity: '&#x27;',
    why: 'Prevents breaking out of single-quoted HTML attributes such as data-name=\'...\'.',
  },
  {
    char: '/',
    label: 'Forward slash',
    entity: '&#x2F;',
    why: 'Helps stop closing tags like </script> or </textarea> and slash-separated bypasses such as <svg/onload=...>.',
  },
];

export function escapeHtml(input: string): string {
  return input.replace(/[&<>"'/]/g, (char) => HTML_ESCAPE_MAP[char] ?? char);
}

export function getEscapedCharBreakdown(input: string): EscapedCharDetail[] {
  return ESCAPE_RULES.map((rule) => {
    let count = 0;
    for (let i = 0; i < input.length; i += 1) {
      if (input[i] === rule.char) count += 1;
    }
    return {
      ...rule,
      count,
    };
  });
}

export function detectXssPatterns(input: string): XssPatternFinding[] {
  const findings: XssPatternFinding[] = [];
  const rules: Array<{
    id: string;
    label: string;
    pattern: RegExp;
    severity: 'high' | 'medium';
    explanation: string;
  }> = [
    {
      id: 'script',
      label: 'Executable <script> tag',
      pattern: /<\s*\/?\s*script\b/i,
      severity: 'high',
      explanation: 'A raw HTML parser would execute JavaScript inside this tag block.',
    },
    {
      id: 'event-handler',
      label: 'Inline DOM event handler',
      pattern: /\bon[a-z]+\s*=/i,
      severity: 'high',
      explanation: 'Attributes like onerror=, onload=, or onmouseover= run JavaScript automatically or on interaction.',
    },
    {
      id: 'js-uri',
      label: 'javascript: URL scheme',
      pattern: /\bjavascript\s*:/i,
      severity: 'high',
      explanation: 'In href or src attributes, javascript: executes code instead of navigating. HTML-escaping alone is not enough for URL attributes—also enforce https:/http: allowlists.',
    },
    {
      id: 'html-tag',
      label: 'Raw HTML tag syntax',
      pattern: /<\s*[a-z!]/i,
      severity: 'medium',
      explanation: 'Unescaped angle brackets let untrusted text alter the DOM structure (HTML injection / UI spoofing).',
    },
    {
      id: 'quote-breakout',
      label: 'Attribute quote character',
      pattern: /["']/,
      severity: 'medium',
      explanation: 'Unescaped quotes can escape an attribute value and let an attacker append extra attributes.',
    },
  ];

  for (const rule of rules) {
    const match = input.match(rule.pattern);
    if (match) {
      findings.push({
        id: rule.id,
        label: rule.label,
        match: match[0],
        severity: rule.severity,
        explanation: rule.explanation,
      });
    }
  }

  return findings;
}

export interface PasswordAnalysis {
  length: number;
  poolSize: number;
  rawEntropyBits: number;
  effectiveEntropyBits: number;
  penaltyBits: number;
  strengthLabel: 'Very Weak' | 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
  strengthPercent: number;
  hasLower: boolean;
  hasUpper: boolean;
  hasDigit: boolean;
  hasSymbol: boolean;
  classCount: number;
  hasCommonPattern: boolean;
  warnings: string[];
  tips: string[];
  onlineGuessesPerSec: number;
  offlineGuessesPerSec: number;
  onlineCrackTime: string;
  offlineCrackTime: string;
  meetsChallenge: boolean;
}

export const ONLINE_ATTACK_RATE = 100; // 100 guesses/sec (weakly rate-limited login endpoint)
export const OFFLINE_ATTACK_RATE = 1e10; // 10 billion guesses/sec (fast GPU cracking cluster against weak hash)
export const PASSWORD_CHALLENGE_MIN_BITS = 65;

const COMMON_WEAK_SUBSTRINGS = [
  'password',
  'passw0rd',
  'qwerty',
  'azerty',
  'admin',
  'welcome',
  'letmein',
  'iloveyou',
  'monkey',
  'dragon',
  'cyberarena',
  '123456',
  '12345',
  '654321',
  '0000',
  '1111',
  'abcd',
  'asdf',
  'football',
  'baseball',
  'summer',
  'winter',
  'spring',
  'autumn',
];

export function formatCrackDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) return 'Trillions of years';
  if (seconds < 0.001) return 'Instant (< 1 ms)';
  if (seconds < 1) return 'Less than 1 second';
  if (seconds < 60) {
    const rounded = Math.round(seconds);
    return `${rounded} second${rounded === 1 ? '' : 's'}`;
  }
  const minutes = seconds / 60;
  if (minutes < 60) {
    const rounded = Math.round(minutes);
    return `${rounded} minute${rounded === 1 ? '' : 's'}`;
  }
  const hours = minutes / 60;
  if (hours < 24) {
    const rounded = Math.round(hours);
    return `${rounded} hour${rounded === 1 ? '' : 's'}`;
  }
  const days = hours / 24;
  if (days < 365) {
    const rounded = Math.round(days);
    return `${rounded} day${rounded === 1 ? '' : 's'}`;
  }
  const years = days / 365.25;
  if (years < 1_000) {
    const rounded = Math.round(years);
    return `${rounded.toLocaleString()} year${rounded === 1 ? '' : 's'}`;
  }
  if (years < 1_000_000) {
    return `${Math.round(years / 1_000).toLocaleString()} thousand years`;
  }
  if (years < 1_000_000_000) {
    return `${(years / 1_000_000).toFixed(1)} million years`;
  }
  if (years < 1_000_000_000_000) {
    return `${(years / 1_000_000_000).toFixed(1)} billion years`;
  }
  return 'Over 1 trillion years';
}

function estimateCrackSeconds(entropyBits: number, guessesPerSec: number): number {
  if (entropyBits <= 0) return 0;
  // Expected guesses to crack is half the keyspace (2^(H-1))
  const log2Seconds = entropyBits - 1 - Math.log2(guessesPerSec);
  if (log2Seconds > 60) return Number.POSITIVE_INFINITY;
  return Math.pow(2, log2Seconds);
}

export function analyzePasswordEntropy(password: string): PasswordAnalysis {
  const length = password.length;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^a-zA-Z0-9\s]/.test(password);
  const hasSpace = /\s/.test(password);

  let poolSize = 0;
  if (hasLower) poolSize += 26;
  if (hasUpper) poolSize += 26;
  if (hasDigit) poolSize += 10;
  if (hasSymbol) poolSize += 32;
  if (hasSpace) poolSize += 1;

  const classCount = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;
  const rawEntropyBits = length > 0 && poolSize > 0 ? length * Math.log2(poolSize) : 0;

  const warnings: string[] = [];
  let penaltyBits = 0;
  const lower = password.toLowerCase();

  let hasCommonPattern = false;
  for (const pattern of COMMON_WEAK_SUBSTRINGS) {
    if (lower.includes(pattern)) {
      hasCommonPattern = true;
      penaltyBits += 22;
      warnings.push(`Contains predictable pattern or dictionary word ("${pattern}").`);
      break;
    }
  }

  if (/(.)\1{2,}/.test(password)) {
    penaltyBits += 12;
    warnings.push('Contains 3 or more repeated identical characters in a row.');
  }

  if (length >= 6) {
    const uniqueChars = new Set(password).size;
    if (uniqueChars / length < 0.5) {
      penaltyBits += 10;
      warnings.push('Low character variety—many characters are reused.');
    }
  }

  if (/^(?:19|20)\d{2}/.test(password) || /(?:19|20)\d{2}$/.test(password)) {
    penaltyBits += 8;
    warnings.push('Ends or starts with a year—attackers test years first in rule-based wordlists.');
  }

  if (/(?:0123|1234|2345|3456|4567|5678|6789|abcd|bcde|cdef|qwerty)/i.test(password)) {
    if (!hasCommonPattern) {
      hasCommonPattern = true;
      penaltyBits += 14;
      warnings.push('Contains a sequential keyboard or alphanumeric run.');
    }
  }

  const effectiveEntropyBits = Math.max(0, rawEntropyBits - penaltyBits);
  const roundedEffective = Math.round(effectiveEntropyBits * 10) / 10;
  const roundedRaw = Math.round(rawEntropyBits * 10) / 10;

  let strengthLabel: PasswordAnalysis['strengthLabel'] = 'Very Weak';
  if (effectiveEntropyBits >= 80) strengthLabel = 'Very Strong';
  else if (effectiveEntropyBits >= 65) strengthLabel = 'Strong';
  else if (effectiveEntropyBits >= 45) strengthLabel = 'Fair';
  else if (effectiveEntropyBits >= 28) strengthLabel = 'Weak';

  const strengthPercent = Math.min(100, Math.round((effectiveEntropyBits / 90) * 100));

  const tips: string[] = [];
  if (length < 12) {
    tips.push('Aim for at least 14–16 characters. Length multiplies entropy faster than substitutions.');
  }
  if (!hasUpper) tips.push('Add uppercase letters to grow your character pool from 26 to 52.');
  if (!hasLower) tips.push('Mix in lowercase letters to avoid single-case wordlists.');
  if (!hasDigit) tips.push('Include unpredictable digits (avoid years or trailing "123").');
  if (!hasSymbol) tips.push('Add symbols (such as !, %, #, or _) or spaces in a random passphrase.');
  if (hasCommonPattern) {
    tips.push('Replace common words, names, or keyboard walks with 4–5 unrelated random words.');
  }
  if (tips.length === 0) {
    tips.push('Great hygiene. Store this password in a password manager and enable MFA everywhere.');
  }

  const onlineSeconds = estimateCrackSeconds(effectiveEntropyBits, ONLINE_ATTACK_RATE);
  const offlineSeconds = estimateCrackSeconds(effectiveEntropyBits, OFFLINE_ATTACK_RATE);

  const meetsChallenge =
    length >= 10 &&
    classCount >= 3 &&
    !hasCommonPattern &&
    effectiveEntropyBits >= PASSWORD_CHALLENGE_MIN_BITS;

  return {
    length,
    poolSize,
    rawEntropyBits: roundedRaw,
    effectiveEntropyBits: roundedEffective,
    penaltyBits,
    strengthLabel,
    strengthPercent,
    hasLower,
    hasUpper,
    hasDigit,
    hasSymbol,
    classCount,
    hasCommonPattern,
    warnings,
    tips,
    onlineGuessesPerSec: ONLINE_ATTACK_RATE,
    offlineGuessesPerSec: OFFLINE_ATTACK_RATE,
    onlineCrackTime: length === 0 ? '—' : formatCrackDuration(onlineSeconds),
    offlineCrackTime: length === 0 ? '—' : formatCrackDuration(offlineSeconds),
    meetsChallenge,
  };
}
