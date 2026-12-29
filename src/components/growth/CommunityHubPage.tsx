import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Copy,
  Flag,
  Flame,
  MessageSquare,
  Search,
  ShieldAlert,
  ThumbsUp,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import { WEEKLY_COMMUNITY_CHALLENGES } from '../../data/growthData';
import type {
  CommunityStore,
  ForumCategory,
  ReferralRecord,
} from '../../hooks/useGrowthState';
import type { UserProfile } from '../../types';

type CommunityTab = 'forum' | 'teams' | 'weekly' | 'referrals' | 'moderation';

interface CommunityHubPageProps {
  user: UserProfile | null;
  store: CommunityStore;
  myReferralCode: string;
  myReferrals: ReferralRecord[];
  onCreatePost: (input: { title: string; body: string; category: ForumCategory }) => boolean;
  onAddComment: (postId: string, body: string) => boolean;
  onToggleReaction: (postId: string, kind: 'upvote' | 'helpful') => void;
  onReportPost: (postId: string, reason: string) => boolean;
  onResolveReport: (reportId: string, action: 'dismiss' | 'remove') => void;
  onCreateTeam: (input: { name: string; motto: string; focus: string }) => boolean;
  onToggleTeamMembership: (teamId: string) => void;
  onOpenTarget: (view: 'academy' | 'ctf' | 'rooms', slug?: string) => void;
  onOpenLogin: () => void;
  onOpenProfile: () => void;
  onNotify: (message: string) => void;
}

const CATEGORIES: ForumCategory[] = ['Question', 'Lab Help', 'Writeup', 'Study Tip', 'CTF Team'];

