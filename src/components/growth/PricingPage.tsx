import { AlertTriangle, Check, Sparkles, ShieldCheck } from 'lucide-react';
import { PRICING_TIERS } from '../../data/growthData';

interface PricingPageProps {
  waitlistSaved: boolean;
  onToggleWaitlist: () => void;
  onStartFree: () => void;
}

export function PricingPage({ waitlistSaved, onToggleWaitlist, onStartFree }: PricingPageProps) {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#111111] text-[#F5F5F4] pb-20">
      <section className="relative overflow-hidden border-b border-[#34D399]/15 bg-gradient-to-b from-[#1A1A1A] via-[#111111] to-[#111111]">
        <div className="arena-grid-bg absolute inset-0 pointer-events-none opacity-55" />
        <div className="relative mx-auto max-w-5xl px-5 sm:px-8 py-14 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#34D399]">
            Free & Premium Model
          </p>
          <h1
            className="mt-2 text-3xl sm:text-5xl font-bold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Beginner Cybersecurity Stays Free Forever
          </h1>
          <p className="mt-3 mx-auto max-w-2xl text-sm sm:text-base text-[#A8A29E]">
            Start with all four core courses, 20 training rooms, daily challenges, and community
            Q&A at $0. Planned Pro upgrades support advanced labs and deep analytics once live
            billing is connected.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-5 sm:px-8 pt-10 space-y-8">
        <div className="flex items-start gap-3 rounded-xl border -[#34D399]/35 -[#34D399]/10 p-4 text-xs sm:text-sm text-[#F5F5F4]">
          <AlertTriangle className="h-5 w-5 text-[#34D399] shrink-0 mt-0.5" />
          <div>
            <strong>100% Free Public Launch — No Payments Active:</strong> CyberArena does not
            process credit cards, subscriptions, or transactions. All core learning features are
            free to use, and optional future-plan interest is stored locally on your device.
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PRICING_TIERS.map((tier) => {
            const isPro = tier.id === 'pro';
            return (
              <div
                key={tier.id}
                className={`flex flex-col rounded-xl border p-7 ${
                  isPro
                    ? 'border-[#34D399]/45 bg-gradient-to-b from-[#0d1c36] to-[#111111]'
                    : 'border-[#2E2E2E] bg-[#1A1A1A]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${
                      isPro
                        ? '-[#FBBF24]/40 -[#FBBF24]/15 -[#FBBF24]'
                        : '-[#34D399]/40 -[#34D399]/15 text-[#34D399]'
                    }`}
                  >
                    {tier.badge}
                  </span>
                  {isPro ? (
                    <Sparkles className="h-5 w-5 text-[#34D399]" />
                  ) : (
                    <ShieldCheck className="h-5 w-5 text-[#34D399]" />
                  )}
                </div>

                <h2
                  className="mt-5 text-2xl font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {tier.name}
                </h2>
                <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                  <span
                    className="text-4xl font-bold text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {tier.priceLabel}
                  </span>
                  <span className="text-sm text-[#A8A29E]">/ {tier.cadence}</span>
                </div>
                <p className="mt-2 text-sm text-[#A8A29E]">{tier.description}</p>

                <ul className="mt-6 space-y-3 text-sm text-[#F5F5F4] flex-1">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check
                        className={`h-4 w-4 shrink-0 mt-0.5 ${
                          isPro ? 'text-[#34D399]' : 'text-[#34D399]'
                        }`}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-7">
                  {isPro ? (
                    <button
                      type="button"
                      onClick={onToggleWaitlist}
                      className={`flex min-h-[46px] w-full items-center justify-center rounded-xl px-5 text-sm font-bold transition-all cursor-pointer ${
                        waitlistSaved
                          ? 'border -[#34D399]/50 -[#34D399]/15 text-[#34D399]'
                          : 'bg-[#34D399] hover:bg-[#6EE7B7] text-[#111111] hover:brightness-110'
                      }`}
                    >
                      {waitlistSaved ? '✓ Saved to Local Pro Waitlist' : tier.ctaLabel}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onStartFree}
                      className="flex min-h-[46px] w-full items-center justify-center rounded-xl border border-[#34D399]/45 bg-[#34D399]/15 px-5 text-sm font-bold text-[#34D399] hover:bg-[#34D399]/25 transition-colors cursor-pointer"
                    >
                      {tier.ctaLabel}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
