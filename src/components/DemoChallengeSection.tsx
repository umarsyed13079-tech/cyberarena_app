import { memo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Flag,
  HelpCircle,
  RotateCcw,
} from 'lucide-react';

interface DemoChallengeSectionProps {
  onOpenCtf: () => void;
}

// SHA-256 hex digest of the normalized (lowercased) demo flag so the answer is never stored in plain text.
const DEMO_FLAG_SHA256 = '8ea737d85574a8297bc63811359d1be03a3ec00c139b7e2db15491458c65df0e';

const HTTP_ARTIFACT = `HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Cache-Control: no-store
X-Content-Type-Options: nosniff
X-Lab-Note: Q1lCRVJBUkVOQXtodHRwX2hlYWRlcnNfcmV2ZWFsX2NsdWVzfQ==`;

async function sha256Hex(value: string): Promise<string | null> {
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export const DemoChallengeSection = memo(function DemoChallengeSection({
  onOpenCtf,
}: DemoChallengeSectionProps) {
  const [input, setInput] = useState('');
  const [hintOpen, setHintOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<'idle' | 'solved' | 'incorrect' | 'unavailable'>('idle');
  const [decodedPreview, setDecodedPreview] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const normalized = input.trim().toLowerCase();
    if (!normalized || checking) return;

    setChecking(true);
    try {
      const digest = await sha256Hex(normalized);
      if (!digest) {
        setStatus('unavailable');
        return;
      }
      setStatus(digest === DEMO_FLAG_SHA256 ? 'solved' : 'incorrect');
    } catch {
      setStatus('unavailable');
    } finally {
      setChecking(false);
    }
  };

  const handleReset = () => {
    setInput('');
    setHintOpen(false);
    setStatus('idle');
    setDecodedPreview(null);
  };

  const handleDecodeHelper = () => {
    try {
      const result = window.atob('Q1lCRVJBUkVOQXtodHRwX2hlYWRlcnNfcmV2ZWFsX2NsdWVzfQ==');
      setDecodedPreview(result);
    } catch {
      setDecodedPreview('Could not decode value in this browser.');
    }
  };

  return (
    <section
      id="try-challenge"
      aria-labelledby="demo-challenge-heading"
      className="cv-section border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] py-16 sm:py-24 scroll-mt-16"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[var(--accent)]">
            Try it now · No sign-up required
          </p>
          <h2
            id="demo-challenge-heading"
            className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] text-balance"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Beginner CTF Demo Challenge
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
            Inspect the simulated HTTP response below, decode the hidden note, and submit the flag to get instant feedback.
          </p>
        </div>

        <div className="mt-8 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
              <Flag className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
              <span>DEMO-01 · Web Headers · Beginner</span>
            </div>

            {status !== 'idle' && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[36px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="mt-6 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]">
            <div className="border-b border-[var(--border-subtle)] px-4 py-2 text-xs text-[var(--text-secondary)]">
              Simulated HTTP response
            </div>
            <pre
              tabIndex={0}
              aria-label="Simulated HTTP response headers"
              className="overflow-x-auto p-4 text-xs sm:text-sm leading-relaxed text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)]"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {HTTP_ARTIFACT}
            </pre>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-2">
            <label htmlFor="demo-ctf-flag-input" className="block text-sm font-medium text-[var(--text-primary)]">
              Submit the decoded flag
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="demo-ctf-flag-input"
                type="text"
                value={input}
                disabled={status === 'solved' || checking}
                onChange={(event) => {
                  setInput(event.target.value);
                  if (status === 'incorrect' || status === 'unavailable') {
                    setStatus('idle');
                  }
                }}
                placeholder="CYBERARENA{...}"
                autoComplete="off"
                spellCheck={false}
                className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] disabled:border-[var(--status-success)] disabled:text-[var(--status-success)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30 transition-colors duration-150"
                style={{ fontFamily: 'var(--font-mono)' }}
              />
              <button
                type="submit"
                disabled={status === 'solved' || checking || !input.trim()}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {checking ? 'Checking…' : status === 'solved' ? 'Solved' : 'Check flag'}
              </button>
            </div>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-6">
            <button
              type="button"
              aria-expanded={hintOpen}
              aria-controls="demo-ctf-hint-panel"
              onClick={() => setHintOpen((prev) => !prev)}
              className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150 cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <HelpCircle className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>{hintOpen ? 'Hide hint' : 'Show hint'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCtf}
              className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-4 hover:decoration-[var(--accent)] transition-colors duration-150 cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <span>Open full CTF Arena</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {hintOpen && (
            <div
              id="demo-ctf-hint-panel"
              className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 text-sm leading-relaxed text-[var(--text-secondary)] space-y-4"
            >
              <p>
                Notice the <code className="text-[var(--accent)]">X-Lab-Note</code> header ends with{' '}
                <code className="text-[var(--accent)]">==</code> — a common sign of{' '}
                <strong className="text-[var(--text-primary)]">Base64</strong> encoding. You can decode it in your
                browser console with <code className="text-[var(--accent)]">atob(&quot;...&quot;)</code> or
                use the safe helper below.
              </p>
              {!decodedPreview ? (
                <button
                  type="button"
                  onClick={handleDecodeHelper}
                  className="inline-flex min-h-[40px] items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  Decode X-Lab-Note for me
                </button>
              ) : (
                <p
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-xs text-[var(--accent)] break-all"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  Decoded output: {decodedPreview}
                </p>
              )}
            </div>
          )}

          {status !== 'idle' && (
            <div
              role="status"
              aria-live="polite"
              className={`mt-4 flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${
                status === 'solved'
                  ? 'border-[var(--status-success)]/50 bg-[var(--status-success-soft)] text-[var(--status-success)]'
                  : 'border-[var(--status-error)]/50 bg-[var(--status-error-soft)] text-[var(--status-error)]'
              }`}
            >
              {status === 'solved' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <p className="text-[var(--text-primary)]">
                {status === 'solved'
                  ? 'Flag accepted! Custom HTTP headers can expose internal metadata or debug notes if left enabled in production.'
                  : status === 'unavailable'
                    ? 'Flag verification requires a secure browser context (HTTPS or localhost).'
                    : 'Not quite right yet. Double-check the decoded string and format CYBERARENA{...}, or open the hint.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
});