export function CommunityHubPage({
  user,
  store,
  myReferralCode,
  myReferrals,
  onCreatePost,
  onAddComment,
  onToggleReaction,
  onReportPost,
  onResolveReport,
  onCreateTeam,
  onToggleTeamMembership,
  onOpenTarget,
  onOpenLogin,
  onOpenProfile,
  onNotify,
}: CommunityHubPageProps) {
  const [tab, setTab] = useState<CommunityTab>('forum');
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'All' | ForumCategory>('All');

  // New Post Form
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postCat, setPostCat] = useState<ForumCategory>('Question');

  // Comment & Report inline controls
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [reportTargetId, setReportTargetId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');

  // Team Form
  const [teamName, setTeamName] = useState('');
  const [teamMotto, setTeamMotto] = useState('');
  const [teamFocus, setTeamFocus] = useState('Web Security & CTF');

  const actorKey = user?.username ?? 'guest_local';
  const refUrl = myReferralCode
    ? `${window.location.origin}/?ref=${encodeURIComponent(myReferralCode)}`
    : '';

  const visiblePosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return store.posts.filter((post) => {
      if (post.hiddenByModerator) return false;
      const matchesCat = catFilter === 'All' || post.category === catFilter;
      const matchesQ =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.body.toLowerCase().includes(q) ||
        post.authorName.toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [store.posts, catFilter, query]);

  const openReportsCount = store.reports.filter((r) => r.status === 'open').length;

  const handleCreatePost = (e: FormEvent) => {
    e.preventDefault();
    if (onCreatePost({ title: postTitle, body: postBody, category: postCat })) {
      setPostTitle('');
      setPostBody('');
    }
  };

  const handleCreateTeam = (e: FormEvent) => {
    e.preventDefault();
    if (onCreateTeam({ name: teamName, motto: teamMotto, focus: teamFocus })) {
      setTeamName('');
      setTeamMotto('');
    }
  };

  const copyInvite = async () => {
    if (!refUrl) return;
    try {
      await navigator.clipboard.writeText(refUrl);
      onNotify('Invite link copied to clipboard!');
    } catch {
      onNotify('Copy unavailable in this browser.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#060b16] text-slate-100 pb-20">
      <section className="relative overflow-hidden border-b border-cyan-500/15 bg-gradient-to-b from-[#0b162c] via-[#071022] to-[#060b16]">
        <div className="arena-grid-bg absolute inset-0 pointer-events-none opacity-55" />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 py-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
                Beginner Learning Community
              </p>
              <h1
                className="mt-2 text-3xl sm:text-4xl font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Forum, Teams & Weekly Challenges
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-300">
                Ask questions, team up for weekly CTFs, invite classmates, and moderate posts safely.
                All posts shown here are real entries saved locally in this browser (zero fake users).
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/12 px-4 text-xs font-bold text-cyan-200 hover:bg-cyan-500/20 transition-colors cursor-pointer shrink-0"
            >
              <Trophy className="h-4 w-4" />
              <span>View Profile & Certificates</span>
            </button>
          </div>

          <div className="mt-7 flex flex-wrap gap-2">
            {(
              [
                { id: 'forum', label: 'Forum & Q&A', icon: MessageSquare },
                { id: 'teams', label: `Teams (${store.teams.length})`, icon: Users },
                { id: 'weekly', label: 'Weekly Challenges', icon: Trophy },
                { id: 'referrals', label: 'Invite & Referrals', icon: UserPlus },
                {
                  id: 'moderation',
                  label: openReportsCount > 0 ? `Moderation (${openReportsCount})` : 'Moderation',
                  icon: ShieldAlert,
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-cyan-400 text-[#040812]'
                      : 'border border-[#1d3356] bg-[#0b1424] text-slate-300 hover:border-cyan-400/50 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 sm:px-8 pt-8">
        {tab === 'forum' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Compose Thread */}
            <form
              onSubmit={handleCreatePost}
              className="lg:col-span-4 rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6 space-y-4"
            >
              <h2
                className="text-lg font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Start a Discussion
              </h2>
              <div className="space-y-2">
                <label className="block text-xs text-slate-400">Category</label>
                <select
                  value={postCat}
                  onChange={(e) => setPostCat(e.target.value as ForumCategory)}
                  className="w-full rounded-xl border border-[#1d3356] bg-[#060b16] px-3 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="block text-xs text-slate-400">Title</label>
                <input
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="e.g. Stuck on DNS port check in Room 2"
                  className="w-full rounded-xl border border-[#1d3356] bg-[#060b16] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xs text-slate-400">Details</label>
                <textarea
                  rows={4}
                  value={postBody}
                  onChange={(e) => setPostBody(e.target.value)}
                  placeholder="Share what you tried and what confused you..."
                  className="w-full rounded-xl border border-[#1d3356] bg-[#060b16] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none resize-none"
                />
              </div>
              <button
                type="submit"
                className="flex min-h-[42px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-xs font-bold text-[#040812] hover:brightness-110 transition-all cursor-pointer"
              >
                Post to Forum
              </button>
              <p className="text-[11px] text-slate-500">
                Posting as <strong className="text-slate-300">@{actorKey}</strong> · stored locally.
              </p>
            </form>

            {/* Threads Feed */}
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                <div className="flex flex-wrap gap-1.5">
                  {(['All', ...CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCatFilter(cat)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                        catFilter === cat
                          ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-200'
                          : 'border border-white/[0.08] bg-[#0b1424] text-slate-400 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-52">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search threads..."
                    className="w-full rounded-lg border border-[#1d3356] bg-[#0b1424] pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              {visiblePosts.map((post) => {
                const upvoted = post.upvoters.includes(actorKey);
                const helpful = post.helpfulVoters.includes(actorKey);
                return (
                  <article
                    key={post.id}
                    className={`rounded-3xl border p-6 space-y-4 ${
                      post.pinnedOfficial
                        ? 'border-cyan-400/40 bg-gradient-to-br from-[#0b1a33] to-[#0b1424]'
                        : 'border-[#1d3356] bg-[#0b1424]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-cyan-500/15 border border-cyan-400/35 px-2 py-0.5 font-semibold text-cyan-200">
                          {post.category}
                        </span>
                        {post.pinnedOfficial && (
                          <span className="rounded-md bg-amber-500/15 border border-amber-400/35 px-2 py-0.5 font-semibold text-amber-200">
                            Official Starter Guide
                          </span>
                        )}
                      </div>
                      <span className="text-slate-400">
                        {post.authorName} · @{post.authorUsername}
                      </span>
                    </div>

                    <div>
                      <h3
                        className="text-lg font-bold text-white"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {post.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{post.body}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleReaction(post.id, 'upvote')}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                            upvoted
                              ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                              : 'border-[#1d3356] bg-[#060b16] text-slate-300 hover:border-cyan-400/40'
                          }`}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                          <span>{post.upvoters.length}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleReaction(post.id, 'helpful')}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                            helpful
                              ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                              : 'border-[#1d3356] bg-[#060b16] text-slate-300 hover:border-amber-400/40'
                          }`}
                        >
                          <Flame className="h-3.5 w-3.5" />
                          <span>Helpful ({post.helpfulVoters.length})</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setReportTargetId(reportTargetId === post.id ? null : post.id);
                          setReportReason('');
                        }}
                        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-300 cursor-pointer"
                      >
                        <Flag className="h-3.5 w-3.5" />
                        <span>Report</span>
                      </button>
                    </div>

                    {reportTargetId === post.id && (
                      <div className="flex flex-col sm:flex-row gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 p-3">
                        <input
                          value={reportReason}
                          onChange={(e) => setReportReason(e.target.value)}
                          placeholder="Reason for reporting (spam, abuse, unsafe content)..."
                          className="flex-1 rounded-lg border border-rose-400/30 bg-[#060b16] px-3 py-1.5 text-xs text-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (onReportPost(post.id, reportReason)) {
                              setReportTargetId(null);
                              setReportReason('');
                            }
                          }}
                          className="rounded-lg bg-rose-400 px-3.5 py-1.5 text-xs font-bold text-[#040812] cursor-pointer"
                        >
                          Submit Report
                        </button>
                      </div>
                    )}

                    {/* Comments */}
                    <div className="space-y-2.5 pt-2">
                      {post.comments.map((cmt) => (
                        <div
                          key={cmt.id}
                          className="rounded-xl border border-white/[0.06] bg-[#060b16] px-4 py-2.5 text-xs"
                        >
                          <p className="font-semibold text-cyan-200">
                            {cmt.authorName}{' '}
                            <span className="font-normal text-slate-500">@{cmt.authorUsername}</span>
                          </p>
                          <p className="mt-1 text-slate-300">{cmt.body}</p>
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <input
                          value={commentDrafts[post.id] ?? ''}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                          }
                          placeholder="Write a helpful reply..."
                          className="flex-1 rounded-xl border border-[#1d3356] bg-[#060b16] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const draft = commentDrafts[post.id] ?? '';
                            if (onAddComment(post.id, draft)) {
                              setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
                            }
                          }}
                          className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                        >
                          Reply
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'teams' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleCreateTeam}
              className="lg:col-span-4 rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6 space-y-4"
            >
              <h2
                className="text-lg font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Create a Cyber Team
              </h2>
              <input
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Team name (e.g. Packet Phantoms)"
                className="w-full rounded-xl border border-[#1d3356] bg-[#060b16] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <input
                value={teamMotto}
                onChange={(e) => setTeamMotto(e.target.value)}
                placeholder="Short motto"
                className="w-full rounded-xl border border-[#1d3356] bg-[#060b16] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <input
                value={teamFocus}
                onChange={(e) => setTeamFocus(e.target.value)}
                placeholder="Focus track"
                className="w-full rounded-xl border border-[#1d3356] bg-[#060b16] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="submit"
                className="flex min-h-[42px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-xs font-bold text-[#040812] hover:brightness-110 transition-all cursor-pointer"
              >
                Launch Team
              </button>
            </form>

            <div className="lg:col-span-8 space-y-4">
              {store.teams.length === 0 ? (
                <div className="rounded-3xl border border-[#1d3356] bg-[#0b1424] p-10 text-center space-y-2">
                  <Users className="mx-auto h-8 w-8 text-cyan-300" />
                  <p className="text-base font-bold text-white">No teams created yet</p>
                  <p className="text-xs text-slate-400">
                    No fake teams are seeded. Create the very first cybersecurity team on this
                    browser to collaborate on weekly challenges.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {store.teams.map((team) => {
                    const isMember = team.members.some((m) => m.username === actorKey);
                    return (
                      <div
                        key={team.id}
                        className="rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-lg font-bold text-white">{team.name}</h3>
                            <p className="text-xs text-cyan-300">{team.focus}</p>
                          </div>
                          <span className="text-xs text-slate-400 tabular-nums">
                            {team.members.length} member{team.members.length === 1 ? '' : 's'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 italic">“{team.motto}”</p>
                        <div className="flex flex-wrap gap-1.5 text-[11px]">
                          {team.members.map((m) => (
                            <span
                              key={m.username}
                              className="rounded-md border border-white/10 bg-[#060b16] px-2 py-0.5 text-slate-300"
                            >
                              @{m.username}
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleTeamMembership(team.id)}
                          className={`flex min-h-[38px] w-full items-center justify-center rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                            isMember
                              ? 'border border-rose-400/40 bg-rose-500/12 text-rose-200 hover:bg-rose-500/20'
                              : 'border border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
                          }`}
                        >
                          {isMember ? 'Leave Team' : 'Join Team'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'weekly' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {WEEKLY_COMMUNITY_CHALLENGES.map((wk) => (
              <div
                key={wk.id}
                className="flex flex-col rounded-3xl border border-[#1d3356] bg-[#0b1424] p-6"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-cyan-300">{wk.weekLabel}</span>
                  <span className="text-emerald-300 font-bold tabular-nums">+{wk.xp} XP</span>
                </div>
                <h3
                  className="mt-3 text-xl font-bold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {wk.title}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {wk.category} · {wk.difficulty}
                </p>
                <p className="mt-3 flex-1 text-sm text-slate-300 leading-relaxed">
                  {wk.description}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenTarget(wk.targetView, wk.targetSlug)}
                  className="mt-5 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 text-xs font-bold text-[#040812] hover:brightness-110 transition-all cursor-pointer"
                >
                  <span>Start Challenge</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'referrals' && (
          <div className="max-w-2xl mx-auto rounded-3xl border border-cyan-500/30 bg-[#0b1424] p-8 space-y-5">
            <h2
              className="text-2xl font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Invite Friends & Earn +75 XP Per Referral
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Every registered profile receives a unique invite link. Self-referrals are blocked.
              In this local demo build, referral conversions are recorded when a new local account
              signs up using your link on this browser.
            </p>
            {user ? (
              <>
                <div className="flex items-center gap-2 rounded-xl border border-[#1d3356] bg-[#060b16] p-3">
                  <input
                    readOnly
                    value={refUrl}
                    className="flex-1 bg-transparent font-mono text-xs text-cyan-200 outline-none truncate"
                  />
                  <button
                    type="button"
                    onClick={copyInvite}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-cyan-400 px-4 text-xs font-bold text-[#040812] cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </button>
                </div>
                <div className="rounded-2xl border border-white/[0.06] bg-[#060b16] p-4 space-y-2">
                  <p className="text-xs font-bold text-slate-300 tabular-nums">
                    Converted Referrals ({myReferrals.length}) · +{myReferrals.length * 75} XP
                  </p>
                  {myReferrals.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No referrals recorded yet. Share your link above to invite your first peer.
                    </p>
                  ) : (
                    <ul className="space-y-1 text-xs text-emerald-300">
                      {myReferrals.map((r) => (
                        <li key={r.referredUsername}>
                          @{r.referredUsername} joined via {r.referrerCode}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-sm font-bold text-[#040812] cursor-pointer"
              >
                Sign In to Get Your Referral Link
              </button>
            )}
          </div>
        )}

        {tab === 'moderation' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-100">
              <strong>Local Moderation Queue:</strong> Reports submitted from forum threads appear
              here so moderators can dismiss false flags or hide unsafe posts. Connect Supabase for
              server-enforced moderator roles.
            </div>
            {store.reports.length === 0 ? (
              <div className="rounded-3xl border border-[#1d3356] bg-[#0b1424] p-10 text-center text-sm text-slate-400">
                Moderation queue is clean. Zero open reports.
              </div>
            ) : (
              store.reports.map((rep) => (
                <div
                  key={rep.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#1d3356] bg-[#0b1424] p-5"
                >
                  <div>
                    <p className="text-sm font-bold text-white">{rep.postTitle}</p>
                    <p className="text-xs text-slate-300 mt-1">Reason: {rep.reason}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Reported by @{rep.reportedBy} · Status: {rep.status}
                    </p>
                  </div>
                  {rep.status === 'open' && (
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onResolveReport(rep.id, 'dismiss')}
                        className="rounded-xl border border-[#243d63] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 cursor-pointer"
                      >
                        Keep Post
                      </button>
                      <button
                        type="button"
                        onClick={() => onResolveReport(rep.id, 'remove')}
                        className="rounded-xl bg-rose-400 px-3.5 py-2 text-xs font-bold text-[#040812] hover:bg-rose-300 cursor-pointer"
                      >
                        Hide Post
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
