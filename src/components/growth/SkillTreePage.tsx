import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
  Flag,
  Lock,
  Network,
  Shield,
  Terminal,
  Zap,
} from 'lucide-react';
import {
  SKILL_TREE_NODES,
  type SkillProgressSnapshot,
  type SkillTreeNode,
} from '../../data/growthData';

interface SkillTreePageProps {
  snapshot: SkillProgressSnapshot;
  onLaunchNode: (targetView: SkillTreeNode['targetView'], targetSlug?: string) => void;
  onOpenProfile: () => void;
}

const TRACK_STYLES: Record<
  SkillTreeNode['track'],
  { label: string; color: string; bg: string; border: string; icon: typeof Network }
> = {
  networking: {
    label: 'Networking',
    color: 'text-[#34D399]',
    bg: 'bg-[#34D399]/12',
    border: 'border-[#34D399]/45',
    icon: Network,
  },
  linux: {
    label: 'Linux',
    color: 'text-[#34D399]',
    bg: '-[#34D399]/12',
    border: '-[#34D399]/45',
    icon: Terminal,
  },
  python: {
    label: 'Python',
    color: 'text-[#FBBF24]',
    bg: '-[#FBBF24]/12',
    border: '-[#FBBF24]/45',
    icon: Code2,
  },
  'web-security': {
    label: 'Web Security',
    color: 'text-[#34D399]',
    bg: 'bg-[#34D399]/12',
    border: 'border-[#2E2E2E]/45',
    icon: Shield,
  },
  ctf: {
    label: 'CTF Arena',
    color: 'text-[#F87171]',
    bg: '-[#F87171]/12',
    border: '-[#F87171]/45',
    icon: Flag,
  },
  capstone: {
    label: 'Capstone',
    color: 'text-[#34D399]',
    bg: 'bg-[#34D399]/15',
    border: 'border-[#34D399]/60',
    icon: Award,
  },
};

