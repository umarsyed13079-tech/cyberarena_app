import { useState } from 'react';
import { ArrowRight, BookOpen, Clock, Search } from 'lucide-react';
import { BEGINNER_GUIDES, type BeginnerGuideArticle } from '../../data/growthData';

interface GuidesPageProps {
  onOpenTarget: (view: BeginnerGuideArticle['ctaView'], slug?: string) => void;
}

const CATEGORIES: Array<'All' | BeginnerGuideArticle['category']> = [
  'All',
  'Networking',
  'Linux',
  'Python',
  'Web Security',
  'Career',
];

export function GuidesPage({ onOpenTarget }: GuidesPageProps) {
  const [category, setCategory] = useState<'All' | BeginnerGuideArticle['category']>('All');
  const [query, setQuery] = useState('');

  const filtered = BEGINNER_GUIDES.filter((guide) => {
    const matchesCat = category === 'All' || guide.category === category;
    const q = query.trim().toLowerCase();
    const matchesQ =
      !q ||
      guide.title.toLowerCase().includes(q) ||
      guide.summary.toLowerCase().includes(q) ||
      guide.category.toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#111111] text-[#F5F5F4] pb-20">
      <section className="relative overflow-hidden border-b border-[#34D399]/15 bg-gradient-to-b from-[#1A1A1A] via-[#111111] to-[#111111]">
        <div className="arena-grid-bg absolute inset-0 pointer-events-none opacity-55" />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-8 py-12">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#34D399]">
            Free Public Library
          </p>
          <h1
            className="mt-2 text-3xl sm:text-4xl font-bold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Beginner Cybersecurity Guides
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#A8A29E]">
            Search-friendly, bite-sized tutorials written for curious beginners. Read the core
            concept in minutes, then jump straight into the matching interactive lab.
          </p>

          <div className="mt-6 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    category === cat
                      ? 'bg-[#34D399] text-[#111111]'
                      : 'border border-[#2E2E2E] bg-[#1A1A1A] text-[#A8A29E] hover:border-[#34D399]/50 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A8A29E]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search guides..."
                className="w-full rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] pl-9 pr-3 py-2 text-xs text-white placeholder-[#A8A29E] focus:border-[#34D399] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 sm:px-8 pt-8 space-y-6">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-10 text-center text-sm text-[#A8A29E]">
            No beginner guides match your search filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filtered.map((guide) => (
              <article
                key={guide.slug}
                className="flex flex-col rounded-xl border border-[#2E2E2E] bg-[#1A1A1A] p-6 hover:border-[#34D399]/45 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#34D399]">
                    <BookOpen className="h-3.5 w-3.5" />
                    {guide.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#A8A29E]">
                    <Clock className="h-3.5 w-3.5" />
                    {guide.readTime}
                  </span>
                </div>

                <h2
                  className="mt-3 text-xl font-bold text-white leading-snug"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {guide.title}
                </h2>
                <p className="mt-2 text-sm text-[#A8A29E] leading-relaxed">{guide.summary}</p>

                <ul className="mt-4 space-y-1.5 text-xs text-[#A8A29E] list-disc pl-5">
                  {guide.keyTakeaways.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>

                <pre className="mt-4 overflow-x-auto rounded-xl border border-[#2E2E2E] bg-[#111111] p-3.5 font-mono text-xs text-[#34D399]">
                  {guide.snippet}
                </pre>

                <div className="mt-5 pt-4 border-t border-white/[0.06] flex justify-end">
                  <button
                    type="button"
                    onClick={() => onOpenTarget(guide.ctaView, guide.ctaSlug)}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#34D399]/15 border border-[#34D399]/40 px-4 text-xs font-bold text-[#34D399] hover:bg-[#34D399]/25 transition-colors cursor-pointer"
                  >
                    <span>{guide.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
