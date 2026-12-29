import { useState } from 'react';
import { ArrowRight, BookOpen, Clock, Search, ShieldCheck } from 'lucide-react';
import {
  RESEARCH_ARTICLES,
  SECURITY_GLOSSARY,
  type ResearchArticle,
} from '../../data/academyContentData';

export function AcademyResearchView() {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<ResearchArticle>(RESEARCH_ARTICLES[0]);
  const [mode, setMode] = useState<'articles' | 'glossary'>('articles');

  const filteredArticles = RESEARCH_ARTICLES.filter((a) =>
    `${a.title} ${a.category} ${a.summary}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const filteredGlossary = SECURITY_GLOSSARY.filter((g) =>
    `${g.term} ${g.shortDef} ${g.category}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cyan-500/20 bg-[#0b1424] p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search articles, prevention guides, or glossary terms..."
            className="w-full rounded-xl border border-[#1d3356] bg-[#060b16] pl-9 pr-4 py-2 text-xs text-white"
          />
        </div>
        <div className="flex gap-1 rounded-xl bg-[#060b16] p-1 border border-[#1d3356]">
          <button
            type="button"
            onClick={() => setMode('articles')}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold cursor-pointer ${
              mode === 'articles' ? 'bg-cyan-400 text-[#040812]' : 'text-slate-400 hover:text-white'
            }`}
          >
            Research Articles
          </button>
          <button
            type="button"
            onClick={() => setMode('glossary')}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold cursor-pointer ${
              mode === 'glossary' ? 'bg-cyan-400 text-[#040812]' : 'text-slate-400 hover:text-white'
            }`}
          >
            Security Glossary
          </button>
        </div>
      </div>

      {mode === 'glossary' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredGlossary.map((item) => (
            <div key={item.term} className="rounded-2xl border border-cyan-500/20 bg-[#0b1424] p-5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300">
                {item.category}
              </span>
              <h3 className="mt-1 text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                {item.term}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{item.shortDef}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-3">
            {filteredArticles.map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => setSelected(art)}
                className={`w-full rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  selected.id === art.id
                    ? 'border-cyan-400 bg-cyan-500/12'
                    : 'border-[#1d3356] bg-[#0b1424] hover:border-cyan-400/45'
                }`}
              >
                <p className="text-[10px] font-bold uppercase text-cyan-300">
                  {art.category} · {art.difficulty}
                </p>
                <h3 className="mt-1 text-sm font-bold text-white">{art.title}</h3>
                <p className="mt-1 text-[11px] text-slate-400 inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {art.readMinutes} min read
                </p>
              </button>
            ))}
          </div>

          <article className="lg:col-span-8 rounded-3xl border border-cyan-500/20 bg-[#070f1f] p-6 sm:p-8 space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5" /> Original CyberArena Research · {selected.category}
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                {selected.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">{selected.overview}</p>
            </div>

            {/* Visual Flow Diagram */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
                Defense Flow Diagram
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                {selected.diagramSteps.map((step, i) => (
                  <div key={step} className="flex items-center gap-2">
                    <span className="rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-100">
                      {step}
                    </span>
                    {i < selected.diagramSteps.length - 1 && (
                      <ArrowRight className="h-4 w-4 text-purple-300 shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* HTTP Request/Response Example */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] font-bold text-cyan-300 mb-1.5">Sample Request</p>
                <pre className="overflow-x-auto rounded-xl border border-[#1d3356] bg-[#040812] p-3.5 text-[11px] text-slate-200" style={{ fontFamily: 'var(--font-mono)' }}>
                  {selected.httpExample.request}
                </pre>
              </div>
              <div>
                <p className="text-[11px] font-bold text-emerald-300 mb-1.5">Sample Response</p>
                <pre className="overflow-x-auto rounded-xl border border-[#1d3356] bg-[#040812] p-3.5 text-[11px] text-emerald-200" style={{ fontFamily: 'var(--font-mono)' }}>
                  {selected.httpExample.response}
                </pre>
              </div>
            </div>

            {/* Vulnerable vs Secure Code */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] font-bold text-rose-300 mb-1.5">Vulnerable Pattern</p>
                <pre className="overflow-x-auto rounded-xl border border-rose-500/30 bg-rose-950/20 p-3.5 text-[11px] text-rose-200" style={{ fontFamily: 'var(--font-mono)' }}>
                  {selected.vulnerableCode}
                </pre>
              </div>
              <div>
                <p className="text-[11px] font-bold text-emerald-300 mb-1.5">Secure Remediation</p>
                <pre className="overflow-x-auto rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3.5 text-[11px] text-emerald-200" style={{ fontFamily: 'var(--font-mono)' }}>
                  {selected.secureCode}
                </pre>
              </div>
            </div>

            {/* Prevention Checklist & Walkthrough */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-white/[0.06]">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-2 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" /> Prevention Checklist
                </h3>
                <ul className="space-y-2 text-xs text-slate-300 list-disc pl-4">
                  {selected.preventionSteps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-purple-300 mb-2">
                  Practical Walkthrough
                </h3>
                <ol className="space-y-2 text-xs text-slate-300 list-decimal pl-4">
                  {selected.walkthrough.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ol>
              </div>
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