export function SkillTreePage({ snapshot, onLaunchNode, onOpenProfile }: SkillTreePageProps) {
  const [selectedId, setSelectedId] = useState<string>(SKILL_TREE_NODES[0].id);

  const nodeStates = useMemo(
    () =>
      SKILL_TREE_NODES.map((node) => ({
        node,
        status: node.check(snapshot),
      })),
    [snapshot],
  );

  const stateById = useMemo(
    () => new Map(nodeStates.map((entry) => [entry.node.id, entry])),
    [nodeStates],
  );

  const selected = stateById.get(selectedId) ?? nodeStates[0];
  const masteredCount = nodeStates.filter((entry) => entry.status.done).length;
  const overallPercent = Math.round(
    nodeStates.reduce((sum, entry) => sum + entry.status.progress, 0) / nodeStates.length,
  );

  // Canvas coordinates in viewBox 1000 x 520
  const getCoords = (node: SkillTreeNode) => ({
    x: 105 + node.column * 195,
    y: 105 + node.row * 145,
  });

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#111111] text-[#F5F5F4] pb-20">
      <section className="relative overflow-hidden border-b border-[#34D399]/15 bg-gradient-to-b from-[#1A1A1A] via-[#111111] to-[#111111]">
        <div className="arena-grid-bg absolute inset-0 pointer-events-none opacity-60" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8 py-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#34D399]">
                Interactive Skill Map
              </p>
              <h1
                className="mt-2 text-3xl sm:text-4xl font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Cybersecurity Skill Tree
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-[#A8A29E]">
                Every node reflects your real course lessons, training rooms, Web Academy labs, and
                CTF solves. Unlock connected paths toward your Cyber Defender certificate.
              </p>
            </div>
            <div className="flex items-center gap-4 rounded-xl border border-[#34D399]/25 bg-[#1A1A1A]/90 px-5 py-3.5 tabular-nums">
              <div className="relative h-14 w-14 shrink-0">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="#1b2c4a" strokeWidth="9" />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="#34D399"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 42}
                    strokeDashoffset={2 * Math.PI * 42 * (1 - overallPercent / 100)}
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white">
                  {overallPercent}%
                </span>
              </div>
              <div>
                <p className="text-xs text-[#A8A29E]">Nodes Mastered</p>
                <p className="text-lg font-bold text-white">
                  {masteredCount} / {SKILL_TREE_NODES.length}
                </p>
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="text-xs font-semibold text-[#34D399] hover:text-[#34D399] cursor-pointer"
                >
                  View Certificates →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 sm:px-8 pt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Spatial Graph */}
        <div className="lg:col-span-8 rounded-xl border border-[#2E2E2E] bg-[#091224] p-4 sm:p-6 overflow-x-auto">
          <div className="min-w-[680px]">
            <div className="relative w-full aspect-[1000/500]">
              <svg viewBox="0 0 1000 500" className="w-full h-full">
                {/* Subtle orbital backdrop rings */}
                <circle cx="500" cy="250" r="210" fill="none" stroke="rgba(52, 211, 153,0.06)" strokeDasharray="6 8" />
                <circle cx="500" cy="250" r="340" fill="none" stroke="rgba(168,85,247,0.05)" strokeDasharray="4 10" />

                {/* Connection edges */}
                {SKILL_TREE_NODES.map((node) => {
                  const target = getCoords(node);
                  return node.requires.map((reqId) => {
                    const reqNode = SKILL_TREE_NODES.find((n) => n.id === reqId);
                    if (!reqNode) return null;
                    const src = getCoords(reqNode);
                    const reqDone = stateById.get(reqId)?.status.done ?? false;
                    const targetUnlocked = stateById.get(node.id)?.status.unlocked ?? false;
                    const activeEdge = reqDone || targetUnlocked;
                    return (
                      <path
                        key={`${reqId}-${node.id}`}
                        d={`M ${src.x} ${src.y} C ${(src.x + target.x) / 2} ${src.y}, ${(src.x + target.x) / 2} ${target.y}, ${target.x} ${target.y}`}
                        fill="none"
                        stroke={reqDone ? '#34d399' : activeEdge ? '#34D399' : '#1e3252'}
                        strokeWidth={reqDone ? 3 : 2}
                        strokeOpacity={reqDone ? 0.85 : activeEdge ? 0.55 : 0.7}
                        strokeDasharray={activeEdge ? undefined : '6 6'}
                      />
                    );
                  });
                })}

                {/* Nodes */}
                {nodeStates.map(({ node, status }) => {
                  const { x, y } = getCoords(node);
                  const isSelected = node.id === selectedId;
                  const ringR = 38;
                  const circ = 2 * Math.PI * ringR;
                  const strokeColor = status.done
                    ? '#34d399'
                    : status.unlocked
                      ? '#34D399'
                      : '#2E2E2E';

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${x}, ${y})`}
                      onClick={() => setSelectedId(node.id)}
                      className="cursor-pointer"
                    >
                      {isSelected && (
                        <circle
                          r="48"
                          fill="rgba(52, 211, 153,0.12)"
                          stroke="rgba(52, 211, 153,0.65)"
                          strokeWidth="1.5"
                        />
                      )}
                      <circle r="40" fill="#1A1A1A" stroke="#1e3252" strokeWidth="4" />
                      <circle
                        r={ringR}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray={circ}
                        strokeDashoffset={circ * (1 - status.progress / 100)}
                        transform="rotate(-90)"
                      />
                      <text
                        y="5"
                        textAnchor="middle"
                        className="fill-white text-[13px] font-bold"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {status.done ? '✓' : status.unlocked ? `${status.progress}%` : 'LOCK'}
                      </text>
                      <text
                        y="60"
                        textAnchor="middle"
                        className={`text-[12px] font-semibold ${
                          isSelected ? 'fill-[#34D399]' : 'fill-slate-200'
                        }`}
                      >
                        {node.title}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3 text-xs text-[#A8A29E]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full -[#34D399]" /> Mastered
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#34D399]" /> Active / Unlocked
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2E2E2E]" /> Complete prerequisite
              </span>
            </div>
            <span>Click any node to inspect & launch</span>
          </div>
        </div>

        {/* Selected Node Inspector */}
        <div className="lg:col-span-4 rounded-xl border border-[#34D399]/25 bg-[#1A1A1A] p-6 space-y-5">
          {(() => {
            const style = TRACK_STYLES[selected.node.track];
            const Icon = style.icon;
            return (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl border ${style.bg} ${style.border} ${style.color}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-semibold text-[#F5F5F4]">
                    {selected.status.done ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" /> Mastered
                      </>
                    ) : selected.status.unlocked ? (
                      <>
                        <Zap className="h-3.5 w-3.5 text-[#34D399]" /> Ready
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5 text-[#A8A29E]" /> Locked
                      </>
                    )}
                  </span>
                </div>

                <div>
                  <p className={`text-xs font-bold uppercase tracking-wider ${style.color}`}>
                    {style.label}
                  </p>
                  <h2
                    className="mt-1 text-2xl font-bold text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {selected.node.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#A8A29E]">
                    {selected.node.description}
                  </p>
                </div>

                <div className="rounded-xl border border-[#2E2E2E] bg-[#111111] p-4 space-y-2 tabular-nums">
                  <div className="flex items-center justify-between text-xs text-[#A8A29E]">
                    <span>Node Progress</span>
                    <span className="font-bold text-[#34D399]">{selected.status.progress}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#162642] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        selected.status.done ? '-[#34D399]' : 'bg-[#34D399]'
                      }`}
                      style={{ width: `${selected.status.progress}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#A8A29E] pt-1">Reward target: {selected.node.xpHint}</p>
                </div>

                {selected.node.requires.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-[#A8A29E]">Prerequisites</p>
                    <div className="space-y-1.5">
                      {selected.node.requires.map((reqId) => {
                        const req = stateById.get(reqId);
                        if (!req) return null;
                        return (
                          <button
                            key={reqId}
                            type="button"
                            onClick={() => setSelectedId(reqId)}
                            className="flex w-full items-center justify-between rounded-xl border border-[#2E2E2E] bg-[#081020] px-3 py-2 text-xs hover:border-[#34D399]/50 transition-colors cursor-pointer"
                          >
                            <span className="text-[#F5F5F4]">{req.node.title}</span>
                            <span className={req.status.done ? 'text-[#34D399] font-semibold' : 'text-[#A8A29E]'}>
                              {req.status.done ? 'Done' : `${req.status.progress}%`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onLaunchNode(selected.node.targetView, selected.node.targetSlug)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#34D399] hover:bg-[#6EE7B7] px-5 text-sm font-bold text-[#111111] hover:brightness-110 transition-all cursor-pointer"
                >
                  <span>{selected.status.done ? 'Review Training Node' : 'Launch Training Node'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
