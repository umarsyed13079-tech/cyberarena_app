import { useMemo, useState } from 'react';
import { Award, CheckCircle2, Copy, Download, Flame, Share2, ShieldCheck, Zap } from 'lucide-react';
import type { LevelInfo, UserProfile } from '../../types';
import { AVATAR_ACCENT_STYLES, getInitials } from '../../utils/localAuth';

interface BadgeSummary {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

interface PublicProfilePageProps {
  user: UserProfile | null;
  displayUsername?: string;
  totalXp: number;
  levelInfo: LevelInfo;
  streak: number;
  lessonsCompleted: number;
  roomsCompleted: number;
  academyLabsCompleted: number;
  badges: BadgeSummary[];
  referralCode: string;
  referralsCount: number;
  onOpenLogin: () => void;
  onNotify: (msg: string) => void;
}

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (ch) => {
    switch (ch) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
      case "'":
        return '&apos;';
      default:
        return '&quot;';
    }
  });
}

export function PublicProfilePage({
  user,
  displayUsername,
  totalXp,
  levelInfo,
  streak,
  lessonsCompleted,
  roomsCompleted,
  academyLabsCompleted,
  badges,
  referralCode,
  referralsCount,
  onOpenLogin,
  onNotify,
}: PublicProfilePageProps) {
  const [certTitle, setCertTitle] = useState('Cybersecurity Foundations Track');
  const [copiedProfile, setCopiedProfile] = useState(false);

  const profileName = user?.name ?? (displayUsername ? `@${displayUsername}` : 'Guest Cadet');
  const handle = user?.username ?? displayUsername ?? 'guest_local';
  const accent = user ? AVATAR_ACCENT_STYLES[user.avatarAccent] : AVATAR_ACCENT_STYLES.cyan;
  const unlockedBadges = useMemo(() => badges.filter((b) => b.unlocked), [badges]);
  const eligibleForCertificate = lessonsCompleted >= 1 || roomsCompleted >= 1 || academyLabsCompleted >= 1 || totalXp >= 50;

  const profileUrl = `${window.location.origin}/u/${encodeURIComponent(handle)}`;
  const refUrl = referralCode ? `${window.location.origin}/?ref=${encodeURIComponent(referralCode)}` : '';

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedProfile(true);
      onNotify(label);
      window.setTimeout(() => setCopiedProfile(false), 2400);
    } catch {
      onNotify('Copy unavailable in this browser context.');
    }
  };

  const downloadCertificateSvg = () => {
    const issuedDate = new Date().toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    const isCloudLearner = Boolean(user && !user.isDemo);
    const certSubtitle = isCloudLearner
      ? 'LEARNING ACHIEVEMENT RECORD'
      : 'CERTIFICATE OF COMPLETION (LOCAL DEMO)';
    const certFootnote = isCloudLearner
      ? 'Self-paced educational record (not an industry certification)'
      : 'Unverified local demo completion record';
    const safeHandle = handle.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'learner';

    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="720" viewBox="0 0 1200 720">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#050b18"/>
      <stop offset="50%" stop-color="#0b1730"/>
      <stop offset="100%" stop-color="#131032"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#22d3ee"/>
      <stop offset="50%" stop-color="#3b82f6"/>
      <stop offset="100%" stop-color="#a855f7"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="720" fill="url(#bg)"/>
  <rect x="34" y="34" width="1132" height="652" rx="24" fill="none" stroke="url(#accent)" stroke-width="3"/>
  <rect x="48" y="48" width="1104" height="624" rx="18" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
  <text x="600" y="130" text-anchor="middle" fill="#22d3ee" font-family="Arial, sans-serif" font-size="22" font-weight="bold" letter-spacing="6">CYBERARENA</text>
  <text x="600" y="185" text-anchor="middle" fill="#94a3b8" font-family="Arial, sans-serif" font-size="18" letter-spacing="4">${escapeXml(certSubtitle)}</text>
  <text x="600" y="295" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="58" font-weight="bold">${escapeXml(profileName)}</text>
  <line x1="320" y1="325" x2="880" y2="325" stroke="url(#accent)" stroke-width="2"/>
  <text x="600" y="390" text-anchor="middle" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="22">has completed foundational hands-on training in</text>
  <text x="600" y="445" text-anchor="middle" fill="#38bdf8" font-family="Arial, sans-serif" font-size="34" font-weight="bold">${escapeXml(certTitle)}</text>
  <text x="600" y="520" text-anchor="middle" fill="#94a3b8" font-family="Arial, sans-serif" font-size="18">${totalXp.toLocaleString()} XP  •  Level ${levelInfo.level} (${escapeXml(levelInfo.title)})  •  ${roomsCompleted} Rooms  •  ${academyLabsCompleted} Web Labs</text>
  <text x="160" y="615" fill="#94a3b8" font-family="Arial, sans-serif" font-size="15">Issued: ${escapeXml(issuedDate)}</text>
  <text x="1040" y="615" text-anchor="end" fill="#64748b" font-family="Arial, sans-serif" font-size="14">${escapeXml(certFootnote)} • @${escapeXml(safeHandle)}</text>
</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cyberarena-certificate-${safeHandle}.svg`;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify('Certificate downloaded as SVG.');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#060b16] text-slate-100 pb-20">
      <section className="relative overflow-hidden border-b border-cyan-500/15 bg-gradient-to-b from-[#0b162c] via-[#071022] to-[#060b16]">
        <div className="arena-grid-bg absolute inset-0 pointer-events-none opacity-55" />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 py-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border text-xl font-bold ${accent.bg} ${accent.border} ${accent.text}`}
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {getInitials(profileName)}
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">
                  Public Achievement Profile (Local Preview)
                </p>
                <h1
                  className="mt-1 text-3xl font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {profileName}
                </h1>
                <p className="text-sm text-slate-400">
                  @{handle} · Level {levelInfo.level} ({levelInfo.title})
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => copyText(profileUrl, 'Public profile link copied!')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-cyan-400/45 bg-cyan-500/15 px-4 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 transition-colors cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>{copiedProfile ? 'Link Copied!' : 'Share Profile'}</span>
              </button>
              {!user && (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="inline-flex min-h-[42px] items-center rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 text-xs font-bold text-[#040812] hover:brightness-110 transition-all cursor-pointer"
                >
                  Sign In to Claim Profile
                </button>
              )}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
            {[
              { label: 'Total XP', value: totalXp.toLocaleString(), icon: Zap, color: 'text-cyan-300' },
              { label: 'Current Streak', value: `${streak}d`, icon: Flame, color: 'text-amber-300' },
              { label: 'Rooms Completed', value: String(roomsCompleted), icon: ShieldCheck, color: 'text-emerald-300' },
              { label: 'Web Labs Solved', value: String(academyLabsCompleted), icon: Award, color: 'text-purple-300' },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="rounded-2xl border border-[#1d3356] bg-[#0b1424]/90 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{stat.label}</span>
                    <Icon className={`h-4 w-4 ${stat.color}`} />
                  </div>
                  <p className="mt-1.5 text-2xl font-bold text-white">{stat.value}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 sm:px-8 pt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Shareable Certificate Card */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-3xl border border-cyan-500/35 bg-gradient-to-br from-[#0b1730] via-[#0b1424] to-[#151133] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                  Shareable Certificate
                </p>
                <h2
                  className="mt-1 text-xl font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Download Completion Certificate
                </h2>
              </div>
              <select
                value={certTitle}
                onChange={(e) => setCertTitle(e.target.value)}
                className="rounded-xl border border-[#243d63] bg-[#060b16] px-3 py-2 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
              >
                <option value="Cybersecurity Foundations Track">Cybersecurity Foundations</option>
                <option value="Networking Fundamentals">Networking Fundamentals</option>
                <option value="Linux Fundamentals">Linux Fundamentals</option>
                <option value="Python for Cybersecurity">Python for Cybersecurity</option>
                <option value="Web Security Academy — Apprentice">Web Security Apprentice</option>
              </select>
            </div>

            <div className="mt-5 rounded-2xl border border-cyan-400/35 bg-[#060b16] p-6 text-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-300">
                CyberArena Certificate (Local Demo)
              </p>
              <p
                className="mt-3 text-2xl sm:text-3xl font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {profileName}
              </p>
              <p className="mt-1.5 text-xs text-slate-400">
                has completed hands-on training in
              </p>
              <p className="mt-1 text-base font-bold text-sky-300">{certTitle}</p>
              <p className="mt-3 text-[11px] text-slate-500">
                {totalXp.toLocaleString()} XP · {lessonsCompleted} lessons · {roomsCompleted} rooms · {academyLabsCompleted} web labs
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-400">
                {eligibleForCertificate
                  ? 'Ready to download as a crisp SVG badge certificate.'
                  : 'Complete 1 lesson, room, or lab to unlock your starter certificate.'}
              </span>
              <button
                type="button"
                disabled={!eligibleForCertificate}
                onClick={downloadCertificateSvg}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 text-xs font-bold text-[#040812] hover:brightness-110 transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Download Certificate</span>
              </button>
            </div>
          </div>

          {/* Unlocked Badges */}
          <div className="rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2
                className="text-lg font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Achievement Badges
              </h2>
              <span className="text-xs text-slate-400 tabular-nums">
                {unlockedBadges.length} / {badges.length} unlocked
              </span>
            </div>
            {unlockedBadges.length === 0 ? (
              <p className="text-xs text-slate-400">
                Complete your first lesson, daily challenge, or lab to display badges on your public profile.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {unlockedBadges.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-start gap-3 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-3.5"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-white">{b.title}</p>
                      <p className="text-xs text-slate-300 mt-0.5">{b.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Referral & Viral Invite Panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6 space-y-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-300">
              Invite Friends · Earn XP
            </p>
            <h2
              className="text-xl font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Your Unique Referral Link
            </h2>
            <p className="text-xs leading-relaxed text-slate-300">
              Share your link with classmates. When another local profile registers through your
              invite code in this browser, you receive <strong>+75 XP</strong> (cloud cross-device
              tracking requires connecting Supabase).
            </p>
            {user ? (
              <>
                <div className="flex items-center gap-2 rounded-xl border border-[#1d3356] bg-[#060b16] p-2.5">
                  <input
                    readOnly
                    value={refUrl}
                    className="flex-1 bg-transparent font-mono text-xs text-cyan-200 outline-none truncate"
                  />
                  <button
                    type="button"
                    onClick={() => copyText(refUrl, 'Referral link copied!')}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-cyan-500/20 px-3 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/30 transition-colors cursor-pointer shrink-0"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </button>
                </div>
                <div className="rounded-2xl border border-white/[0.06] bg-[#060b16] p-4 flex items-center justify-between text-xs tabular-nums">
                  <span className="text-slate-400">Local referrals converted</span>
                  <span className="font-bold text-emerald-300">{referralsCount} (+{referralsCount * 75} XP)</span>
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="flex min-h-[42px] w-full items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-500/15 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 transition-colors cursor-pointer"
              >
                Sign In to Generate Referral Link
              </button>
            )}
          </div>
          <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-4 text-xs text-amber-100">
            <strong>Honesty Note:</strong> Public share links, certificates, and referral XP
            currently run in client-side local demo mode until a live backend database is connected.
          </div>
        </div>
      </div>
    </div>
  );
}
