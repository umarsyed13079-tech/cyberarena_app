import type { InstitutionPlan, InstitutionType, VerificationStatus } from './types';

export const INSTITUTION_TYPES: InstitutionType[] = [
  'College',
  'University',
  'School',
  'Technical Institute',
  'Training Center',
];

export const CAMPUS_PLANS: InstitutionPlan[] = [
  {
    id: 'free_campus',
    name: 'Free Campus',
    description: 'Launch cybersecurity cohorts with essential classroom management and core analytics.',
    maxStudents: 100,
    maxTeachers: 10,
    maxClasses: 10,
    storageMb: 500,
    analyticsTier: 'basic',
    monthlyPriceCents: 0,
  },
  {
    id: 'campus_pro',
    name: 'Campus Pro',
    description: 'Scale across departments with expanded cohorts, CSV reporting, and advanced analytics.',
    maxStudents: 1000,
    maxTeachers: 75,
    maxClasses: 100,
    storageMb: 5120,
    analyticsTier: 'advanced',
    monthlyPriceCents: 29900,
  },
  {
    id: 'campus_enterprise',
    name: 'Campus Enterprise',
    description: 'University-wide deployment with custom capacity, priority verification, and full reporting.',
    maxStudents: 25000,
    maxTeachers: 1000,
    maxClasses: 2000,
    storageMb: 51200,
    analyticsTier: 'enterprise',
    monthlyPriceCents: 0,
  },
];

export const STATUS_BADGE_STYLES: Record<VerificationStatus, { label: string; className: string }> = {
  pending: {
    label: 'Pending Verification',
    className: 'border-amber-400/40 bg-amber-500/12 text-amber-200',
  },
  approved: {
    label: 'Approved',
    className: 'border-emerald-400/40 bg-emerald-500/12 text-emerald-200',
  },
  rejected: {
    label: 'Rejected',
    className: 'border-rose-400/40 bg-rose-500/12 text-rose-200',
  },
  suspended: {
    label: 'Suspended',
    className: 'border-orange-400/40 bg-orange-500/12 text-orange-200',
  },
};

export function isSafeHttpUrl(raw: string | null | undefined): boolean {
  if (!raw || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function generateInviteCode(prefix = 'CA'): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let body = '';
  for (let i = 0; i < bytes.length; i += 1) {
    body += alphabet[bytes[i] % alphabet.length];
    if (i === 3) body += '-';
  }
  return `${prefix}-${body}`;
}

/**
 * Formula-injection safe CSV cell formatter (OWASP recommendation).
 */
export function escapeCsvCell(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  const escaped = text.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<unknown>>,
): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Minimal safe CSV parser supporting quoted commas and CRLF/LF newlines.
 */
export function parseCsvLines(rawText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < rawText.length; i += 1) {
    const ch = rawText[i];
    const next = rawText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((v) => v.length > 0)) rows.push(row);
  return rows;
}
